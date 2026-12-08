// The one guard of every script that writes to a database on this machine:
// demo:reset, demo:seed, db:reset, the test suites and the browser checks.
// They refuse to run unless the Supabase address is localhost or 127.0.0.1,
// so demo accounts and test users can never land in a hosted project. The
// demo stand has its own entry with its own guards: npm run stand:seed.
const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost']);

const REFUSAL =
  'Refusing to run: this script writes only to the local Supabase stack (http://127.0.0.1 or http://localhost). ' +
  'Check NEXT_PUBLIC_SUPABASE_URL in your environment and .env.local. The demo stand is filled by `npm run stand:seed` from the stand workflow, never by this script.';

function isLocalSupabaseUrl(value) {
  if (typeof value !== 'string' || !value) return false;
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return false;
  }
  return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && LOCAL_HOSTS.has(parsed.hostname);
}

/** Throws the one refusal message unless `value` is a local Supabase address. Never prints the address. */
function assertLocalSupabaseUrl(value) {
  if (!isLocalSupabaseUrl(value)) {
    const error = new Error(REFUSAL);
    error.code = 'NOT_LOCAL';
    throw error;
  }
}

/** For command-line entries: print the refusal and exit 1 instead of a stack trace. */
function exitUnlessLocal(value) {
  if (!isLocalSupabaseUrl(value)) {
    console.error(REFUSAL);
    process.exit(1);
  }
}

module.exports = { LOCAL_HOSTS, REFUSAL, isLocalSupabaseUrl, assertLocalSupabaseUrl, exitUnlessLocal };
