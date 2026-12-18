import { createClient } from "@supabase/supabase-js";

// The browser only ever gets the address and the publishable key.
// What each person may see is decided by the rules in the database.
const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
);

// Local demo users from supabase/seed.sql.
const DEMO_PASSWORD = "demo-password";
const DEMO_USERS = [
  { company: "Harbour Dog Grooming", email: "owner@harbour-dogs.example" },
  { company: "Northside Bike Repairs", email: "owner@northside-bikes.example" },
];

type Booking = {
  id: string;
  company_id: string;
  customer_name: string;
  service: string;
  starts_at: string;
  companies: { name: string } | null;
};

const app = document.querySelector<HTMLElement>("#app")!;

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});
const dayFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

async function signIn(email: string) {
  await supabase.auth.signOut({ scope: "local" });
  const { error } = await supabase.auth.signInWithPassword({ email, password: DEMO_PASSWORD });
  if (error) throw error;
  await showBookings();
}

function signInButton(user: (typeof DEMO_USERS)[number]) {
  return el(
    "button",
    { type: "button", onclick: () => run(() => signIn(user.email)) },
    `Sign in as ${user.company}`,
  );
}

function showSignIn() {
  app.replaceChildren(
    el("h1", {}, "Two companies share this booking app"),
    el("p", { className: "lead" }, "Sign in as either one to see which bookings the database hands over."),
    el("div", { className: "choices" }, ...DEMO_USERS.map(signInButton)),
  );
}

async function showBookings() {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;

  const membership = await supabase
    .from("company_members")
    .select("company_id, companies(name)")
    .eq("user_id", auth.user.id)
    .single<{ company_id: string; companies: { name: string } }>();
  if (membership.error) throw membership.error;
  const mine = membership.data;

  // No company filter here, on purpose: this asks for every booking the
  // database is willing to return to this user.
  const { data: bookings, error } = await supabase
    .from("bookings")
    .select("id, company_id, customer_name, service, starts_at, companies(name)")
    .order("starts_at")
    .returns<Booking[]>();
  if (error) throw error;

  const isMine = (booking: Booking) => booking.company_id === mine.company_id;
  const othersCount = bookings.filter((booking) => !isMine(booking)).length;

  const card = (booking: Booking) =>
    el(
      "div",
      { className: isMine(booking) ? "booking" : "booking leaked" },
      el("strong", {}, booking.customer_name),
      el("span", {}, booking.service),
      ...(isMine(booking) ? [] : [el("em", {}, booking.companies?.name ?? "Another company")]),
    );

  const rows = bookings.map((booking) =>
    el(
      "tr",
      {},
      el("th", { scope: "row" }, timeFormat.format(new Date(booking.starts_at))),
      el("td", {}, ...(isMine(booking) ? [card(booking)] : [])),
      el("td", {}, ...(isMine(booking) ? [] : [card(booking)])),
    ),
  );
  if (othersCount === 0 && rows.length > 0) {
    rows[0].lastElementChild!.replaceWith(
      el("td", { rowSpan: rows.length, className: "empty" }, "None. The database did not send any."),
    );
    rows.slice(1).forEach((row) => row.lastElementChild!.remove());
  }

  const other = DEMO_USERS.filter((user) => user.email !== auth.user.email);
  app.replaceChildren(
    el(
      "header",
      {},
      el("p", {}, "Signed in as ", el("strong", {}, mine.companies.name)),
      el(
        "div",
        { className: "choices" },
        ...other.map(signInButton),
        el("button", { type: "button", className: "quiet", onclick: () => run(signOut) }, "Sign out"),
      ),
    ),
    el(
      "h1",
      { className: othersCount ? "alert" : "" },
      el("span", {}, `You can see ${bookings.length} bookings. `),
      el("span", {}, othersCount ? `${othersCount} of them belong to another company.` : "All of them are yours."),
    ),
    el(
      "table",
      {},
      el("caption", {}, bookings.length ? dayFormat.format(new Date(bookings[0].starts_at)) : "No bookings yet"),
      el(
        "thead",
        {},
        el(
          "tr",
          {},
          el("th", { scope: "col" }, "Time"),
          el("th", { scope: "col" }, "Your bookings"),
          el("th", { scope: "col" }, "Other companies’ bookings"),
        ),
      ),
      el("tbody", {}, ...rows),
    ),
  );
}

async function signOut() {
  await supabase.auth.signOut({ scope: "local" });
  showSignIn();
}

async function run(action: () => Promise<void>) {
  try {
    await action();
  } catch (error) {
    console.error(error);
    app.replaceChildren(
      el("h1", {}, "The bookings could not be loaded"),
      el("p", { className: "lead" }, "Check that local Supabase is running (npm run db:start), then try again."),
      el("div", { className: "choices" }, ...DEMO_USERS.map(signInButton)),
    );
  }
}

const { data } = await supabase.auth.getSession();
if (data.session) await run(showBookings);
else showSignIn();
