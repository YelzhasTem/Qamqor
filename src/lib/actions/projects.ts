"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { almatyInputToIso } from "@/lib/datetime";
import { toErrorCode, type AppErrorCode } from "@/lib/errors";
import { projectSchema } from "@/lib/validations";
import type { ActionResult } from "@/lib/actions/profile";

// Every rule about who may change a project lives in the database (RLS on
// projects, public.manages_project, the owner guard trigger). These actions
// never filter by coordinator_id: all staff of an organization manage all of
// its projects. Errors come back as stable codes (src/lib/errors.ts).

class CoverError extends Error {
  constructor(readonly code: AppErrorCode) {
    super(code);
  }
}

async function uploadCover(file: File, userId: string) {
  if (file.size > 5 * 1024 * 1024) throw new CoverError("file_too_large");
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new CoverError("file_type");
  const supabase = await createClient();
  const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${userId}/cover-${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from("project-covers").upload(path, file, { cacheControl: "3600" });
  if (error) throw new CoverError("unknown");
  return supabase.storage.from("project-covers").getPublicUrl(path).data.publicUrl;
}

function projectFormValues(formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  // organization_id and coordinator_id are never taken from the client.
  delete raw.organization_id;
  delete raw.coordinator_id;
  let benefits: unknown = [];
  try {
    benefits = JSON.parse(String(formData.get("benefits") ?? "[]"));
  } catch {
    benefits = [];
  }
  return { ...raw, benefits };
}

async function projectCoverFromForm(formData: FormData, userId: string, existingCover: string | null = null) {
  const cover = formData.get("cover");
  if (cover instanceof File && cover.size > 0) return uploadCover(cover, userId);
  return existingCover;
}

function revalidateProjectScreens(projectId?: string) {
  revalidatePath("/");
  revalidatePath("/projects");
  revalidatePath("/dashboard");
  revalidatePath("/cabinet");
  revalidatePath("/coordinator", "layout");
  if (projectId) revalidatePath(`/projects/${projectId}`);
}

export async function createProjectAction(formData: FormData): Promise<ActionResult<{ id: string }>> {
  const { profile, membership } = await requireStaff();
  const parsed = projectSchema.safeParse(projectFormValues(formData));
  if (!parsed.success) return { success: false, error: "invalid_input" };

  let coverUrl: string | null = null;
  try {
    coverUrl = await projectCoverFromForm(formData, profile.id);
  } catch (error) {
    return { success: false, error: error instanceof CoverError ? error.code : "unknown" };
  }

  const supabase = await createClient();
  const { whatsapp_group_url: whatsappGroupUrl, status: requestedStatus, ...projectValues } = parsed.data;
  // The form sends Almaty wall-clock time; store the real instant.
  const startDate = almatyInputToIso(projectValues.start_date);
  const endDate = almatyInputToIso(projectValues.end_date);
  if (!startDate || !endDate) return { success: false, error: "invalid_input" };
  const { data, error } = await supabase.from("projects").insert({
    ...projectValues,
    address: projectValues.address || null,
    requirements: projectValues.requirements || null,
    cover_url: coverUrl,
    // A new project always belongs to the organization of the staff member
    // who creates it; the database checks the membership again (RLS).
    organization_id: membership.organization.id,
    coordinator_id: profile.id,
    start_date: startDate,
    end_date: endDate,
    status: "draft",
  }).select("id").single();

  if (error || !data) return { success: false, error: toErrorCode(error) };

  const { error: groupError } = await supabase.from("project_whatsapp_groups").insert({
    project_id: data.id,
    whatsapp_group_url: whatsappGroupUrl,
  });
  if (groupError) {
    await supabase.from("projects").delete().eq("id", data.id);
    return { success: false, error: toErrorCode(groupError) };
  }

  if (requestedStatus === "published") {
    const { error: publishError } = await supabase.from("projects").update({ status: "published" }).eq("id", data.id);
    if (publishError) {
      await supabase.from("projects").delete().eq("id", data.id);
      return { success: false, error: toErrorCode(publishError) };
    }
  }
  revalidateProjectScreens(data.id);
  return { success: true, data: { id: data.id } };
}

export async function saveProjectAction(projectId: string, formData: FormData): Promise<ActionResult<{ id: string }>> {
  const { profile } = await requireStaff();
  const supabase = await createClient();
  const { data: existingProject } = await supabase.from("projects").select("id, cover_url").eq("id", projectId).maybeSingle();
  if (!existingProject) return { success: false, error: "project_not_found" };

  const parsed = projectSchema.safeParse(projectFormValues(formData));
  if (!parsed.success) return { success: false, error: "invalid_input" };

  let coverUrl = existingProject.cover_url;
  try {
    coverUrl = await projectCoverFromForm(formData, profile.id, coverUrl);
  } catch (error) {
    return { success: false, error: error instanceof CoverError ? error.code : "unknown" };
  }

  const { whatsapp_group_url: whatsappGroupUrl, status: requestedStatus, ...projectValues } = parsed.data;
  // The form sends Almaty wall-clock time; store the real instant.
  const startDate = almatyInputToIso(projectValues.start_date);
  const endDate = almatyInputToIso(projectValues.end_date);
  if (!startDate || !endDate) return { success: false, error: "invalid_input" };
  const { error: groupError } = await supabase.from("project_whatsapp_groups").upsert({
    project_id: projectId,
    whatsapp_group_url: whatsappGroupUrl,
  }, { onConflict: "project_id" });
  if (groupError) return { success: false, error: toErrorCode(groupError) };

  // Editing never touches organization_id or coordinator_id. The publication
  // choice of the form only publishes a draft; other status changes are the
  // status actions on the project page.
  const payload = {
    ...projectValues,
    address: projectValues.address || null,
    requirements: projectValues.requirements || null,
    cover_url: coverUrl,
    start_date: startDate,
    end_date: endDate,
  };
  const { data, error } = await supabase.from("projects").update(payload).eq("id", projectId).select("id, status").maybeSingle();
  if (error) return { success: false, error: toErrorCode(error) };
  if (!data) return { success: false, error: "project_not_found" };
  if (requestedStatus === "published" && data.status === "draft") {
    const { error: publishError } = await supabase.from("projects").update({ status: "published" }).eq("id", projectId);
    if (publishError) return { success: false, error: toErrorCode(publishError) };
  }
  revalidateProjectScreens(projectId);
  return { success: true, data: { id: data.id } };
}

export async function deleteProjectAction(projectId: string): Promise<ActionResult> {
  await requireStaff();
  const supabase = await createClient();
  const { data: hasApplications, error: checkError } = await supabase.rpc("project_has_applications", { target_project: projectId });
  if (checkError) return { success: false, error: toErrorCode(checkError) };
  if (hasApplications) return { success: false, error: "project_has_applications" };
  const { data, error } = await supabase.from("projects").delete().eq("id", projectId).select("id");
  if (error) return { success: false, error: toErrorCode(error) };
  if (!data?.length) return { success: false, error: "project_not_found" };
  revalidateProjectScreens(projectId);
  return { success: true };
}

/** Publishing, completing and cancelling. Applications are never touched here. */
export async function setProjectStatusAction(projectId: string, status: "published" | "completed" | "cancelled"): Promise<ActionResult> {
  await requireStaff();
  if (!["published", "completed", "cancelled"].includes(status)) return { success: false, error: "invalid_input" };
  const supabase = await createClient();
  const { data, error } = await supabase.from("projects").update({ status }).eq("id", projectId).select("id");
  if (error) return { success: false, error: toErrorCode(error) };
  if (!data?.length) return { success: false, error: "project_not_found" };
  revalidateProjectScreens(projectId);
  return { success: true };
}
