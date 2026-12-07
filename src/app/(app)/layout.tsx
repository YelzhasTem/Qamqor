import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { HiddenOrganization } from "@/components/coordinator/hidden-organization";
import { NoOrganization } from "@/components/coordinator/no-organization";
import { StaffShell } from "@/components/coordinator/staff-shell";
import { VolunteerShell } from "@/components/volunteer/volunteer-shell";
import { getCurrentProfile, getStaffMembership, hasHiddenStaffOrganization } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/auth/login");
  // Users who have not finished onboarding pick organizations first. (The
  // consent gate in src/middleware.ts runs before this.)
  if (!profile.onboarded_at) redirect("/organizations");
  // Shell order: staff of an organization, then volunteers, then the platform
  // admin. A coordinator profile without a staff membership gets one calm
  // page instead of any staff screen; staff of a hidden organization get
  // another one that says so.
  const membership = await getStaffMembership();
  if (membership) return <StaffShell membership={membership} profile={profile}>{children}</StaffShell>;
  if (profile.role === "volunteer") return <VolunteerShell>{children}</VolunteerShell>;
  if (profile.role === "admin") return <AdminShell person={{ name: profile.full_name, avatarUrl: profile.avatar_url }}>{children}</AdminShell>;
  if (await hasHiddenStaffOrganization()) return <HiddenOrganization />;
  return <NoOrganization />;
}
