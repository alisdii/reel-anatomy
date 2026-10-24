-- Run this once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
-- After this, also run history.sql (saves breakdown history per account).
-- It stores each person's extra details next to their login account.
-- Email and password live in Supabase's own auth.users table (password is stored hashed).

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 50),
  surname text not null check (char_length(surname) between 1 and 50),
  age integer not null check (age between 13 and 120),
  phone text not null check (char_length(phone) between 7 and 20), -- international format, e.g. +447400123456
  created_at timestamptz not null default now()
);

-- Row Level Security: each person can only see and edit their own row.
alter table public.profiles enable row level security;

create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

grant select, update on public.profiles to authenticated;

-- When someone signs up, copy their details (sent with the signup) into profiles automatically.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, first_name, surname, age, phone)
  values (
    new.id,
    new.raw_user_meta_data ->> 'first_name',
    new.raw_user_meta_data ->> 'surname',
    (new.raw_user_meta_data ->> 'age')::integer,
    new.raw_user_meta_data ->> 'phone'
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
