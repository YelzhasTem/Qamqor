import Link from "next/link";
import { ChevronRight, ClipboardCheck, LogOut, ShieldCheck } from "lucide-react";
import { AvatarUpload } from "@/components/forms/avatar-upload";
import { ProfileForm } from "@/components/forms/profile-form";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { Button } from "@/components/ui/button";
import { ProfileOrganizations, type ProfileOrganization } from "@/components/volunteer/profile-organizations";
import { signOutAction } from "@/lib/actions/auth";
import { getServerDictionary } from "@/lib/i18n/server";
import { plural } from "@/lib/i18n/format";
import { coordinatesProjects, getManagedStats } from "@/lib/auth";
import { getMyApplications, isUpcoming } from "@/lib/queries/volunteer";
import { createClient } from "@/lib/supabase/server";
import { OrganizationAvatar } from "@/components/organizations/organization-avatar";
import { DeleteAccount } from "@/components/personal/delete-account";
import { PublicProfileToggle } from "@/components/personal/public-profile-toggle";
import type { StaffMembership } from "@/lib/auth";
import type { Profile } from "@/types/app";

/**
 * Profile screen for volunteers, reused for staff of an organization: for
 * staff the block «Мои организации» becomes one read-only row with the
 * organization and the role, and there is no public profile switch. The
 * platform admin gets the same screen without organizations.
 */
export async function VolunteerProfile({ profile, staff = null }: { profile: Profile; staff?: StaffMembership | null }) {
  const { t, locale } = await getServerDictionary();
  const copy = t.volunteer.profile;
  const supabase = await createClient();
  // Projects this person coordinates as a volunteer (public.managed_project_stats).
  const coordinatedCount = (await coordinatesProjects()) ? (await getManagedStats()).filter((row) => row.access === "project").length : 0;
  const [{ data: memberships }, applications] = await Promise.all([
    supabase.from("organization_members").select("role, organization_id, organizations(name, logo_url)").eq("user_id", profile.id),
    getMyApplications(profile.id),
  ]);
  const isAdmin = profile.role === "admin";
  const now = Date.now();
  const upcoming = applications.filter((application) => (application.status === "pending" || application.status === "approved") && isUpcoming(application, now));

  const organizations: ProfileOrganization[] = (memberships ?? [])
    .filter((membership) => membership.organizations)
    .map((membership) => ({
      id: membership.organization_id,
      name: membership.organizations!.name,
      logoUrl: membership.organizations!.logo_url,
      role: membership.role,
      upcomingApplications: upcoming.filter((application) => application.project.organizationId === membership.organization_id).length,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div>
      <h1 className="text-[28px] leading-tight font-extrabold tracking-tight">{copy.title}</h1>

      <section className="mt-5 rounded-card border border-hairline bg-surface p-4">
        <AvatarUpload name={profile.full_name} avatarUrl={profile.avatar_url} />
        <h2 className="mt-6 mb-4 text-lg font-extrabold">{copy.details}</h2>
        <ProfileForm profile={profile} />
      </section>

      {staff ? (
        <section className="mt-7">
          <h2 className="mb-3 text-lg font-extrabold">{t.coordinator.profile.organization}</h2>
          <div className="flex min-h-16 items-center gap-3 rounded-card border border-hairline bg-surface p-4">
            <OrganizationAvatar name={staff.organization.name} logoUrl={staff.organization.logoUrl} />
            <div className="min-w-0">
              <p className="truncate font-bold">{staff.organization.name}</p>
              <p className="text-sm text-ink-secondary">{t.coordinator.organization.roles[staff.role]}</p>
            </div>
          </div>
        </section>
      ) : isAdmin ? null : (
        <section className="mt-7">
          <h2 className="mb-3 text-lg font-extrabold">{copy.organizations}</h2>
          <ProfileOrganizations organizations={organizations} />
        </section>
      )}

      {coordinatedCount > 0 ? (
        <section className="mt-7" aria-label={t.roles.ways.profileRow}>
          <Link href="/coordinating" className="flex min-h-16 items-center gap-3 rounded-card border border-hairline bg-surface p-4 transition-colors hover:bg-page">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-inset text-ink"><ClipboardCheck aria-hidden="true" className="size-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{t.roles.ways.profileRow}</span>
              <span className="block text-sm text-ink-secondary">{plural(locale, coordinatedCount, t.roles.ways.profileCount, { count: coordinatedCount })}</span>
            </span>
            <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
          </Link>
        </section>
      ) : null}

      {staff || isAdmin ? null : (
        <section className="mt-7">
          <h2 className="sr-only">{t.personal.publicProfile.label}</h2>
          <PublicProfileToggle userId={profile.id} initial={profile.public_profile} />
        </section>
      )}

      <section className="mt-7">
        <h2 className="mb-3 text-lg font-extrabold">{copy.language}</h2>
        <LanguageSwitcher />
      </section>

      <div className="mt-8 grid gap-3">
        <Button asChild variant="secondary" size="lg">
          <Link href="/privacy"><ShieldCheck />{t.personal.privacyLink}</Link>
        </Button>
        <form action={signOutAction}>
          <Button type="submit" variant="secondary" size="lg" className="w-full"><LogOut />{copy.signOut}</Button>
        </form>
      </div>

      <div className="mt-10 border-t border-hairline pt-6">
        {staff || profile.role !== "volunteer"
          ? <p className="text-sm leading-5 text-ink-secondary">{t.personal.deleteAccount.staffNote}</p>
          : <DeleteAccount />}
      </div>
    </div>
  );
}
