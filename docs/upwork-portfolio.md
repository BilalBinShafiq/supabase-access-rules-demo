# Upwork portfolio entry

Draft. Publishing it, and making this repository public, are the owner's decisions.

## Title

Supabase RLS fix: stop one company reading another company's data

## Description

Two small companies share a booking app built on Supabase. Sign in as the dog groomer and you can read every customer of the bike shop. You can change and delete their bookings too.

The mistake is easy to miss. Row-level security was switched on for bookings, but the rule let everyone through.

My test signs in as each company and tries to reach the other one's data. Before the fix, 17 of 21 checks failed. After it, all 21 pass, and each company can still use its own bookings.

This is a demo with made-up data, not client work. I can run the same check on your app.

## Skills

Supabase, PostgreSQL, Row-Level Security, Database Security, SQL, TypeScript

## Pictures, in this order

1. `docs/screenshot-before.png` goes first. The red bookings show the problem at a glance.
2. `docs/screenshot-after.png`
