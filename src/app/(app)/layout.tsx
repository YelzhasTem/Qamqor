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
  // Shell choice: an organization coordinator gets the staff shell, the
  // platform admin the admin shell, and everyone else the volunteer shell with
  // its five tabs. A project coordinator is a volunteer, so they stay in the
  // volunteer shell on the staff pages of their projects too. The only
  // accounts left are coordinator accounts whose organization is missing or
  // hidden: they get one calm page that says so.
  const membership = await getStaffMembership();
  if (membership) return <StaffShell membership={membership} profile={profile}>{children}</StaffShell>;
  if (profile.role === "admin") return <AdminShell person={{ name: profile.full_name, avatarUrl: profile.avatar_url }}>{children}</AdminShell>;
  if (profile.role === "volunteer") return <VolunteerShell>{children}</VolunteerShell>;
  if (await hasHiddenStaffOrganization()) return <HiddenOrganization />;
  return <NoOrganization />;
}
