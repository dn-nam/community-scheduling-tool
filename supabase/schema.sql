-- Mentor scheduling: run this ONCE in Supabase > SQL Editor on a new project.
--
-- Security model: the browser never talks to these tables. Row Level Security is
-- on with no policies, so the public keys can read nothing. Only the website's
-- server, which holds the secret key, reads and writes. It checks who is signed in first.

create schema if not exists extensions;
create extension if not exists btree_gist with schema extensions;
set search_path = public, extensions;

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null unique,
  full_name   text not null check (char_length(full_name) between 1 and 80),
  role        text not null check (role in ('student', 'mentor', 'coordinator')),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'blocked')),
  is_admin    boolean not null default false,
  time_zone   text not null default 'Asia/Ho_Chi_Minh',
  locale      text not null default 'vi' check (locale in ('vi', 'en')),
  about       text not null default '' check (char_length(about) <= 500),
  created_at  timestamptz not null default now()
);

create table public.mentors (
  id               uuid primary key references public.profiles (id) on delete cascade,
  headline         text not null default '' check (char_length(headline) <= 120),
  bio              text not null default '' check (char_length(bio) <= 1000),
  meeting_link     text not null default '' check (meeting_link = '' or meeting_link ~ '^https://'),
  session_minutes  int  not null default 60 check (session_minutes in (30, 45, 60)),
  max_per_week     int  not null default 2 check (max_per_week between 1 and 20),
  -- [{"day":1-7 (Mon-Sun),"start":minutes,"end":minutes}] in the MENTOR'S local time,
  -- so that daylight saving changes never move their hours.
  weekly_hours     jsonb not null default '[]'
);

create table public.time_off (
  id          uuid primary key default gen_random_uuid(),
  mentor_id   uuid not null references public.mentors (id) on delete cascade,
  first_day   date not null,
  last_day    date not null,
  check (last_day >= first_day)
);
create index on public.time_off (mentor_id);

-- Emails the coordinator approved in advance.
create table public.preapproved (
  email  text primary key check (email = lower(email)),
  role   text not null check (role in ('student', 'mentor'))
);

create table public.bookings (
  id             uuid primary key default gen_random_uuid(),
  mentor_id      uuid not null references public.profiles (id) on delete cascade,
  student_id     uuid not null references public.profiles (id) on delete cascade,
  starts_at      timestamptz not null,
  ends_at        timestamptz not null,
  topic          text not null check (char_length(topic) between 1 and 500),
  status         text not null default 'confirmed' check (status in ('confirmed', 'cancelled')),
  cancelled_by   text check (cancelled_by in ('mentor', 'student', 'coordinator')),
  cancel_reason  text not null default '' check (char_length(cancel_reason) <= 300),
  reminded_at    timestamptz,
  -- Made by Google Meet for this session. Empty when the mentor uses their own link.
  meeting_link   text not null default '' check (meeting_link = '' or meeting_link ~ '^https://'),
  created_at     timestamptz not null default now(),
  check (ends_at > starts_at),
  -- The database itself refuses double bookings, even if two people tap at once.
  constraint mentor_not_double_booked exclude using gist
    (mentor_id with =, tstzrange(starts_at, ends_at) with &&) where (status = 'confirmed'),
  constraint student_not_double_booked exclude using gist
    (student_id with =, tstzrange(starts_at, ends_at) with &&) where (status = 'confirmed')
);
create index on public.bookings (starts_at);

-- The one Google account that creates meeting links. The token can only create and manage
-- its own meetings; it cannot read email, files or calendars.
create table public.google_account (
  id             boolean primary key default true check (id),
  email          text not null default '',
  refresh_token  text not null
);

-- Books one slot. The website has already checked that the slot is in the mentor's hours;
-- this re-checks everything that another person could change at the same moment.
create function public.book_session(
  p_mentor uuid, p_student uuid, p_start timestamptz, p_end timestamptz, p_topic text,
  p_week_start timestamptz, p_week_end timestamptz, p_student_limit int
) returns uuid
language plpgsql set search_path = public, extensions as $$
declare
  v_id uuid;
  v_max int;
begin
  -- Lock both people, always in the same order, so that bookings queue up.
  perform 1 from profiles where id in (p_mentor, p_student) order by id for update;

  if not exists (select 1 from profiles where id = p_mentor and role = 'mentor' and status = 'approved')
     or not exists (select 1 from profiles where id = p_student and role = 'student' and status = 'approved')
     or p_start <= now() then
    raise exception 'not_available';
  end if;

  if (select count(*) from bookings where student_id = p_student
        and status = 'confirmed' and ends_at > now()) >= p_student_limit then
    raise exception 'student_limit';
  end if;

  select max_per_week into v_max from mentors where id = p_mentor;
  if (select count(*) from bookings where mentor_id = p_mentor and status = 'confirmed'
        and starts_at >= p_week_start and starts_at < p_week_end) >= v_max then
    raise exception 'not_available';
  end if;

  insert into bookings (mentor_id, student_id, starts_at, ends_at, topic)
  values (p_mentor, p_student, p_start, p_end, p_topic)
  returning id into v_id;
  return v_id;
exception when exclusion_violation then
  raise exception 'not_available';
end $$;

alter table public.profiles    enable row level security;
alter table public.mentors     enable row level security;
alter table public.time_off    enable row level security;
alter table public.preapproved enable row level security;
alter table public.bookings    enable row level security;
alter table public.google_account enable row level security;

revoke all on public.profiles, public.mentors, public.time_off, public.preapproved, public.bookings, public.google_account
  from anon, authenticated;
revoke all on function public.book_session from public, anon, authenticated;

grant usage on schema public to service_role;
grant all on public.profiles, public.mentors, public.time_off, public.preapproved, public.bookings, public.google_account
  to service_role;
grant execute on function public.book_session to service_role;
