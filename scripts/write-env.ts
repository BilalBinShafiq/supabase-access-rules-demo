// Writes .env.local for the browser app from the running local stack.
// It copies two values only: the address and the publishable key.
// The secret key is never written anywhere the browser could read it.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const status = JSON.parse(
  execFileSync("supabase", ["status", "-o", "json"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }),
);

const { API_URL, PUBLISHABLE_KEY } = status;
if (!API_URL || !PUBLISHABLE_KEY?.startsWith("sb_publishable_")) {
  throw new Error("Local Supabase did not report an address and a publishable key.");
}

writeFileSync(
  ".env.local",
  `VITE_SUPABASE_URL=${API_URL}\nVITE_SUPABASE_PUBLISHABLE_KEY=${PUBLISHABLE_KEY}\n`,
);
console.log(`Wrote .env.local for ${API_URL}`);
