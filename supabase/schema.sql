-- Run this in the Supabase SQL Editor to create per-account journal storage.
-- Row Level Security ensures users can only read or modify their own journal.
create table if not exists public.journals (
  user_id uuid primary key references auth.users (id) on delete cascade,
  journal_data jsonb not null default '{"dreams": [], "quickNotes": []}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.journals enable row level security;

drop policy if exists "Users can read their own journal" on public.journals;
create policy "Users can read their own journal"
  on public.journals for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own journal" on public.journals;
create policy "Users can create their own journal"
  on public.journals for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own journal" on public.journals;
create policy "Users can update their own journal"
  on public.journals for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update on public.journals to authenticated;
