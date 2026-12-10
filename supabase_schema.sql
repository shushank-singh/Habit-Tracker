-- Run this in your Supabase Dashboard -> SQL Editor

create table if not exists public.user_habit_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  archive_json jsonb not null default '{}'::jsonb,
  tasks_json jsonb not null default '[]'::jsonb,
  prefs_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_habit_data enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update on public.user_habit_data to authenticated;

create policy "Users can read own habit data"
  on public.user_habit_data
  for select
  using (auth.uid() = user_id);

create policy "Users can insert own habit data"
  on public.user_habit_data
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update own habit data"
  on public.user_habit_data
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
