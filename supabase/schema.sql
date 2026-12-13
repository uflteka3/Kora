-- KORA: schema initiale Supabase. Exécuter dans Supabase SQL Editor.
create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  description text,
  created_at timestamptz not null default now()
);
create table if not exists public.playlist_tracks (
  id uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  track_id text not null,
  title text not null,
  artist text,
  cover_url text,
  added_at timestamptz not null default now(),
  unique (playlist_id, track_id)
);
create table if not exists public.user_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id text not null,
  title text not null,
  artist text,
  cover_url text,
  created_at timestamptz not null default now(),
  unique (user_id, track_id)
);
alter table public.playlists enable row level security;
alter table public.playlist_tracks enable row level security;
alter table public.user_favorites enable row level security;
create policy "Users manage their own playlists" on public.playlists for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage tracks in their playlists" on public.playlist_tracks for all using (exists (select 1 from public.playlists p where p.id = playlist_id and p.user_id = auth.uid())) with check (exists (select 1 from public.playlists p where p.id = playlist_id and p.user_id = auth.uid()));
create policy "Users manage their own favorites" on public.user_favorites for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
