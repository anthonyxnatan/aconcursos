-- Aconcursos: contas com nome de usuário único, e-mail e senha.
-- Rode no SQL Editor do Supabase.

-- Perfil público mínimo: nome de usuário (único) e nome de exibição
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_.]{3,20}$'),
  nome text not null default '' check (char_length(nome) <= 60),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "ver o proprio perfil" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "editar o proprio perfil" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
grant select on public.profiles to authenticated;
grant update (nome) on public.profiles to authenticated;

-- Plano e progresso de cada pessoa
create table public.user_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  perfil jsonb,
  progresso jsonb,
  updated_at timestamptz not null default now()
);
alter table public.user_data enable row level security;
create policy "ver os proprios dados" on public.user_data
  for select to authenticated using (user_id = (select auth.uid()));
create policy "criar os proprios dados" on public.user_data
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "editar os proprios dados" on public.user_data
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update on public.user_data to authenticated;

-- Cria o perfil no cadastro; nome de usuário repetido ou inválido cancela o cadastro
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username, nome)
  values (new.id,
          lower(trim(new.raw_user_meta_data ->> 'username')),
          coalesce(left(new.raw_user_meta_data ->> 'nome', 60), ''));
  return new;
end $$;
revoke all on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- O nome de usuário está livre?
create function public.username_available(u text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.profiles where username = lower(trim(u)));
$$;
revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- Entrar com nome de usuário: devolve o e-mail só se a senha estiver certa,
-- com no máximo 8 tentativas erradas a cada 15 minutos por nome de usuário
create table public.login_attempts (
  username text not null,
  at timestamptz not null default now()
);
create index login_attempts_username_at on public.login_attempts (username, at);
alter table public.login_attempts enable row level security;
revoke all on public.login_attempts from anon, authenticated;

create function public.email_for_login(u text, pw text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_email text;
  v_hash text;
  v_fails int;
begin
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

-- Apagar a própria conta (e, em cascata, perfil e dados)
create function public.delete_me() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;
