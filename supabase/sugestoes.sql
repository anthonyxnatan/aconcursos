-- Sugestões de troca de videoaula (só usuários com conta podem enviar; ninguém lê pela API)
create table public.suggestions (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  aula text not null check (char_length(aula) <= 40),
  materia text not null check (char_length(materia) <= 80),
  assunto text not null check (char_length(assunto) <= 160),
  video_atual text check (char_length(video_atual) <= 20),
  video_sugerido text check (video_sugerido is null or (char_length(video_sugerido) <= 200 and video_sugerido ~ '^https://(www\.|m\.)?(youtube\.com|youtu\.be)/')),
  motivo text check (char_length(motivo) <= 500),
  check (video_sugerido is not null or coalesce(motivo, '') <> '')
);
alter table public.suggestions enable row level security;
create policy "enviar sugestao" on public.suggestions
  for insert to authenticated with check (user_id = (select auth.uid()));
grant insert (aula, materia, assunto, video_atual, video_sugerido, motivo) on public.suggestions to authenticated;

-- no máximo 10 sugestões por pessoa por dia
create function public.limit_suggestions() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.suggestions where user_id = new.user_id and created_at > now() - interval '1 day') >= 10 then
    raise exception 'limite_sugestoes';
  end if;
  return new;
end $$;
revoke all on function public.limit_suggestions() from public, anon, authenticated;
create trigger suggestions_limit before insert on public.suggestions
  for each row execute function public.limit_suggestions();
