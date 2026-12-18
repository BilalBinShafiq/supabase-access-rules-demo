// Signs in as each demo company through the normal public API, with the same
// publishable key the browser uses, and checks what that company can reach.
// No secret key and no direct database connection are used here.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Keep the report to the findings. Remove this line to see stack traces.
Error.stackTraceLimit = 0;

process.loadEnvFile(".env.local");
const url = process.env.VITE_SUPABASE_URL!;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY!;
const { hostname } = new URL(url);
assert.ok(
  hostname === "127.0.0.1" || hostname === "localhost",
  "These tests write and delete rows. They only run against a local database.",
);
assert.ok(key.startsWith("sb_publishable_"), "The tests must use the public key");

const harbour = {
  name: "Harbour Dog Grooming",
  email: "owner@harbour-dogs.example",
  userId: "a0000000-0000-4000-8000-000000000001",
  companyId: "a0000000-0000-4000-8000-00000000000a",
};
const northside = {
  name: "Northside Bike Repairs",
  email: "owner@northside-bikes.example",
  userId: "b0000000-0000-4000-8000-000000000001",
  companyId: "b0000000-0000-4000-8000-00000000000b",
};
type Company = typeof harbour;

const newClient = () =>
  createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function signIn(company: Company): Promise<SupabaseClient> {
  const client = newClient();
  const { error } = await client.auth.signInWithPassword({
    email: company.email,
    password: "demo-password",
  });
  assert.ifError(error);
  return client;
}

// A company adds a throwaway booking of its own for a test to work on.
async function addBooking(client: SupabaseClient, company: Company): Promise<string> {
  const { data, error } = await client
    .from("bookings")
    .insert({
      company_id: company.companyId,
      customer_name: "Test customer",
      service: "Test service",
      starts_at: "2027-04-01T09:00:00Z",
    })
    .select("id")
    .single();
  assert.ifError(error);
  return data!.id;
}

async function readBooking(client: SupabaseClient, id: string) {
  const { data, error } = await client.from("bookings").select("*").eq("id", id).maybeSingle();
  assert.ifError(error);
  return data;
}

for (const [me, other] of [
  [harbour, northside],
  [northside, harbour],
] as const) {
  describe(`Signed in as ${me.name}`, () => {
    let mine: SupabaseClient;
    let theirs: SupabaseClient;

    before(async () => {
      mine = await signIn(me);
      theirs = await signIn(other);
    });

    // Remove throwaway rows, whichever company they ended up in.
    after(async () => {
      for (const client of [mine, theirs]) {
        const { error } = await client.from("bookings").delete().eq("service", "Test service");
        assert.ifError(error);
      }
    });

    test("sees its own four bookings", async () => {
      const { data, error } = await mine
        .from("bookings")
        .select("id")
        .eq("company_id", me.companyId)
        .neq("service", "Test service");
      assert.ifError(error);
      assert.equal(data!.length, 4);
    });

    test("can add, change and delete its own booking", async () => {
      const id = await addBooking(mine, me);
      const changed = await mine.from("bookings").update({ customer_name: "Changed" }).eq("id", id);
      assert.ifError(changed.error);
      assert.equal((await readBooking(mine, id)).customer_name, "Changed");
      const deleted = await mine.from("bookings").delete().eq("id", id);
      assert.ifError(deleted.error);
      assert.equal(await readBooking(mine, id), null);
    });

    test("cannot read the other company's bookings", async () => {
      const { data, error } = await mine.from("bookings").select("company_id, customer_name");
      assert.ifError(error);
      const leaked = data!
        .filter((row) => row.company_id !== me.companyId)
        .map((row) => row.customer_name)
        .sort();
      assert.deepEqual(leaked, [], `It can read ${other.name} customers: ${leaked.join(", ")}`);
    });

    test("cannot add a booking to the other company", async () => {
      const { error } = await mine.from("bookings").insert({
        company_id: other.companyId,
        customer_name: "Planted by another company",
        service: "Test service",
        starts_at: "2027-04-01T10:00:00Z",
      });
      assert.equal(error?.code, "42501", "The database accepted the booking");
    });

    test("cannot change the other company's booking", async () => {
      const id = await addBooking(theirs, other);
      await mine.from("bookings").update({ customer_name: "Changed by another company" }).eq("id", id);
      assert.equal((await readBooking(theirs, id))?.customer_name, "Test customer");
    });

    test("cannot move its own booking into the other company", async () => {
      const id = await addBooking(mine, me);
      const { error } = await mine
        .from("bookings")
        .update({ company_id: other.companyId })
        .eq("id", id);
      assert.equal(error?.code, "42501", "The database accepted the move");
    });

    test("cannot delete the other company's booking", async () => {
      const id = await addBooking(theirs, other);
      await mine.from("bookings").delete().eq("id", id);
      assert.ok(await readBooking(theirs, id), "The other company's booking is gone");
    });

    test("cannot see the other company or its members", async () => {
      const companies = await mine.from("companies").select("id");
      const members = await mine.from("company_members").select("company_id");
      assert.ifError(companies.error);
      assert.ifError(members.error);
      assert.deepEqual(companies.data, [{ id: me.companyId }]);
      assert.deepEqual(members.data, [{ company_id: me.companyId }]);
    });

    test("cannot make itself a member of the other company", async () => {
      const { error } = await mine
        .from("company_members")
        .insert({ user_id: me.userId, company_id: other.companyId });
      // If it worked, undo it so the demo data stays as it was.
      if (!error) {
        const undo = await mine
          .from("company_members")
          .delete()
          .match({ user_id: me.userId, company_id: other.companyId });
        assert.ifError(undo.error);
      }
      assert.equal(error?.code, "42501", "The database accepted the new membership");
    });
  });
}

describe("Not signed in", () => {
  for (const table of ["bookings", "companies", "company_members"]) {
    test(`cannot read ${table}`, async () => {
      const { data, error } = await newClient().from(table).select("*");
      assert.equal(data?.length ?? 0, 0, `A visitor can read ${data?.length} rows`);
      assert.equal(error?.code, "42501");
    });
  }
});
