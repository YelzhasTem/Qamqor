"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole, requireStaff } from "@/lib/auth";
import { toErrorCode } from "@/lib/errors";
import { SLUG_PATTERN } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";
import { projectCities } from "@/lib/validations";
import type { ActionResult } from "@/lib/actions/profile";

// Every action returns a stable error code (src/lib/errors.ts), never a raw
// message. The database decides who may do what: the organization policies
// for admins, set_org_staff and remove_org_staff for teams.

const organizationSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(80).regex(SLUG_PATTERN),
  summary: z.string().trim().max(160),
  category: z.string().trim().max(80).nullable(),
  city: z.enum(projectCities),
});

const uuid = z.uuid();

function organizationRow(values: z.infer<typeof organizationSchema>) {
  return { name: values.name, slug: values.slug, summary: values.summary, category: values.category || null, city: values.city };
}

function revalidateAdmin(id?: string) {
  revalidatePath("/admin/organizations");
  if (id) revalidatePath(`/admin/organizations/${id}`);
  revalidatePath("/admin/users");
}

export async function createOrganizationAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  await requireRole("admin");
  const parsed = organizationSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: "invalid_input" };
  const supabase = await createClient();
  const { data, error } = await supabase.from("organizations").insert(organizationRow(parsed.data)).select("id").single();
  if (error) return { success: false, error: toErrorCode(error) };
  revalidateAdmin(data.id);
  return { success: true, data: { id: data.id } };
}

export async function updateOrganizationAction(id: string, input: unknown): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = organizationSchema.safeParse(input);
  if (!uuid.safeParse(id).success || !parsed.success) return { success: false, error: "invalid_input" };
  const supabase = await createClient();
  const { data, error } = await supabase.from("organizations").update(organizationRow(parsed.data)).eq("id", id).select("id");
  if (error) return { success: false, error: toErrorCode(error) };
  if (!data?.length) return { success: false, error: "organization_not_found" };
  revalidateAdmin(id);
  return { success: true };
}

/** Active or hidden. An organization is hidden, never deleted. */
export async function setOrganizationStatusAction(id: string, status: "active" | "hidden"): Promise<ActionResult> {
  await requireRole("admin");
  if (!uuid.safeParse(id).success || (status !== "active" && status !== "hidden")) return { success: false, error: "invalid_input" };
  const supabase = await createClient();
  const { data, error } = await supabase.from("organizations").update({ status }).eq("id", id).select("id");
  if (error) return { success: false, error: toErrorCode(error) };
  if (!data?.length) return { success: false, error: "organization_not_found" };
  revalidateAdmin(id);
  revalidatePath("/dashboard");
  return { success: true };
}

const staffSchema = z.object({ email: z.string().trim().min(3).max(320), role: z.enum(["head", "coordinator"]) });

/** Admin: appoint a head or a coordinator of any organization by e-mail. */
export async function appointStaffAction(organizationId: string, input: unknown): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = staffSchema.safeParse(input);
  if (!uuid.safeParse(organizationId).success || !parsed.success) return { success: false, error: "invalid_input" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_org_staff", { target_org: organizationId, user_email: parsed.data.email, new_role: parsed.data.role });
  if (error) return { success: false, error: toErrorCode(error) };
  revalidateAdmin(organizationId);
  return { success: true };
}

/** Admin: remove anyone of the team; they become a volunteer member again. */
export async function removeStaffAction(organizationId: string, userId: string): Promise<ActionResult> {
  await requireRole("admin");
  if (!uuid.safeParse(organizationId).success || !uuid.safeParse(userId).success) return { success: false, error: "invalid_input" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_org_staff", { target_org: organizationId, target_user: userId });
  if (error) return { success: false, error: toErrorCode(error) };
  revalidateAdmin(organizationId);
  return { success: true };
}

/** Head: add a coordinator of their own organization by e-mail. */
export async function headAddCoordinatorAction(email: string): Promise<ActionResult> {
  const { membership } = await requireStaff();
  const parsed = staffSchema.safeParse({ email, role: "coordinator" });
  if (!parsed.success) return { success: false, error: "invalid_input" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_org_staff", { target_org: membership.organization.id, user_email: parsed.data.email, new_role: "coordinator" });
  if (error) return { success: false, error: toErrorCode(error) };
  revalidatePath("/coordinator/organization");
  return { success: true };
}

/** Head: remove a coordinator of their own organization. */
export async function headRemoveCoordinatorAction(userId: string): Promise<ActionResult> {
  const { membership } = await requireStaff();
  if (!uuid.safeParse(userId).success) return { success: false, error: "invalid_input" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_org_staff", { target_org: membership.organization.id, target_user: userId });
  if (error) return { success: false, error: toErrorCode(error) };
  revalidatePath("/coordinator/organization");
  return { success: true };
}

/** Admin: delete a volunteer account (staff are removed from their team first). */
export async function deleteVolunteerUserAction(userId: string): Promise<ActionResult> {
  await requireRole("admin");
  if (!uuid.safeParse(userId).success) return { success: false, error: "invalid_input" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_delete_volunteer_user", { target_user_id: userId });
  if (error) return { success: false, error: toErrorCode(error) };
  revalidatePath("/admin/users");
  return { success: true };
}
