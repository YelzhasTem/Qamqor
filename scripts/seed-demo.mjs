// Demo data for the LOCAL Supabase stack.
//
//   npm run demo:reset   (db reset + this script)
//   npm run demo:seed    (this script alone)
//
// The data itself is in scripts/lib/demo-seed.mjs, shared with the stand seed.
// This entry writes only to the local stack (127.0.0.1 or localhost, see
// scripts/lib/local-only.cjs) and uses the local demo password, which is
// written in docs/DEMO.md and nowhere else.
import { createClient } from "@supabase/supabase-js";
import { clientOptions, getLocalSupabaseConfig } from "./lib/local-supabase.mjs";
import demoPasswordModule from "./lib/demo-password.cjs";
import { describeCounts, seedDemo } from "./lib/demo-seed.mjs";

const { url, serviceKey } = getLocalSupabaseConfig();
const admin = createClient(url, serviceKey, clientOptions);

const counts = await seedDemo({ admin, password: demoPasswordModule.demoPassword() });
console.log(["Demo data ready on the local stack:", describeCounts(counts), "  Accounts and password: docs/DEMO.md"].join("\n"));
