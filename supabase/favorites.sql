-- Table utilisée par l'application pour les favoris. À exécuter dans Supabase > SQL Editor.
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  provider_item_id text not null,
  item_type text not null default 'track',
  title text not null,
  subtitle text,
  artwork_url text,
  item_url text,
  created_at timestamptz not null default now(),
  unique (user_id, provider, provider_item_id)
);
alter table public.favorites enable row level security;
drop policy if exists "Users manage their own favorites" on public.favorites;
create policy "Users manage their own favorites" on public.favorites
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
