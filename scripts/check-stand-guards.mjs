// npm run test:stand (after check-stand-settings.mjs). LOCAL only.
//
// Proves the guards of section 4 of the stand brief:
// 1. checkStandEnv refuses every wrong stand environment and accepts a right
//    one (pure, no network), and its messages never contain a value;
// 2. npm run stand:seed refuses those cases before writing anything, also
//    when the local database holds an account outside the demo domain;
// 3. every script that writes to a database here (db:reset, demo:reset,
//    demo:seed, the test suites, the browser checks) refuses a hosted address
//    with the one message of scripts/lib/local-only.cjs;
// 4. the rehearsal (STAND_REHEARSAL=local) ends with the same data as
//    npm run demo:reset, under the stand password instead of the local one.
// It runs demo:reset itself at the start and the end, so it leaves the usual
// local demo data behind.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import localOnly from "./lib/local-only.cjs";
import { clientOptions, getLocalSupabaseConfig } from "./lib/local-supabase.mjs";
import { DEMO_DOMAIN } from "./lib/demo-seed.mjs";
import { checkStandEnv, localDemoPasswords } from "./lib/stand-guards.mjs";

let count = 0;
async function ok(label, fn) {
  await fn();
  count += 1;
  console.log(`  ok  ${label}`);
}

const local = getLocalSupabaseConfig();
// A reset restarts the local Auth service and drops open connections, so the
// client is made again (and waits for Auth) after every reset.
let admin = createClient(local.url, local.serviceKey, clientOptions);
async function freshAdmin() {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    admin = createClient(local.url, local.serviceKey, clientOptions);
    const { error } = await admin.auth.admin.listUsers({ perPage: 1 });
    if (!error) return;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error("local Auth did not come back after the reset");
}
const localPasswords = localDemoPasswords();
assert(localPasswords.length > 0, "the local demo password was not found in docs/DEMO.md");

// Invented values only. The ref has the shape of a real one and points nowhere we use.
const REF = "qqqqqqqqqqqqqqqqqqqq";
const STAND_PASSWORD = `rehearsal-${randomBytes(12).toString("hex")}`;
const hosted = {
  STAND_SUPABASE_URL: `https://${REF}.supabase.co`,
  STAND_SERVICE_ROLE_KEY: "not-a-real-service-role-key",
  STAND_PROJECT_REF: REF,
  STAND_DEMO_PASSWORD: STAND_PASSWORD,
  STAND_CONFIRM: REF,
};
const rehearsal = { ...hosted, STAND_SUPABASE_URL: local.url, STAND_SERVICE_ROLE_KEY: local.serviceKey, STAND_REHEARSAL: "local" };
const values = [REF, STAND_PASSWORD, ...localPasswords, "not-a-real-service-role-key", local.serviceKey];

function errorsOf(env) {
  const { errors } = checkStandEnv(env, localPasswords);
  const text = errors.join("\n");
  for (const value of values) assert(!text.includes(value), "a guard message contains a value");
  return text;
}

// 1. The pure guard ----------------------------------------------------------

await ok("a complete stand environment passes the guards", () => assert.equal(errorsOf(hosted), ""));
await ok("the rehearsal on the local stack passes the guards", () => assert.equal(errorsOf(rehearsal), ""));
await ok("every missing variable is named", () => {
  assert.match(errorsOf({}), /Missing: STAND_SUPABASE_URL, STAND_SERVICE_ROLE_KEY, STAND_PROJECT_REF, STAND_DEMO_PASSWORD, STAND_CONFIRM\./);
  for (const name of Object.keys(hosted)) assert.match(errorsOf({ ...hosted, [name]: "  " }), new RegExp(`Missing: ${name}\\.`));
});
const wrongAddresses = {
  "http instead of https": `http://${REF}.supabase.co`,
  "a trailing slash": `https://${REF}.supabase.co/`,
  "a path": `https://${REF}.supabase.co/rest/v1`,
  "another ref": "https://wwwwwwwwwwwwwwwwwwww.supabase.co",
  "another domain": `https://${REF}.supabase.co.example.org`,
  "a custom domain": "https://db.example.org",
  "the local stack without the rehearsal switch": local.url,
  "upper case": `https://${REF.toUpperCase()}.supabase.co`,
};
for (const [label, url] of Object.entries(wrongAddresses)) {
  await ok(`refused: an address with ${label}`, () => assert.match(errorsOf({ ...hosted, STAND_SUPABASE_URL: url }), /must be exactly https:\/\/<STAND_PROJECT_REF>\.supabase\.co/));
}
await ok("refused: a ref that is not a ref", () => assert.match(errorsOf({ ...hosted, STAND_PROJECT_REF: "My Project", STAND_CONFIRM: "My Project" }), /is not a project ref/));
await ok("refused: a confirmation that is not the ref", () => assert.match(errorsOf({ ...hosted, STAND_CONFIRM: "wwwwwwwwwwwwwwwwwwww" }), /STAND_CONFIRM is not the project ref/));
await ok("refused: a password of 15 characters", () => assert.match(errorsOf({ ...hosted, STAND_DEMO_PASSWORD: "x".repeat(15) }), /at least 16 characters/));
await ok("accepted: a password of exactly 16 characters", () => assert.equal(errorsOf({ ...hosted, STAND_DEMO_PASSWORD: "x".repeat(16) }), ""));
await ok("refused: the local demo password", () => assert.match(errorsOf({ ...hosted, STAND_DEMO_PASSWORD: localPasswords[0] }), /local demo password/));
await ok("refused: the rehearsal switch with a hosted address", () => assert.match(errorsOf({ ...hosted, STAND_REHEARSAL: "local" }), /accepts only the local stack/));
await ok("refused: the rehearsal switch with any other value", () => assert.match(errorsOf({ ...rehearsal, STAND_REHEARSAL: "yes" }), /may only be empty or "local"/));
await ok("refused: the rehearsal with a local address on another host name", () => assert.match(errorsOf({ ...rehearsal, STAND_SUPABASE_URL: "http://127.0.0.2:54321" }), /accepts only the local stack/));

