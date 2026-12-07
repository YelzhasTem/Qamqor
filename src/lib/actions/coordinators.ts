"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentProfile, getStaffMembership } from "@/lib/auth";
import { toErrorCode } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/actions/profile";

// Project coordinators: an organization coordinator assigns volunteers of the
// organization to one of its projects. The database decides everything
// (public.assign_project_coordinator, public.unassign_project_coordinator and
// public.organization_volunteers); these actions only pass the call on and
// return stable error codes (src/lib/errors.ts).

const uuid = z.uuid();

function revalidateCoordinatorScreens(projectId: string) {
  revalidatePath("/coordinator", "layout");
  revalidatePath(`/coordinator/projects/${projectId}`);
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/coordinating");
  revalidatePath("/dashboard");
  revalidatePath("/profile");
}

export async function assignProjectCoordinatorAction(projectId: string, userId: string): Promise<ActionResult> {
  if (!(await getCurrentProfile())) return { success: false, error: "not_authenticated" };
  if (!uuid.safeParse(projectId).success || !uuid.safeParse(userId).success) return { success: false, error: "invalid_input" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("assign_project_coordinator", { target_project: projectId, target_user: userId });
  if (error) return { success: false, error: toErrorCode(error) };
  revalidateCoordinatorScreens(projectId);
  return { success: true };
}

export async function unassignProjectCoordinatorAction(projectId: string, userId: string): Promise<ActionResult> {
  if (!(await getCurrentProfile())) return { success: false, error: "not_authenticated" };
  if (!uuid.safeParse(projectId).success || !uuid.safeParse(userId).success) return { success: false, error: "invalid_input" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("unassign_project_coordinator", { target_project: projectId, target_user: userId });
  if (error) return { success: false, error: toErrorCode(error) };
  revalidateCoordinatorScreens(projectId);
  return { success: true };
}

export type AssignableVolunteer = { id: string; name: string; avatarUrl: string | null };

const SEARCH_LIMIT = 30;

/**
 * Volunteers of the caller's organization by name, for the sheet «Назначить
 * координатора» (public.organization_volunteers: names and avatars only).
 */
export async function searchAssignableVolunteersAction(query: string): Promise<ActionResult<{ rows: AssignableVolunteer[]; total: number; limit: number }>> {
  const membership = await getStaffMembership();
  // Only organization coordinators have a list of the organization's volunteers.
  if (!membership) return { success: false, error: "not_allowed" };
  const search = String(query ?? "").trim().slice(0, 80);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("organization_volunteers", {
    target_org: membership.organization.id,
    search: search || undefined,
    page_size: SEARCH_LIMIT,
    page_offset: 0,
  });
  if (error) return { success: false, error: toErrorCode(error) };
  const rows = data ?? [];
  return {
    success: true,
    data: {
      rows: rows.map((row) => ({ id: row.id, name: row.full_name, avatarUrl: row.avatar_url })),
      total: rows.length ? Number(rows[0].total_count) : 0,
      limit: SEARCH_LIMIT,
    },
  };
}
