import "server-only";

import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/types/roles";

export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user;
});

export const getCurrentProfile = cache(async () => {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return data;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  return user;
}

export async function requireRole(role: UserRole) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/auth/login");
  // Only the admin screens use this; staff pages use requireStaff (the membership).
  if (profile.role !== role) redirect("/dashboard");
  return profile;
}

/** The database calls the organization coordinator `head`; it is the only staff role. */
export type StaffRole = "head";

export type StaffMembership = {
  role: StaffRole;
  organization: { id: string; name: string; summary: string; logoUrl: string | null };
};

/**
 * The caller's organization coordinator membership (role head) with its
 * organization, or null. A person is organization coordinator in at most one
 * organization; a hidden organization gives no rights (public.is_org_staff),
 * so it is ignored. Project coordinators are volunteers and have none.
 */
export const getStaffMembership = cache(async (): Promise<StaffMembership | null> => {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("organization_members")
    .select("role, organizations(id, name, summary, logo_url, status)")
    .eq("user_id", user.id)
    .eq("role", "head")
    .maybeSingle();
  const organization = data?.organizations;
  if (!data || !organization || organization.status !== "active") return null;
  return {
    role: "head",
    organization: { id: organization.id, name: organization.name, summary: organization.summary, logoUrl: organization.logo_url },
  };
});

/**
 * True when the caller is an organization coordinator of an organization that the
 * platform admin has hidden: the membership row is readable (own row) but the
 * organization is not (organizations_read_active), so it comes back empty.
 */
export const hasHiddenStaffOrganization = cache(async (): Promise<boolean> => {
  const user = await getCurrentUser();
  if (!user) return false;
  const supabase = await createClient();
  const { data } = await supabase
    .from("organization_members")
    .select("role, organizations(status)")
    .eq("user_id", user.id)
    .eq("role", "head")
    .maybeSingle();
  return Boolean(data && (!data.organizations || data.organizations.status !== "active"));
});

/** How a person manages a project: as organization coordinator or as its project coordinator. */
export type ProjectAccess = "organization" | "project";

type ManagedStats = {
  projectId: string;
  access: ProjectAccess;
  pending: number;
  approved: number;
  attended: number;
  completed: number;
  rejected: number;
  pendingHours: number;
};

/**
 * Every project the caller manages, with the capacity and the application
 * counts (public.managed_project_stats). An organization coordinator gets all
 * projects of the organization, a project coordinator the assigned ones in
 * whatever organization, everyone else nothing.
 */
export const getManagedStats = cache(async (): Promise<ManagedStats[]> => {
  const user = await getCurrentUser();
  if (!user) return [];
  const supabase = await createClient();
  const { data } = await supabase.rpc("managed_project_stats");
  return (data ?? []).map((row) => ({
    projectId: row.project_id,
    access: row.access === "organization" ? "organization" : "project",
    pending: Number(row.pending),
    approved: Number(row.approved),
    attended: Number(row.attended),
    completed: Number(row.completed),
    rejected: Number(row.rejected),
    pendingHours: Number(row.pending_hours),
  }));
});

/** Whether the caller is a project coordinator of at least one project. */
export async function coordinatesProjects() {
  return (await getManagedStats()).some((row) => row.access === "project");
}

/**
 * Answers, for one project, whether the caller manages it and in which
 * capacity (public.project_access): "organization" for an organization
 * coordinator of its organization, "project" for a volunteer assigned to it,
 * null for everyone else. The database enforces the same answer on every
 * read and write; pages and actions use this to choose what to show.
 */
export const getProjectAccess = cache(async (projectId: string): Promise<ProjectAccess | null> => {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(projectId)) return null;
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("project_access", { target_project: projectId });
  return data === "organization" || data === "project" ? data : null;
});

/**
 * Where someone who may not open an organization coordinator page goes: an
 * admin to the admin screens, a project coordinator to /coordinating, a
 * volunteer who coordinates nothing gets «not found», and a coordinator
 * account without an organization the calm page behind /dashboard.
 */
async function turnAway(profile: { role: UserRole }): Promise<never> {
  if (profile.role === "admin") redirect("/admin/organizations");
  if (profile.role === "volunteer") {
    if (await coordinatesProjects()) redirect("/coordinating");
    notFound();
  }
  redirect("/dashboard");
}

/**
 * For pages of organization coordinators only («Сегодня», the projects list,
 * a new project, volunteers, the organization, «Ещё»): the profile and the
 * membership. Everyone else is turned away (see turnAway).
 */
export async function requireStaff() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/auth/login");
  const membership = await getStaffMembership();
  if (!membership) return turnAway(profile);
  return { profile, membership };
}

/**
 * For pages open to whoever manages the project: the profile and the
 * capacity. Anyone who does not manage it gets «not found», the same answer
 * as for a project that does not exist.
 */
export async function requireProjectAccess(projectId: string) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/auth/login");
  const access = await getProjectAccess(projectId);
  if (!access) notFound();
  return { profile, access };
}

/**
 * For pages open to anyone who manages at least one project (applications,
 * the scanner): the profile, the organization coordinator membership when
 * there is one, and whether the caller acts as a project coordinator.
 */
export async function requireAnyProjectAccess() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/auth/login");
  const membership = await getStaffMembership();
  if (membership) return { profile, membership, access: "organization" as const };
  if (profile.role === "volunteer" && (await coordinatesProjects())) return { profile, membership: null, access: "project" as const };
  return turnAway(profile);
}
