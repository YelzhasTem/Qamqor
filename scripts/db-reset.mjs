// npm run db:reset: drops the LOCAL database and runs every migration and
// supabase/seed.sql. `supabase db reset` targets the local stack unless it is
// given --remote (or --linked, --db-url), so this wrapper takes no arguments
// at all, and refuses when the environment points the scripts elsewhere.
import { spawnSync } from "node:child_process";
import localOnly from "./lib/local-only.cjs";

if (process.argv.length > 2) {
  console.error(`${localOnly.REFUSAL}\n(db:reset takes no arguments; it always resets the local stack.)`);
  process.exit(1);
}
if (process.env.NEXT_PUBLIC_SUPABASE_URL) localOnly.exitUnlessLocal(process.env.NEXT_PUBLIC_SUPABASE_URL);
for (const name of ["SUPABASE_DB_URL", "DATABASE_URL"]) {
  if (process.env[name]) {
    const host = (() => { try { return new URL(process.env[name]).hostname; } catch { return ""; } })();
    if (!localOnly.LOCAL_HOSTS.has(host)) {
      console.error(localOnly.REFUSAL);
      process.exit(1);
    }
  }
}

const result = spawnSync("npx", ["supabase", "db", "reset"], { stdio: "inherit" });
process.exit(result.status ?? 1);