// 2. The stand seed entry ----------------------------------------------------

// Children get a clean environment: no NEXT_PUBLIC_* or STAND_* from this shell.
const baseEnv = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(STAND_|NEXT_PUBLIC_|SUPABASE_|DEMO_PASSWORD$)/.test(name)));
function run(command, args, env) {
  const result = spawnSync(command, args, { env: { ...baseEnv, ...env }, encoding: "utf8" });
  return { status: result.status, output: `${result.stdout}\n${result.stderr}` };
}
async function userCount() {
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  assert.ifError(error);
  return data.users.length;
}

function assertRefusedStand(result) {
  assert.equal(result.status, 1, result.output);
  assert.match(result.output, /stand:seed refused\. Nothing was written\./);
  for (const value of values) assert(!result.output.includes(value), "stand:seed printed a value");
}

const before = await userCount();
const standCases = {
  "every variable missing": {},
  "a confirmation that is not the ref": { ...rehearsal, STAND_CONFIRM: "wwwwwwwwwwwwwwwwwwww" },
  "the local demo password": { ...rehearsal, STAND_DEMO_PASSWORD: localPasswords[0] },
  "a short password": { ...rehearsal, STAND_DEMO_PASSWORD: "short-password" },
  "the local stack without the rehearsal switch": { ...rehearsal, STAND_REHEARSAL: "" },
  "the rehearsal switch with a hosted address": { ...hosted, STAND_REHEARSAL: "local" },
};
for (const [label, env] of Object.entries(standCases)) {
  await ok(`stand:seed refuses ${label}`, () => assertRefusedStand(run(process.execPath, ["scripts/stand-seed.mjs"], env)));
}
await ok("stand:seed refuses a database with an account outside the demo domain", async () => {
  const email = `outsider-${randomBytes(4).toString("hex")}@example.org`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: STAND_PASSWORD, email_confirm: true, user_metadata: { full_name: "Outsider" } });
  assert.ifError(error);
  try {
    const result = run(process.execPath, ["scripts/stand-seed.mjs"], rehearsal);
    assertRefusedStand(result);
    assert.match(result.output, /1 account\(s\) outside @demo\.qamqor\.test/);
  } finally {
    assert.ifError((await admin.auth.admin.deleteUser(data.user.id)).error);
  }
});
for (const [label, env] of Object.entries(standCases)) {
  await ok(`stand:wipe refuses ${label}`, () => {
    const result = run(process.execPath, ["scripts/stand-wipe.mjs"], env);
    assert.equal(result.status, 1, result.output);
    assert.match(result.output, /stand:wipe refused\. Nothing was deleted\./);
    for (const value of values) assert(!result.output.includes(value), "stand:wipe printed a value");
  });
}
await ok("nothing was written by the refused runs", async () => assert.equal(await userCount(), before));

// 3. The local-only guard of every other script ------------------------------

