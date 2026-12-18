# Supabase access rules, before and after

Two small companies use the same booking app. Before the fix, each one can read, change and delete the other's bookings. After the fix, each one reaches only its own.

**This is a demo I built to show the problem and the fix. The companies, people and bookings are made up. It is not client work.**

| Before | After |
| --- | --- |
| ![Harbour Dog Grooming sees eight bookings, four of them from another company](docs/screenshot-before.png) | ![Harbour Dog Grooming sees only its own four bookings](docs/screenshot-after.png) |

Both pictures show the same app, the same user and the same data. Only the database rules changed.

## The problem

In a Supabase app, the browser talks straight to the database. That is how it is meant to work, but it means the database itself has to decide who sees which row. Hiding rows on the screen protects nothing, because anyone can skip the screen and ask the database directly.

This demo ships with two mistakes that are easy to make, above all in apps built quickly or with AI tools:

1. **The rules are switched off.** Two tables have no row-level security at all. Anyone can read them, and a user can even add themselves to another company.
2. **The rules are switched on but let everybody in.** The bookings table has row-level security, so the usual warning goes away, but the rule says "true" for every person and every row. It looks safe and is not.

The mistakes are in [migration 1](supabase/migrations/20261219000001_bookings_with_open_access.sql).

## How it was found

By asking the database the way a curious user could. The [access test](tests/access.test.ts) signs in as each company, using only the public key that every visitor's browser already has, and then tries to reach the other company's data.

| | Passed | Failed | Full output |
| --- | --- | --- | --- |
| Before the fix | 4 | 17 | [test-before-fix.txt](docs/test-before-fix.txt) |
| After the fix | 21 | 0 | [test-after-fix.txt](docs/test-after-fix.txt) |

The 4 that pass before the fix check that each company can use its own bookings. They still pass afterwards, so the fix locks out strangers without breaking the app.

## The fix

All of it is in [migration 2](supabase/migrations/20261219000002_lock_rows_to_company.sql):

- Row-level security is on for every table the app can reach.
- Reading, adding, changing and deleting bookings each have their own rule, tied to the signed-in user's company.
- A booking cannot be moved into another company.
- Visitors who are not signed in get nothing, and users cannot change who belongs to which company.
- The bookings table gets an index on the company, so the new rules stay fast as the table grows.

The browser gets only the public key. The secret key is never written to the app's settings file or sent to the browser.

### Is it still fast?

I checked this with 200,008 bookings on my own computer. Listing one company's bookings took well under a millisecond with the index, and about 8 milliseconds without it, because Postgres then reads the whole table. The gap grows with the table. See the [output](docs/speed-check.txt) and the [script](docs/speed-check.sql).

How the rule is written matters too. My first version was just as safe, but Postgres skipped the index. The comment above the rules in migration 2 explains the difference.

## Run it yourself

You need [Docker](https://www.docker.com/products/docker-desktop/) running and [Node.js](https://nodejs.org/) 22.18 or newer. Everything stays on your own computer.

```bash
npm install
npm run db:start
```

The first start downloads Supabase and can take several minutes.

**See the problem**

```bash
npm run db:before
npm run test:access
npm run dev
```

The test should fail. Open http://localhost:47300 and sign in as either company. You will see both companies' bookings.

**Apply the fix**

Leave the app running and use a second terminal window:

```bash
npm run db:after
npm run test:access
```

The test should pass. Reload the page, and only your own company's bookings are left.

**Stop and remove it**

```bash
npm run db:stop
```

The database uses port 47322, its API uses 47321 and the app uses 47300, so it can run next to other local Supabase projects.

## What is inside

| Path | What it is |
| --- | --- |
| `supabase/migrations/` | The database, first with the mistakes, then with the fix |
| `supabase/seed.sql` | The made-up companies, users and bookings |
| `tests/access.test.ts` | The test that signs in as each company |
| `src/` | The one-page booking app |
| `scripts/write-env.ts` | Copies the local address and public key into the app's settings |
| `docs/` | Screenshots, test outputs and the speed check |
