// The guards of npm run stand:seed, as one pure function so every case can be
// tested without a network (scripts/check-stand-guards.mjs). Messages never
// contain a value: no address, ref, key or password, only variable names.
import { readFileSync } from "node:fs";
import localOnly from "./local-only.cjs";

export const STAND_VARIABLES = ["STAND_SUPABASE_URL", "STAND_SERVICE_ROLE_KEY", "STAND_PROJECT_REF", "STAND_DEMO_PASSWORD", "STAND_CONFIRM"];
export const MIN_PASSWORD_LENGTH = 16;
// A Supabase project ref: lower-case letters and digits (20 of them today).
const REF_PATTERN = /^[a-z0-9]{10,40}$/;

/** Every local demo password this machine knows: docs/DEMO.md and DEMO_PASSWORD. */
export function localDemoPasswords(env = process.env) {
  const passwords = [];
  try {
    const match = readFileSync(new URL("../../docs/DEMO.md", import.meta.url), "utf8").match(/password for every demo account:\*\*\s*`([^`]+)`/i);
    if (match) passwords.push(match[1]);
  } catch {
    // No docs file: nothing to compare with.
  }
  if (env.DEMO_PASSWORD) passwords.push(env.DEMO_PASSWORD);
  return passwords;
}

/**
 * Checks the environment of a stand seed. Returns { errors, rehearsal }.
 * Without STAND_REHEARSAL the address must be exactly
 * https://<STAND_PROJECT_REF>.supabase.co. With STAND_REHEARSAL=local the
 * address must instead be the local stack, and nothing else is accepted:
 * the rehearsal adds no address and drops no other check.
 */
export function checkStandEnv(env, localPasswords) {
  const errors = [];
  const value = (name) => (typeof env[name] === "string" ? env[name].trim() : "");

  const missing = STAND_VARIABLES.filter((name) => !value(name));
  if (missing.length) errors.push(`Missing: ${missing.join(", ")}.`);

  const rehearsalValue = value("STAND_REHEARSAL");
  if (rehearsalValue && rehearsalValue !== "local") errors.push('STAND_REHEARSAL may only be empty or "local".');
  const rehearsal = rehearsalValue === "local";

  const ref = value("STAND_PROJECT_REF");
  const url = value("STAND_SUPABASE_URL");
  if (ref && !REF_PATTERN.test(ref)) errors.push("STAND_PROJECT_REF is not a project ref (lower-case letters and digits, as in https://<ref>.supabase.co).");

  if (url) {
    if (rehearsal) {
      if (!localOnly.isLocalSupabaseUrl(url)) errors.push("STAND_REHEARSAL=local accepts only the local stack (http://127.0.0.1 or http://localhost) as STAND_SUPABASE_URL.");
    } else if (ref && url !== `https://${ref}.supabase.co`) {
      errors.push("STAND_SUPABASE_URL must be exactly https://<STAND_PROJECT_REF>.supabase.co (no path, no trailing slash, the same ref).");
    }
  }

  const confirm = value("STAND_CONFIRM");
  if (confirm && ref && confirm !== ref) errors.push("STAND_CONFIRM is not the project ref.");

  const password = typeof env.STAND_DEMO_PASSWORD === "string" ? env.STAND_DEMO_PASSWORD : "";
  if (password) {
    if (password.length < MIN_PASSWORD_LENGTH) errors.push(`STAND_DEMO_PASSWORD must have at least ${MIN_PASSWORD_LENGTH} characters.`);
    if (localPasswords.includes(password)) errors.push("STAND_DEMO_PASSWORD is the local demo password from docs/DEMO.md; the stand needs its own.");
  }

  return { errors, rehearsal };
}

/** Accounts whose e-mail is outside the demo domain (or that have none). */
export function accountsOutsideDomain(users, domain) {
  return users.filter((user) => !user.email || !user.email.toLowerCase().endsWith(`@${domain}`)).length;
}
