"use server";

import { revalidatePath } from "next/cache";
import { getCurrentProfile, requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/actions/profile";
import { toErrorCode } from "@/lib/errors";
import type { Database } from "@/types/database";

type ApplicationStatus = Database["public"]["Enums"]["application_status"];

function revalidateVolunteerScreens(projectId: string) {
  revalidatePath("/");
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/applications");
  revalidatePath("/dashboard");
  revalidatePath("/qr");
}

/**
 * Applies through public.apply_to_project, which joins the organization when
 * needed. Errors come back as stable codes (src/lib/errors.ts), never as raw
 * database text.
 */
export async function applyToProjectAction(projectId: string): Promise<ActionResult<{ applicationId: string; status: ApplicationStatus }>> {
  await requireRole("volunteer");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("apply_to_project", { target: projectId });
  if (error || !data) return { success: false, error: toErrorCode(error) };
  revalidateVolunteerScreens(projectId);
  revalidatePath("/profile");
  return { success: true, data: { applicationId: data.id, status: data.status } };
}

/** Deletes the caller's own pending or approved application (RLS decides). */
export async function cancelApplicationAction(applicationId: string, projectId: string): Promise<ActionResult> {
  const profile = await requireRole("volunteer");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("project_applications")
    .delete()
    .eq("id", applicationId)
    .eq("volunteer_id", profile.id)
    .select("id");
  if (error) return { success: false, error: toErrorCode(error) };
  if (!data?.length) return { success: false, error: "unknown" };
  revalidateVolunteerScreens(projectId);
  return { success: true };
}

// The staff actions below are open to whoever manages the project: an
// organization coordinator or a coordinator of that project. The database
// functions decide (public.manages_project) and answer not_staff to everyone
// else, so the actions only make sure somebody is signed in and never redirect.

function revalidateStaffScreens(projectId?: string | null) {
  revalidatePath("/cabinet");
  revalidatePath("/coordinating");
  revalidatePath("/dashboard");
  revalidatePath("/coordinator", "layout");
  if (projectId) {
    revalidatePath(`/projects/${projectId}`);
    revalidatePath(`/coordinator/projects/${projectId}`);
  }
  revalidatePath("/applications");
  revalidatePath("/qr");
  revalidatePath("/hours");
}

async function projectOf(applicationIds: string[]) {
  const supabase = await createClient();
  const { data } = await supabase.from("project_applications").select("project_id").in("id", applicationIds.slice(0, 1)).maybeSingle();
  return data?.project_id ?? null;
}

const staffStatuses = ["approved", "rejected", "attended"] as const;
export type StaffApplicationStatus = (typeof staffStatuses)[number];

/**
 * Bulk status change through public.set_application_status: one project, all
 * or nothing, capacity and allowed moves checked by the database.
 */
export async function setApplicationStatusAction(applicationIds: string[], status: StaffApplicationStatus): Promise<ActionResult<{ count: number }>> {
  if (!(await getCurrentProfile())) return { success: false, error: "not_authenticated" };
  if (!applicationIds.length || !staffStatuses.includes(status)) return { success: false, error: "invalid_input" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("set_application_status", { application_ids: applicationIds, new_status: status });
  if (error) return { success: false, error: toErrorCode(error) };
  revalidateStaffScreens(await projectOf(applicationIds));
  return { success: true, data: { count: data ?? applicationIds.length } };
}

export type CheckinResult = Database["public"]["CompositeTypes"]["checkin_result"];
export type CheckinActionResult =
  | { success: true; data: CheckinResult }
  | { success: false; error: string; data?: CheckinResult };

/**
 * Checks in the volunteer behind a QR code (public.check_in). When the event
 * has not started, the preview is returned too, so the screen can show its date.
 */
export async function checkInAction(code: string): Promise<CheckinActionResult> {
  if (!(await getCurrentProfile())) return { success: false, error: "not_authenticated" };
  const trimmed = code.trim();
  if (!trimmed) return { success: false, error: "checkin_not_found" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("check_in", { code: trimmed });
  if (error || !data) {
    const errorCode = toErrorCode(error);
    if (errorCode === "checkin_too_early" || errorCode === "checkin_closed") {
      const preview = await supabase.rpc("checkin_preview", { code: trimmed });
      return { success: false, error: errorCode, data: preview.data ?? undefined };
    }
    return { success: false, error: errorCode };
  }
  revalidateStaffScreens(data.project_id);
  return { success: true, data };
}

/**
 * Confirms or rejects the hours of attended applications of one project
 * (public.set_hours). `hours` is parallel to `applicationIds`; null keeps the
 * pending value.
 */
export async function setHoursAction(applicationIds: string[], decision: "confirm" | "reject", hours?: (number | null)[]): Promise<ActionResult<{ count: number }>> {
  if (!(await getCurrentProfile())) return { success: false, error: "not_authenticated" };
  if (!applicationIds.length || (hours && hours.length !== applicationIds.length)) return { success: false, error: "invalid_input" };
  if (hours?.some((value) => value !== null && !Number.isFinite(value))) return { success: false, error: "invalid_input" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("set_hours", {
    application_ids: applicationIds,
    decision,
    // PostgREST sends JSON; null entries keep the pending value.
    hours_values: (hours ?? undefined) as number[] | undefined,
  });
  if (error) return { success: false, error: toErrorCode(error) };
  revalidateStaffScreens(await projectOf(applicationIds));
  revalidatePath("/profile");
  return { success: true, data: { count: data ?? applicationIds.length } };
}

/**
 * An organization coordinator corrects confirmed hours with a reason
 * (public.correct_hours); 0 cancels them. The database checks the role (a
 * project coordinator gets not_head), the reason and the range.
 */
export async function correctHoursAction(applicationId: string, hours: number, reason: string): Promise<ActionResult<{ total: number }>> {
  if (!(await getCurrentProfile())) return { success: false, error: "not_authenticated" };
  if (!applicationId || !Number.isFinite(hours) || hours < 0) return { success: false, error: "invalid_input" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("correct_hours", { application_id: applicationId, new_hours: hours, reason });
  if (error) return { success: false, error: toErrorCode(error) };
  const projectId = await projectOf([applicationId]);
  revalidateStaffScreens(projectId);
  revalidatePath("/profile");
  revalidatePath("/certificates");
  return { success: true, data: { total: Number(data ?? 0) } };
}
