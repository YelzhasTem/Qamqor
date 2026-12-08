// Service-role client for the LOCAL Supabase stack only; keys come from `supabase status`.
const { execSync } = require('child_process');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const env = Object.fromEntries(execSync('npx supabase status -o env', { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  .trim().split('\n').filter((l) => l.includes('=')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, '')]; }));
require('../lib/local-only.cjs').exitUnlessLocal(env.API_URL);
const { createClient } = require(path.join(root, 'node_modules/@supabase/supabase-js'));
const db = createClient(env.API_URL, env.SERVICE_ROLE_KEY, { auth: { persistSession: false } });
async function userId(email) { const { data } = await db.auth.admin.listUsers({ perPage: 200 }); return data.users.find((u) => u.email === email)?.id; }
// A client signed in as one demo account (anon key and the person's own
// session), for proving that the database refuses something no screen offers.
async function userClient(email) {
  const { demoPassword } = require('../lib/demo-password.cjs');
  const client = createClient(env.API_URL, env.ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await client.auth.signInWithPassword({ email, password: demoPassword() });
  if (error) throw new Error(`sign in ${email}: ${error.message}`);
  return client;
}
module.exports = { db, userId, userClient };
