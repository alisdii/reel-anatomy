-- Run this once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- (Run schema.sql and history.sql first.) Safe to run again.
-- Adds admin roles, per-user usage limits and a usage log for the admin dashboard.

-- owner: you (can't be changed by other admins). admin: can open /admin. user: everyone else.
alter table public.profiles add column if not exists role text not null default 'user'
  check (role in ('owner', 'admin', 'user'));
-- Total breakdowns a user may run. null = unlimited. Owner and admins are always unlimited.
alter table public.profiles add column if not exists usage_limit integer default 5
  check (usage_limit is null or usage_limit >= 0);
-- Set when an admin suspends the account (used by the admin dashboard later).
alter table public.profiles add column if not exists suspended_at timestamptz;

-- Users may still edit their own details, but never their role, limit or suspension.
revoke update on public.profiles from authenticated;
grant update (first_name, surname, age, phone) on public.profiles to authenticated;

-- One row per breakdown attempt. Only the server (service role key) writes here,
-- so users can't fake or erase their usage. Failed attempts are logged but don't count.
create table if not exists public.usage_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  url text check (char_length(url) <= 2048),
  model text check (char_length(model) <= 200),
  status text not null check (status in ('ok', 'error')),
  created_at timestamptz not null default now()
);

create index if not exists usage_events_user_recent on public.usage_events (user_id, created_at desc);

alter table public.usage_events enable row level security;

drop policy if exists "Users can read their own usage" on public.usage_events;
create policy "Users can read their own usage"
  on public.usage_events for select to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.usage_events from anon, authenticated;
grant select on public.usage_events to authenticated;

-- What the user asked for and what they got back, kept for the admin even if they delete their history.
alter table public.usage_events add column if not exists lang text check (char_length(lang) <= 20);
alter table public.usage_events add column if not exists transcript text check (char_length(transcript) <= 200000);
alter table public.usage_events add column if not exists breakdown jsonb;
alter table public.usage_events add column if not exists error text check (char_length(error) <= 500);

-- CRM: pipeline status and tags per contact. Server-only (no grants), so users never see how they're tagged.
create table if not exists public.crm_contacts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  status text not null default 'new' check (status in ('new', 'contacted', 'active', 'paying', 'churned')),
  tags text[] not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.crm_contacts enable row level security;
revoke all on public.crm_contacts from anon, authenticated;

-- Private admin notes about a contact. Server-only.
create table if not exists public.crm_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  author_id uuid references auth.users (id) on delete set null,
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index if not exists crm_notes_user_recent on public.crm_notes (user_id, created_at desc);
alter table public.crm_notes enable row level security;
revoke all on public.crm_notes from anon, authenticated;
