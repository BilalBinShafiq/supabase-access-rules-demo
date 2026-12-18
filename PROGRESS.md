# Progress

The one place for "what is done, what is left".

## Plan
1. [x] Migration 1: tables and demo data, with two common access mistakes
2. [x] Migration 2: the fix
3. [x] Access test, run after each migration, both outputs kept in `docs/`
4. [x] One-page booking app (TypeScript)
5. [x] Two screenshots from the running app, opened and checked
6. [x] README and portfolio text
7. [x] Clean-start check of the README steps, secret scan, push

## Decisions
- Own local Supabase stack: `project_id` is `access-rules-demo`, ports 47320 to 47329, app on 47300. Nothing else on the machine is touched.
- Migration 1 shows both usual forms of the mistake: row-level security switched off (`companies`, `company_members`), and switched on with a rule that is always true (`bookings`). The second one looks safe in the dashboard.
- Migration 2 is applied on top of the same data, with no reset, so the rules are the only thing that changes between the two test runs.
- The app never guesses "before" or "after". It counts what the database returned and marks rows that belong to another company.
- Demo users and bookings live in `supabase/seed.sql`, not in a migration, because migrations are what would reach a live database.

- The fix uses `company_id = any (array(select ...))`, not `in (select ...)`. Both are safe, but with 200,008 rows Postgres ignored the index for the second form. Evidence: `docs/speed-check.txt`.
- The first recorded test runs failed for the wrong reason (`[auth.email] enable_signup = false` turns email sign-in off completely). Fixed, and the test now also checks that each company can use its own bookings, so a broken sign-in cannot pass as "locked down".
- The Supabase command-line tool is pinned to 2.122.1. Versions before 2.99 bring in an old `tar` package that `npm audit` reports as critical.

## Publishing
- The owner decided on 2026-12-19 to make this repository public and to add the demo to their portfolio.
- Both are done: the repository is public and the demo is the first portfolio item.

## State
All steps done and checked from a clean copy on 2026-12-19 04:38 PKT: 17 of 21 checks fail before the fix, 21 of 21 pass after it. The local stack is stopped.
