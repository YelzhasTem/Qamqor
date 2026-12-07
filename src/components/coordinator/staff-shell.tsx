import { StaffSidebar, StaffTabBar } from "@/components/coordinator/staff-nav";
import type { StaffMembership } from "@/lib/auth";
import { getPendingCount } from "@/lib/queries/staff";
import type { Profile } from "@/types/app";

/**
 * Shell for staff of an organization. Phones and tablets (up to 1023px): the
 * volunteer construction, a bottom tab bar and a centred 640px column. From
 * 1024px, the web cabinet: a 240px sidebar and content up to 1100px wide.
 */
export async function StaffShell({ membership, profile, children }: { membership: StaffMembership; profile: Profile; children: React.ReactNode }) {
  const pendingCount = await getPendingCount(membership.organization.id);
  return (
    <div className="min-h-dvh bg-page lg:pl-60">
      <StaffSidebar
        pendingCount={pendingCount}
        organization={{ name: membership.organization.name, logoUrl: membership.organization.logoUrl }}
        role={membership.role}
        person={{ name: profile.full_name, avatarUrl: profile.avatar_url }}
      />
      <main className="mx-auto w-full max-w-[640px] px-4 pt-[calc(1.25rem+var(--safe-top))] pb-[calc(6.5rem+var(--safe-bottom))] md:px-6 md:pt-8 lg:max-w-[1100px] lg:px-8 lg:pt-10 lg:pb-16">
        {children}
      </main>
      <StaffTabBar pendingCount={pendingCount} />
    </div>
  );
}
