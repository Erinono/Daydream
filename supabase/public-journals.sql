-- Run this in the Supabase SQL Editor after supabase/schema.sql.
-- Adds opt-in public dream sharing. Usernames are not unique.
create table if not exists public.public_dreams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  username text,
  anonymous boolean not null default true,
  dream jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.public_dreams enable row level security;

drop policy if exists "Anyone can read public dreams" on public.public_dreams;
create policy "Anyone can read public dreams"
  on public.public_dreams for select
  to anon, authenticated
  using (true);

drop policy if exists "Users can publish dreams" on public.public_dreams;
create policy "Users can publish dreams"
  on public.public_dreams for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their public dreams" on public.public_dreams;
create policy "Users can delete their public dreams"
  on public.public_dreams for delete
  to authenticated
  using ((select auth.uid()) = user_id);

grant select on public.public_dreams to anon, authenticated;
grant insert, delete on public.public_dreams to authenticated;
