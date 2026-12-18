-- Shows how Postgres answers "list my bookings" once the table is large.
-- Adds 200 made-up companies with 1,000 bookings each, measures, then undoes it all.
begin;
insert into companies (name) select 'Load test ' || n from generate_series(1, 200) n;
insert into bookings (company_id, customer_name, service, starts_at)
  select id, 'Load test', 'Load test', now()
  from companies, generate_series(1, 1000)
  where name like 'Load test %';
analyze bookings;

set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}';

\echo '--- with the index'
explain (analyze, costs off) select * from bookings;

reset role;
drop index bookings_company_id_idx;
set local role authenticated;

\echo '--- without the index'
explain (analyze, costs off) select * from bookings;
rollback;
