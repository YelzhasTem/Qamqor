import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CoordinatorDashboard } from "@/components/dashboard/coordinator-dashboard";
import { getCurrentProfile, getStaffMembership } from "@/lib/auth";
import { isCoordinatorRole } from "@/types/roles";

export const metadata: Metadata = { title: "Личный кабинет" };

export default async function CabinetPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/auth/login");
  // Volunteers keep their hours and certificates on /hours.
  if (!isCoordinatorRole(profile.role)) redirect("/hours");
  const membership = await getStaffMembership();
  if (!membership) redirect(profile.role === "admin" ? "/admin/users" : "/dashboard");
  return <CoordinatorDashboard profile={profile} organizationId={membership.organization.id} />;
}
