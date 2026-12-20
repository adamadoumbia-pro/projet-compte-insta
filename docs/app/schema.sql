-- Prono Commu : base de données Supabase
-- À coller dans Supabase → SQL Editor → New query → Run (une seule fois).

-- 1) Profils (un par compte)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  pseudo text not null unique check (char_length(pseudo) between 3 and 20),
  created_at timestamptz not null default now()
);

-- Création automatique du profil à l'inscription (pseudo passé dans les métadonnées)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, pseudo)
  values (new.id, coalesce(new.raw_user_meta_data->>'pseudo', 'membre_' || left(new.id::text, 6)));
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2) Pronos
create table if not exists public.pronos (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  sport text not null check (sport in ('foot','nba','nhl')),
  competition text not null check (char_length(competition) <= 60),
  match text not null check (char_length(match) <= 80),
  kickoff timestamptz not null,
  pari text not null check (char_length(pari) <= 120),
  cote numeric(6,2) not null check (cote >= 1.01 and cote <= 100),
  mise numeric(3,1) not null check (mise > 0 and mise <= 5),
  analyse text check (char_length(analyse) <= 1500),
  statut text not null default 'en_attente'
    check (statut in ('en_attente','gagne','perdu','rembourse')),
  created_at timestamptz not null default now()
);

-- Anti-triche : on ne publie qu'avant le match ; après publication, seul le statut change,
-- et seulement une fois le match commencé.
create or replace function public.pronos_guard() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    if new.kickoff <= now() then raise exception 'Le match a déjà commencé'; end if;
    new.statut := 'en_attente';
    new.created_at := now();
    return new;
  end if;
  if (new.user_id, new.sport, new.competition, new.match, new.kickoff, new.pari, new.cote, new.mise,
      coalesce(new.analyse,''), new.created_at)
     is distinct from
     (old.user_id, old.sport, old.competition, old.match, old.kickoff, old.pari, old.cote, old.mise,
      coalesce(old.analyse,''), old.created_at) then
    raise exception 'Un prono publié ne peut plus être modifié';
  end if;
  if new.statut <> old.statut and now() < old.kickoff then
    raise exception 'Résultat possible seulement après le début du match';
  end if;
  return new;
end; $$;
drop trigger if exists pronos_guard on public.pronos;
create trigger pronos_guard before insert or update on public.pronos
  for each row execute function public.pronos_guard();

-- 3) Commentaires sous les pronos
create table if not exists public.comments (
  id bigint generated always as identity primary key,
  prono_id bigint not null references public.pronos(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

-- 4) Salon de discussion
create table if not exists public.messages (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

-- 5) Sécurité (Row Level Security) : tout le monde lit, chacun n'écrit que pour soi
alter table public.profiles enable row level security;
alter table public.pronos   enable row level security;
alter table public.comments enable row level security;
alter table public.messages enable row level security;

drop policy if exists "lecture profils" on public.profiles;
create policy "lecture profils" on public.profiles for select using (true);

drop policy if exists "lecture pronos" on public.pronos;
create policy "lecture pronos" on public.pronos for select using (true);
drop policy if exists "publier ses pronos" on public.pronos;
create policy "publier ses pronos" on public.pronos for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "resultat de ses pronos" on public.pronos;
create policy "resultat de ses pronos" on public.pronos for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "supprimer ses pronos avant match" on public.pronos;
create policy "supprimer ses pronos avant match" on public.pronos for delete to authenticated using (auth.uid() = user_id and kickoff > now());

drop policy if exists "lecture commentaires" on public.comments;
create policy "lecture commentaires" on public.comments for select using (true);
drop policy if exists "commenter" on public.comments;
create policy "commenter" on public.comments for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "supprimer ses commentaires" on public.comments;
create policy "supprimer ses commentaires" on public.comments for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "lecture salon" on public.messages;
create policy "lecture salon" on public.messages for select using (true);
drop policy if exists "ecrire salon" on public.messages;
create policy "ecrire salon" on public.messages for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "supprimer ses messages" on public.messages;
create policy "supprimer ses messages" on public.messages for delete to authenticated using (auth.uid() = user_id);
