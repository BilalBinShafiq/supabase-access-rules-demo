-- Migration 1: a small booking app, shipped with two common access mistakes.
-- DO NOT COPY THIS FILE INTO A REAL PROJECT. Migration 2 is the fix.

create table public.companies (
  id   uuid primary key default gen_random_uuid(),
  name text not null
);

-- Which signed-in user belongs to which company.
create table public.company_members (
  user_id    uuid not null references auth.users (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  primary key (user_id, company_id)
);

create table public.bookings (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references public.companies (id) on delete cascade,
  customer_name text not null,
  service       text not null,
  starts_at     timestamptz not null
);

-- The public API can reach these tables. That is normal in Supabase:
-- the row-level security rules are what must decide who sees which row.
grant select, insert, update, delete
  on public.companies, public.company_members, public.bookings
  to anon, authenticated;

-- MISTAKE 1: row-level security is off on these two tables.
-- Anyone can read them, and anyone can add themselves to any company.
alter table public.companies       disable row level security;
alter table public.company_members disable row level security;

-- MISTAKE 2: row-level security is on, so the dashboard warning goes away,
-- but the rules are always true. They let everybody through.
alter table public.bookings enable row level security;

create policy "Enable read access for all users"
  on public.bookings for select
  using (true);

create policy "Enable write access for signed-in users"
  on public.bookings for all
  to authenticated
  using (true)
  with check (true);
