-- Run this once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- (Run schema.sql first.) Safe to run again.
-- Saves each person's breakdown history in their account instead of in the browser.

create table if not exists public.breakdowns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  url text not null check (char_length(url) between 1 and 2048),
  lang text not null default 'unknown' check (char_length(lang) <= 20),
  transcript text not null check (char_length(transcript) between 1 and 200000),
  breakdown jsonb not null,
  model text check (char_length(model) <= 200),
  created_at timestamptz not null default now(),
  -- analyzing the same link again replaces the old entry instead of piling up copies
  unique (user_id, url)
);

create index if not exists breakdowns_user_recent on public.breakdowns (user_id, created_at desc);

-- Row Level Security: each person can only see and change their own rows.
alter table public.breakdowns enable row level security;

drop policy if exists "Users can read their own breakdowns" on public.breakdowns;
create policy "Users can read their own breakdowns"
  on public.breakdowns for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can save their own breakdowns" on public.breakdowns;
create policy "Users can save their own breakdowns"
  on public.breakdowns for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own breakdowns" on public.breakdowns;
create policy "Users can update their own breakdowns"
  on public.breakdowns for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own breakdowns" on public.breakdowns;
create policy "Users can delete their own breakdowns"
  on public.breakdowns for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.breakdowns to authenticated;

-- Keep only each person's 50 most recent breakdowns so storage can't grow without limit.
create or replace function public.prune_breakdowns()
returns trigger
language plpgsql
as $$
begin
  delete from public.breakdowns
  where user_id = new.user_id
    and id in (
      select id from public.breakdowns
      where user_id = new.user_id
      order by created_at desc
      offset 50
    );
  return null;
end;
$$;

drop trigger if exists prune_breakdowns_after_save on public.breakdowns;
create trigger prune_breakdowns_after_save
  after insert or update on public.breakdowns
  for each row execute function public.prune_breakdowns();
