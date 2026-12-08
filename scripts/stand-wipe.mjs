// npm run stand:wipe: deletes EVERY account and every stored file (avatars,
// project covers) on the demo stand. The stand workflow runs it as the first
// step of reset-and-seed, before `supabase db reset --remote` drops and
// rebuilds the schema, so nothing a visitor typed or uploaded survives a reset
// whatever the CLI does with the auth and storage schemas.
//
// Same variables and the same guards as npm run stand:seed (address exactly
// https://<STAND_PROJECT_REF>.supabase.co, STAND_CONFIRM equal to the ref, a
// stand password that is not the local one), and the same rehearsal switch:
// STAND_REHEARSAL=local accepts the local stack and nothing else. Prints
// counts only.
import { createClient } from "@supabase/supabase-js";
import { checkStandEnv, localDemoPasswords, STAND_VARIABLES } from "./lib/stand-guards.mjs";

const env = process.env;
const secrets = STAND_VARIABLES.map((name) => env[name]).filter((value) => typeof value === "string" && value.trim().length >= 4);
const redact = (text) => secrets.reduce((result, secret) => result.split(secret.trim()).join("***"), String(text));

const { errors, rehearsal } = checkStandEnv(env, localDemoPasswords(env));
if (errors.length) {
  console.error(["stand:wipe refused. Nothing was deleted.", ...errors.map((line) => `  - ${line}`)].join("\n"));
  process.exit(1);
}

const admin = createClient(env.STAND_SUPABASE_URL.trim(), env.STAND_SERVICE_ROLE_KEY.trim(), {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

async function listFiles(bucket, prefix = "") {
  const files = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await admin.storage.from(bucket).list(prefix, { limit: 1000, offset });
    if (error) throw new Error(`list ${bucket}: ${error.message}`);
    for (const item of data) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      // Folders come back without an id.
      if (item.id) files.push(path);
      else files.push(...(await listFiles(bucket, path)));
    }
    if (data.length < 1000) break;
  }
  return files;
}

try {
  let files = 0;
  const { data: buckets, error: bucketError } = await admin.storage.listBuckets();
  if (bucketError) throw new Error(`list buckets: ${bucketError.message}`);
  for (const bucket of buckets) {
    const paths = await listFiles(bucket.id);
    for (let index = 0; index < paths.length; index += 100) {
      const { error } = await admin.storage.from(bucket.id).remove(paths.slice(index, index + 100));
      if (error) throw new Error(`remove files in ${bucket.id}: ${error.message}`);
    }
    files += paths.length;
  }

  let accounts = 0;
  for (;;) {
    const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (error) throw new Error(`list accounts: ${error.message}`);
    if (!data.users.length) break;
    for (const user of data.users) {
      const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
      if (deleteError) throw new Error(`delete an account: ${deleteError.message}`);
      accounts += 1;
    }
  }
  console.log(`${rehearsal ? "Stand wipe rehearsal finished on the local stack" : "Stand wipe finished"}: ${accounts} accounts and ${files} stored files deleted.`);
} catch (error) {
  console.error(`stand:wipe failed: ${redact(error instanceof Error ? error.message : error)}`);
  process.exit(1);
}
