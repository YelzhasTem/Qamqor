import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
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

/**
 * For organization coordinator pages and actions: the profile and the
 * membership. An admin is sent to the admin screens; anyone else without a
 * membership to /dashboard (where a coordinator account without an
 * organization gets a calm explanation).
 */
export async function requireStaff() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/auth/login");
  const membership = await getStaffMembership();
  if (!membership) redirect(profile.role === "admin" ? "/admin/organizations" : "/dashboard");
  return { profile, membership };
}
