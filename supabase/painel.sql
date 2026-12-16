-- Visitas anônimas, feedback e acesso restrito de administração.
-- Rode no SQL Editor do Supabase. Depois, rode o bloco do final trocando o nome de usuário.

-- Quem pode ver os dados do painel (ninguém lê esta tabela pela API)
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Visitas: um registro por visitante anônimo por dia, sem IP e sem dados pessoais
create table if not exists public.visits (
  day date not null default current_date,
  vid text not null check (vid ~ '^[a-z0-9]{12,32}$'),
  views int not null default 1,
  logged boolean not null default false,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  primary key (day, vid)
);
alter table public.visits enable row level security;
revoke all on public.visits from anon, authenticated;

create or replace function public.log_visit(v text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if v is null or v !~ '^[a-z0-9]{12,32}$' then return; end if;
  insert into public.visits (vid, logged) values (v, (select auth.uid()) is not null)
  on conflict (day, vid) do update
    set views = least(public.visits.views + 1, 500),
        logged = public.visits.logged or excluded.logged,
        last_at = now();
end $$;
revoke all on function public.log_visit(text) from public;
grant execute on function public.log_visit(text) to anon, authenticated;

-- Feedback: qualquer pessoa pode enviar; só o painel lê
create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid references auth.users (id) on delete set null,
  tipo text not null check (tipo in ('sugestao', 'problema', 'elogio', 'outro')),
  msg text not null check (char_length(msg) between 3 and 1000),
  pagina text check (char_length(pagina) <= 40),
  contato text check (char_length(contato) <= 120),
  lido boolean not null default false
);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;

create or replace function public.send_feedback(t text, m text, pg text, ct text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is not null and (select count(*) from public.feedback where user_id = uid and created_at > now() - interval '1 day') >= 10 then
    raise exception 'limite_feedback';
  end if;
  if uid is null and (select count(*) from public.feedback where user_id is null and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'limite_feedback';
  end if;
  insert into public.feedback (user_id, tipo, msg, pagina, contato)
  values (uid, t, trim(m), left(pg, 40), nullif(left(trim(coalesce(ct, '')), 120), ''));
end $$;
revoke all on function public.send_feedback(text, text, text, text) from public;
grant execute on function public.send_feedback(text, text, text, text) to anon, authenticated;

-- Funções do painel: todas recusam quem não está na tabela admins
create or replace function public.painel_resumo() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'negado'; end if;
  return json_build_object(
    'contas', (select count(*) from public.profiles),
    'contas7', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'contas30', (select count(*) from public.profiles where created_at > now() - interval '30 days'),
    'hoje', (select count(*) from public.visits where day = current_date),
    'hojeViews', (select coalesce(sum(views), 0) from public.visits where day = current_date),
    'v7', (select count(distinct vid) from public.visits where day > current_date - 7),
    'v30', (select count(distinct vid) from public.visits where day > current_date - 30),
    'views30', (select coalesce(sum(views), 0) from public.visits where day > current_date - 30),
    'sugestoes', (select count(*) from public.suggestions),
    'feedback', (select count(*) from public.feedback),
    'naoLidos', (select count(*) from public.feedback where not lido),
    'dias', (select coalesce(json_agg(x order by x.d), '[]'::json) from (
      select g::date as d,
        (select count(*) from public.visits v where v.day = g::date) as visitas,
        (select coalesce(sum(views), 0) from public.visits v where v.day = g::date) as views,
        (select count(*) from public.profiles p where p.created_at::date = g::date) as contas
      from generate_series(current_date - 29, current_date, interval '1 day') g) x)
  );
end $$;

drop function if exists public.painel_contas(int);
create function public.painel_contas(lim int default 200)
returns table (username text, nome text, email text, criada timestamptz, ultimo_acesso timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'negado'; end if;
  return query select p.username, p.nome, a.email::text, p.created_at, a.last_sign_in_at
    from public.profiles p join auth.users a on a.id = p.id
    order by p.created_at desc limit least(lim, 1000);
end $$;

create or replace function public.painel_sugestoes(lim int default 200)
returns table (id bigint, criada timestamptz, username text, materia text, assunto text, video_atual text, video_sugerido text, motivo text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'negado'; end if;
  return query select s.id, s.created_at, p.username, s.materia, s.assunto, s.video_atual, s.video_sugerido, s.motivo
    from public.suggestions s left join public.profiles p on p.id = s.user_id
    order by s.created_at desc limit least(lim, 1000);
end $$;

create or replace function public.painel_feedback(lim int default 200)
returns table (id bigint, criada timestamptz, username text, tipo text, msg text, pagina text, contato text, lido boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'negado'; end if;
  return query select f.id, f.created_at, p.username, f.tipo, f.msg, f.pagina, f.contato, f.lido
    from public.feedback f left join public.profiles p on p.id = f.user_id
    order by f.created_at desc limit least(lim, 1000);
end $$;

create or replace function public.painel_marcar_lido(fid bigint, v boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'negado'; end if;
  update public.feedback set lido = v where id = fid;
end $$;

revoke all on function public.painel_resumo() from public;
revoke all on function public.painel_contas(int) from public;
revoke all on function public.painel_sugestoes(int) from public;
revoke all on function public.painel_feedback(int) from public;
revoke all on function public.painel_marcar_lido(bigint, boolean) from public;
revoke all on function public.painel_resumo() from anon;
revoke all on function public.painel_contas(int) from anon;
revoke all on function public.painel_sugestoes(int) from anon;
revoke all on function public.painel_feedback(int) from anon;
revoke all on function public.painel_marcar_lido(bigint, boolean) from anon;
revoke all on function public.is_admin() from anon;
grant execute on function public.painel_resumo() to authenticated;
grant execute on function public.painel_contas(int) to authenticated;
grant execute on function public.painel_sugestoes(int) to authenticated;
grant execute on function public.painel_feedback(int) to authenticated;
grant execute on function public.painel_marcar_lido(bigint, boolean) to authenticated;

-- Liberar o acesso: troque SEU_USUARIO pelo nome de usuário da conta que vai entrar no painel
-- insert into public.admins (user_id) select id from public.profiles where username = 'SEU_USUARIO';
