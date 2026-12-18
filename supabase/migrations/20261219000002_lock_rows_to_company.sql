-- Migration 2: the fix. Each signed-in user reaches only their own company's rows.

-- 1. Remove the rules that let everybody through.
drop policy "Enable read access for all users" on public.bookings;
drop policy "Enable write access for signed-in users" on public.bookings;

-- 2. Row-level security on, for every table the API can reach.
alter table public.companies       enable row level security;
alter table public.company_members enable row level security;
alter table public.bookings        enable row level security;

-- 3. Give each role only what the app needs.
--    Visitors who are not signed in get nothing.
--    Signed-in users cannot change companies or memberships at all.
revoke all on public.companies, public.company_members, public.bookings
  from anon, authenticated;
grant select on public.companies, public.company_members to authenticated;
grant select, insert, update, delete on public.bookings to authenticated;

-- 4. The rules. `(select auth.uid())` is worked out once per query
--    instead of once per row. `= any (array(...))` does the same for the
--    list of companies, and lets Postgres use the index from step 5.
--    Written as `in (select ...)`, the rule is just as safe, but Postgres
--    reads the whole table and skips the index.
create policy "Members read their own membership"
  on public.company_members for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Members read their own company"
  on public.companies for select
  to authenticated
  using (
    id = any (array(
      select company_id from public.company_members
      where user_id = (select auth.uid())
    ))
  );

create policy "Members read their company's bookings"
  on public.bookings for select
  to authenticated
  using (
    company_id = any (array(
      select company_id from public.company_members
      where user_id = (select auth.uid())
    ))
  );

create policy "Members add bookings to their company"
  on public.bookings for insert
  to authenticated
  with check (
    company_id = any (array(
      select company_id from public.company_members
      where user_id = (select auth.uid())
    ))
  );

-- `using` picks the rows a member may change. `with check` stops them
-- from moving a booking into another company while changing it.
create policy "Members change their company's bookings"
  on public.bookings for update
  to authenticated
  using (
    company_id = any (array(
      select company_id from public.company_members
      where user_id = (select auth.uid())
    ))
  )
  with check (
    company_id = any (array(
      select company_id from public.company_members
      where user_id = (select auth.uid())
    ))
  );

create policy "Members delete their company's bookings"
  on public.bookings for delete
  to authenticated
  using (
    company_id = any (array(
      select company_id from public.company_members
      where user_id = (select auth.uid())
    ))
  );

-- 5. Every booking query now filters by company, so it needs this index.
--    The membership lookup already uses the (user_id, company_id) primary key.
create index bookings_company_id_idx on public.bookings (company_id);
