# Progress

The one place for "what is done, what is left".

## Plan
1. [ ] Migration 1: tables and demo data, with two common access mistakes
2. [ ] Migration 2: the fix
3. [ ] Access test, run after each migration, both outputs kept in `docs/`
4. [ ] One-page booking app (TypeScript)
5. [ ] Two screenshots from the running app, opened and checked
6. [ ] README and portfolio text
7. [ ] Clean-start check of the README steps, secret scan, push

## Decisions
- Own local Supabase stack: `project_id` is `access-rules-demo`, ports 47320 to 47329, app on 47300. Nothing else on the machine is touched.
- Migration 1 shows both usual forms of the mistake: row-level security switched off (`companies`, `company_members`), and switched on with a rule that is always true (`bookings`). The second one looks safe in the dashboard.
- Migration 2 is applied on top of the same data, with no reset, so the rules are the only thing that changes between the two test runs.
- The app never guesses "before" or "after". It counts what the database returned and marks rows that belong to another company.
- Demo users and bookings live in `supabase/seed.sql`, not in a migration, because migrations are what would reach a live database.

## Left for the owner
- Making this repository public and adding it to a portfolio are the owner's decisions.
