-- Only for a database created BEFORE Google Meet links were added.
-- Run it in Supabase > SQL Editor before deploying the new version. Safe to run twice.
-- New projects do not need it: schema.sql already includes everything here.

alter table public.bookings add column if not exists meeting_link text not null default ''
  check (meeting_link = '' or meeting_link ~ '^https://');

create table if not exists public.google_account (
  id             boolean primary key default true check (id),
  email          text not null default '',
  refresh_token  text not null
);
alter table public.google_account enable row level security;
revoke all on public.google_account from anon, authenticated;
grant all on public.google_account to service_role;