const HOSTED_URL = `https://${REF}.supabase.co`;
const localEntries = {
  "demo:seed": [process.execPath, ["scripts/seed-demo.mjs"]],
  "db:reset": [process.execPath, ["scripts/db-reset.mjs"]],
  "test:supabase": [process.execPath, ["scripts/smoke-supabase.mjs"]],
  "test:access": [process.execPath, ["scripts/smoke-organizations.mjs"]],
  "test:time": [process.execPath, ["scripts/check-almaty-time.mjs"]],
  "the browser checks (e2e.cjs)": [process.execPath, ["scripts/e2e/e2e.cjs"]],
  "the browser checks (e2e-part4.cjs)": [process.execPath, ["scripts/e2e/e2e-part4.cjs"]],
  "the browser checks (e2e-part4b.cjs)": [process.execPath, ["scripts/e2e/e2e-part4b.cjs"]],
};
for (const [label, [command, args]] of Object.entries(localEntries)) {
  await ok(`${label} refuses a hosted NEXT_PUBLIC_SUPABASE_URL`, () => {
    const result = run(command, args, { NEXT_PUBLIC_SUPABASE_URL: HOSTED_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY: "x", SUPABASE_SERVICE_ROLE_KEY: "x" });
    assert.equal(result.status, 1, result.output);
    assert(result.output.includes(localOnly.REFUSAL), result.output);
    assert(!result.output.includes(REF), "a script printed the hosted address");
  });
}
await ok("db:reset refuses any argument (such as --remote)", () => {
  const result = run(process.execPath, ["scripts/db-reset.mjs", "--remote"], {});
  assert.equal(result.status, 1, result.output);
  assert(result.output.includes(localOnly.REFUSAL));
});
await ok("db:reset refuses a hosted SUPABASE_DB_URL", () => {
  const result = run(process.execPath, ["scripts/db-reset.mjs"], { SUPABASE_DB_URL: `postgresql://postgres:x@db.${REF}.supabase.co:5432/postgres` });
  assert.equal(result.status, 1, result.output);
  assert(result.output.includes(localOnly.REFUSAL));
});
await ok("demo:reset stops before the reset when the address is hosted", async () => {
  const result = run("npm", ["run", "demo:reset", "--silent"], { NEXT_PUBLIC_SUPABASE_URL: HOSTED_URL });
  assert.notEqual(result.status, 0, result.output);
  assert(result.output.includes(localOnly.REFUSAL));
  assert.equal(await userCount(), before);
});
await ok("the guard accepts exactly localhost and 127.0.0.1", () => {
  for (const url of ["http://127.0.0.1:54321", "http://localhost:54321", "http://localhost:3000"]) assert(localOnly.isLocalSupabaseUrl(url), url);
  for (const url of [HOSTED_URL, "http://127.0.0.2:54321", "http://localhost.example.org", "http://10.0.0.5:54321", "file:///tmp/x", "", undefined]) assert(!localOnly.isLocalSupabaseUrl(url), String(url));
});

// 4. The rehearsal ends with the same data as demo:reset ---------------------

async function rows(table, columns) {
  const { data, error } = await admin.from(table).select(columns).limit(10000);
  assert.ifError(error);
  return data;
}
/** Everything the seed decides, by name instead of id, sorted. Times and ids differ between runs. */
async function snapshot() {
  const users = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    assert.ifError(error);
    users.push(...data.users);
    if (data.users.length < 1000) break;
  }
  const email = Object.fromEntries(users.map((user) => [user.id, user.email]));
  const organizations = await rows("organizations", "id,slug,name,summary,category,is_demo,status");
  const org = Object.fromEntries(organizations.map((row) => [row.id, row.slug]));
  const projects = await rows("projects", "id,title,description,category,address,format,volunteer_hours,required_volunteers,status,benefits,organization_id,coordinator_id");
  const project = Object.fromEntries(projects.map((row) => [row.id, row.title]));
  const achievement = Object.fromEntries((await rows("achievements", "id,title")).map((row) => [row.id, row.title]));
  const sort = (list) => list.map((item) => JSON.stringify(item)).sort();
  return {
    users: sort(users.map((user) => [user.email, user.email_confirmed_at ? "confirmed" : "unconfirmed", user.user_metadata?.full_name ?? null])),
    profiles: sort((await rows("profiles", "id,role,full_name,phone,onboarded_at,public_profile,consent_version")).map((row) => [email[row.id], row.role, row.full_name, row.phone, Boolean(row.onboarded_at), row.public_profile, row.consent_version])),
    organizations: sort(organizations.map((row) => [row.slug, row.name, row.summary, row.category, row.is_demo, row.status])),
    members: sort((await rows("organization_members", "organization_id,user_id,role")).map((row) => [org[row.organization_id], email[row.user_id], row.role])),
    projects: sort(projects.map((row) => [row.title, row.description, row.category, row.address, row.format, row.volunteer_hours, row.required_volunteers, row.status, row.benefits, org[row.organization_id], email[row.coordinator_id]])),
    coordinators: sort((await rows("project_coordinators", "project_id,user_id,assigned_by")).map((row) => [project[row.project_id], email[row.user_id], email[row.assigned_by]])),
    applications: sort((await rows("project_applications", "project_id,volunteer_id,status")).map((row) => [project[row.project_id], email[row.volunteer_id], row.status])),
    hours: sort((await rows("volunteer_hours", "project_id,volunteer_id,hours,status,confirmed_by")).map((row) => [project[row.project_id], email[row.volunteer_id], row.hours, row.status, email[row.confirmed_by] ?? null])),
    certificates: sort((await rows("certificates", "project_id,volunteer_id")).map((row) => [project[row.project_id], email[row.volunteer_id]])),
    achievements: sort((await rows("volunteer_achievements", "volunteer_id,achievement_id")).map((row) => [email[row.volunteer_id], achievement[row.achievement_id]])),
  };
}
async function signsIn(address, password) {
  const client = createClient(local.url, local.anonKey, clientOptions);
  const { error } = await client.auth.signInWithPassword({ email: address, password });
  return !error;
}

