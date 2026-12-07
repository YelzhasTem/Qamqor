// The one place that turns database and API errors into messages for people.
// Database functions raise stable codes (see the migrations
// 20261125090000_application_guards_and_checkin_codes.sql,
// 20261207091000_application_status_checkin_and_hours.sql and
// 20261207110000_roles_by_project.sql); raw error text is never shown to a user.
import type { Dictionary } from "@/lib/i18n/dictionaries";

const volunteerCodes = [
  "not_authenticated",
  "not_a_volunteer",
  "project_not_open",
  "project_full",
  "already_applied",
  "organization_not_active",
  "not_a_member",
  "staff_cannot_leave",
  "organization_not_found",
  "invalid_input",
  "file_too_large",
  "file_type",
  "unknown",
] as const;

const staffCodes = [
  "not_staff",
  "application_not_found",
  "invalid_transition",
  "mixed_projects",
  "own_application",
  "checkin_not_found",
  "checkin_too_early",
  "checkin_closed",
  "hours_not_offered",
  "hours_already_confirmed",
  "hours_out_of_range",
  "hours_not_allowed",
  "organization_required",
  "project_owner_locked",
  "project_has_applications",
  "project_not_found",
  "whatsapp_required",
  // Part 4b: roles by project.
  "field_not_allowed",
  "capacity_below_taken",
  "not_assigned",
] as const;

// Part 4: consent, deleting an account, corrected hours.
const personalCodes = [
  "consent_required",
  "staff_cannot_delete_account",
  "not_head",
  "reason_too_short",
  "hours_not_confirmed",
] as const;

// Part 4: admin screens and teams.
const adminCodes = [
  "not_allowed",
  "user_not_found",
  "cannot_appoint_admin",
  "already_staff_elsewhere",
  "not_in_team",
  "slug_taken",
] as const;

export const appErrorCodes = [...volunteerCodes, ...staffCodes, ...personalCodes, ...adminCodes] as const;

export type AppErrorCode = (typeof appErrorCodes)[number];

type ErrorLike = { message?: string | null; code?: string | null } | null | undefined;

export function isAppErrorCode(value: unknown): value is AppErrorCode {
  return typeof value === "string" && (appErrorCodes as readonly string[]).includes(value);
}

/** Stable code for any Supabase, PostgREST or thrown error. */
export function toErrorCode(error: ErrorLike | unknown): AppErrorCode {
  const value = (error ?? {}) as { message?: unknown; code?: unknown };
  const message = typeof value.message === "string" ? value.message.trim() : "";
  const code = typeof value.code === "string" ? value.code : "";
  if (isAppErrorCode(message)) return message;
  if (/WhatsApp group link is required/i.test(message)) return "whatsapp_required";
  if (code === "23505") return "already_applied";
  if (code === "23514" || code === "22P02" || code === "22007" || code === "22008") return "invalid_input";
  if (code === "P0002") return "organization_not_found";
  if (code === "42501" && /coordinator|head|staff/i.test(message)) return "staff_cannot_leave";
  if (code === "42501" && /row-level security/i.test(message)) return "not_staff";
  if (code === "QA401" || code === "PGRST301") return "not_authenticated";
  return "unknown";
}

/** Translated message for an error code, for toasts and form messages. */
export function errorText(code: string | null | undefined, t: Dictionary) {
  if (!isAppErrorCode(code)) return t.volunteer.errors.unknown;
  if (code in t.admin.errors) return t.admin.errors[code as keyof Dictionary["admin"]["errors"]];
  if (code in t.personal.errors) return t.personal.errors[code as keyof Dictionary["personal"]["errors"]];
  if (code in t.coordinator.errors) return t.coordinator.errors[code as keyof Dictionary["coordinator"]["errors"]];
  return t.volunteer.errors[code as keyof Dictionary["volunteer"]["errors"]];
}
