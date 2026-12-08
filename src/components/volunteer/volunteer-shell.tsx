import { VolunteerMain, VolunteerRail, VolunteerTabBar } from "@/components/volunteer/volunteer-nav";

/**
 * Phone-first shell for volunteers: page background, 16px side padding and a
 * bottom tab bar on phones; a left rail and a centred 640px column from 768px.
 * A project coordinator stays in this shell on the staff pages of their projects.
 */
export function VolunteerShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-page md:pl-60">
      <VolunteerRail />
      <VolunteerMain>{children}</VolunteerMain>
      <VolunteerTabBar />
    </div>
  );
}