function mustPass(result, label) {
  assert.equal(result.status, 0, `${label} failed:\n${result.output}`);
  return result.output;
}

let reference;
await ok("demo:reset gives the reference data", async () => {
  mustPass(run("npm", ["run", "demo:reset", "--silent"], {}), "demo:reset");
  await freshAdmin();
  reference = await snapshot();
  assert(reference.users.length > 60);
});
let rehearsalOutput = "";
await ok("the rehearsal (db:reset, then stand:seed with STAND_REHEARSAL=local) runs", async () => {
  mustPass(run("npm", ["run", "db:reset", "--silent"], {}), "db:reset");
  rehearsalOutput = mustPass(run(process.execPath, ["scripts/stand-seed.mjs"], rehearsal), "stand:seed rehearsal");
  await freshAdmin();
  assert.match(rehearsalOutput, /Stand seed rehearsal finished on the local stack:/);
});
await ok("stand:seed prints counts only: no password, key, address or ref", () => {
  for (const value of [...values, local.url, local.anonKey]) assert(!rehearsalOutput.includes(value), "stand:seed printed a value");
});
await ok("the rehearsal ends with the same data as demo:reset", async () => {
  const rehearsed = await snapshot();
  for (const key of Object.keys(reference)) assert.deepEqual(rehearsed[key], reference[key], `${key} differ`);
});
await ok("the demo accounts take the stand password, not the local one", async () => {
  assert(await signsIn(`admin@${DEMO_DOMAIN}`, STAND_PASSWORD));
  assert(await signsIn(`volunteer01@${DEMO_DOMAIN}`, STAND_PASSWORD));
  assert(!(await signsIn(`admin@${DEMO_DOMAIN}`, localPasswords[0])));
});
await ok("stand:seed runs again on its own data (a second seed replaces the first)", async () => {
  mustPass(run(process.execPath, ["scripts/stand-seed.mjs"], rehearsal), "second stand:seed");
  const again = await snapshot();
  assert.deepEqual(again.users, reference.users);
  assert.deepEqual(again.applications, reference.applications);
});
await ok("the wipe rehearsal deletes every account and stored file, and the seed then succeeds", async () => {
  const email = `visitor-${randomBytes(4).toString("hex")}@example.org`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: STAND_PASSWORD, email_confirm: true, user_metadata: { full_name: "Visitor" } });
  assert.ifError(error);
  const upload = await admin.storage.from("avatars").upload(`${data.user.id}/photo.png`, Buffer.from("not really a png"), { contentType: "image/png" });
  assert.ifError(upload.error);
  assertRefusedStand(run(process.execPath, ["scripts/stand-seed.mjs"], rehearsal));
  const output = mustPass(run(process.execPath, ["scripts/stand-wipe.mjs"], rehearsal), "stand:wipe rehearsal");
  assert.match(output, /Stand wipe rehearsal finished on the local stack: \d+ accounts and 1 stored files deleted\./);
  for (const value of [...values, local.url]) assert(!output.includes(value), "stand:wipe printed a value");
  await freshAdmin();
  assert.equal(await userCount(), 0);
  const left = await admin.storage.from("avatars").list(data.user.id);
  assert.equal(left.data.length, 0);
  mustPass(run(process.execPath, ["scripts/stand-seed.mjs"], rehearsal), "stand:seed after the wipe");
  await freshAdmin();
  assert.deepEqual((await snapshot()).applications, reference.applications);
});
await ok("demo:reset restores the local demo data", async () => {
  mustPass(run("npm", ["run", "demo:reset", "--silent"], {}), "demo:reset");
  await freshAdmin();
  assert(await signsIn(`admin@${DEMO_DOMAIN}`, localPasswords[0]));
});

console.log(`Stand guard checks passed (${count}).`);
