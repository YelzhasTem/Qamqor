// npm run stand:seed: fills the demo stand (a hosted Supabase project that
// holds invented data only) with the same demo data as the local seed.
// .github/workflows/stand.yml runs it after wiping the stand database; the
// owner never needs to run it by hand. See docs/STAND.md.
//
// Needs STAND_SUPABASE_URL, STAND_SERVICE_ROLE_KEY, STAND_PROJECT_REF,
// STAND_DEMO_PASSWORD and STAND_CONFIRM, and refuses unless all of this holds:
// - the address is exactly https://<STAND_PROJECT_REF>.supabase.co;
// - STAND_CONFIRM equals the ref;
// - the password has at least 16 characters and is not the local one;
// - the database has no accounts outside the demo domain.
// It prints counts only: never a password, a key, the address or the ref.
//
// Rehearsal: STAND_REHEARSAL=local makes it accept the local stack, and only
// the local stack, with every other check unchanged (used by npm run
// test:stand and CI). The stand workflow never sets it.
import { createClient } from "@supabase/supabase-js";
import { DEMO_DOMAIN, describeCounts, seedDemo } from "./lib/demo-seed.mjs";
import { accountsOutsideDomain, checkStandEnv, localDemoPasswords, STAND_VARIABLES } from "./lib/stand-guards.mjs";

const env = process.env;
const secrets = STAND_VARIABLES.map((name) => env[name]).filter((value) => typeof value === "string" && value.trim().length >= 4);

/** Replaces any secret value that might sit inside a message from a library. */
function redact(text) {
  let result = String(text);
  for (const secret of secrets) result = result.split(secret.trim()).join("***");
  return result;
}

function refuse(lines) {
  console.error(["stand:seed refused. Nothing was written.", ...lines.map((line) => `  - ${line}`)].join("\n"));
  process.exit(1);
}

const { errors, rehearsal } = checkStandEnv(env, localDemoPasswords(env));
if (errors.length) refuse(errors);

const url = env.STAND_SUPABASE_URL.trim();
const admin = createClient(url, env.STAND_SERVICE_ROLE_KEY.trim(), {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

try {
  // The last guard reads the database: every account must be a demo account.
  let outside = 0;
  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) refuse([`Could not list the accounts (${redact(error.message)}). Check STAND_SERVICE_ROLE_KEY.`]);
    outside += accountsOutsideDomain(data.users, DEMO_DOMAIN);
    if (data.users.length < 1000) break;
  }
  if (outside > 0) {
    refuse([`The database has ${outside} account(s) outside @${DEMO_DOMAIN}. The stand holds demo accounts only; run reset-and-seed, which wipes the database first.`]);
  }

  const counts = await seedDemo({ admin, password: env.STAND_DEMO_PASSWORD });
  console.log([rehearsal ? "Stand seed rehearsal finished on the local stack:" : "Stand seed finished:", describeCounts(counts), "  Demo e-mails: docs/DEMO.md. Password: the STAND_DEMO_PASSWORD secret."].join("\n"));
} catch (error) {
  console.error(`stand:seed failed: ${redact(error instanceof Error ? error.message : error)}`);
  process.exit(1);
}
