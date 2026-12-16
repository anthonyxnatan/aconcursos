-- Proteção contra abuso: limites de requisições por visitante (IP guardado só como hash, por no máximo 1 dia)
-- e limites de tamanho dos dados salvos. Rode no SQL Editor do Supabase depois de schema.sql, sugestoes.sql e painel.sql.

create table if not exists public.rate_limits (
  k text not null,
  win timestamptz not null,
  n int not null default 1,
  primary key (k, win)
);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

-- Identifica o visitante pelo IP da requisição, sem guardar o IP em si
-- Sem IP disponível, cada requisição recebe uma chave própria (nunca um limite global para todos)
create or replace function public.client_key() returns text
language sql volatile set search_path = '' as $$
  select md5('aconcursos:' || coalesce(nullif(trim(split_part(
    (nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for'), ',', 1)), ''), gen_random_uuid()::text));
$$;
revoke all on function public.client_key() from public, anon, authenticated;

-- Conta uma requisição na janela atual e diz se ainda está dentro do limite
create or replace function public.rl(chave text, max_hits int, secs int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  janela timestamptz := to_timestamp(floor(extract(epoch from now()) / secs) * secs);
  total int;
begin
  insert into public.rate_limits as r (k, win) values (chave, janela)
  on conflict (k, win) do update set n = r.n + 1
  returning r.n into total;
  if random() < 0.02 then
    delete from public.rate_limits where win < now() - interval '1 day';
  end if;
  return total <= max_hits;
end $$;
revoke all on function public.rl(text, int, int) from public, anon, authenticated;

-- Visitas: no máximo 60 registros por minuto por visitante
create or replace function public.log_visit(v text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if v is null or v !~ '^[a-z0-9]{12,32}$' then return; end if;
  if not public.rl('visita:' || public.client_key(), 60, 60) then return; end if;
  insert into public.visits (vid, logged) values (v, (select auth.uid()) is not null)
  on conflict (day, vid) do update
    set views = least(public.visits.views + 1, 500),
        logged = public.visits.logged or excluded.logged,
        last_at = now();
end $$;

-- Feedback: no máximo 5 por hora por visitante, além dos limites por conta
create or replace function public.send_feedback(t text, m text, pg text, ct text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if not public.rl('feedback:' || public.client_key(), 5, 3600) then
    raise exception 'limite_feedback';
  end if;
  if uid is not null and (select count(*) from public.feedback where user_id = uid and created_at > now() - interval '1 day') >= 10 then
    raise exception 'limite_feedback';
  end if;
  if uid is null and (select count(*) from public.feedback where user_id is null and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'limite_feedback';
  end if;
  insert into public.feedback (user_id, tipo, msg, pagina, contato)
  values (uid, t, trim(m), left(pg, 40), nullif(left(trim(coalesce(ct, '')), 120), ''));
end $$;

-- Verificar nome de usuário: no máximo 60 consultas por minuto por visitante
create or replace function public.username_available(u text) returns boolean
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.rl('usuario:' || public.client_key(), 60, 60) then
    raise exception 'muitas_tentativas';
  end if;
  return not exists (select 1 from public.profiles where username = lower(trim(u)));
end $$;
revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- Login por nome de usuário: além das 8 tentativas por nome, no máximo 20 tentativas a cada 5 minutos por visitante
create or replace function public.email_for_login(u text, pw text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_email text;
  v_hash text;
  v_fails int;
begin
  if not public.rl('login:' || public.client_key(), 20, 300) then
    raise exception 'muitas_tentativas';
  end if;
  u := lower(trim(u));
  delete from public.login_attempts where at < now() - interval '1 day';
  select count(*) into v_fails from public.login_attempts
    where username = u and at > now() - interval '15 minutes';
  if v_fails >= 8 then
    raise exception 'muitas_tentativas';
  end if;
  select a.email, a.encrypted_password into v_email, v_hash
    from public.profiles p join auth.users a on a.id = p.id
    where p.username = u;
  if v_hash is not null and v_hash <> '' and v_hash = extensions.crypt(pw, v_hash) then
    delete from public.login_attempts where username = u;
    return v_email;
  end if;
  insert into public.login_attempts (username) values (u);
  return null;
end $$;
revoke all on function public.email_for_login(text, text) from public;
grant execute on function public.email_for_login(text, text) to anon, authenticated;

-- Sugestões de aula: também no máximo 20 por hora por visitante
create or replace function public.limit_suggestions() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.rl('sugestao:' || public.client_key(), 20, 3600) then
    raise exception 'limite_sugestoes';
  end if;
  if (select count(*) from public.suggestions where user_id = new.user_id and created_at > now() - interval '1 day') >= 10 then
    raise exception 'limite_sugestoes';
  end if;
  return new;
end $$;
revoke all on function public.limit_suggestions() from public, anon, authenticated;

-- Dados de cada conta: limite de tamanho e de gravações por minuto
alter table public.user_data drop constraint if exists user_data_tamanho;
alter table public.user_data add constraint user_data_tamanho
  check (octet_length(coalesce(perfil::text, '')) <= 200000 and octet_length(coalesce(progresso::text, '')) <= 1000000) not valid;

create or replace function public.limit_user_data() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.rl('dados:' || new.user_id::text, 120, 60) then
    raise exception 'muitas_gravacoes';
  end if;
  new.updated_at := now();
  return new;
end $$;
revoke all on function public.limit_user_data() from public, anon, authenticated;
drop trigger if exists user_data_limit on public.user_data;
create trigger user_data_limit before insert or update on public.user_data
  for each row execute function public.limit_user_data();
