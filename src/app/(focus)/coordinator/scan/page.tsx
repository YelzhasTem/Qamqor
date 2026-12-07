import type { Metadata } from "next";
import { Scanner } from "@/components/coordinator/scanner";
import { requireStaff } from "@/lib/auth";
import { almatyDayKey } from "@/lib/datetime";
import { getServerDictionary } from "@/lib/i18n/server";
import { getOrganizationProjects, touchesAlmatyDay } from "@/lib/queries/staff";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.coordinator.scanner.title };
}

/** Full-screen QR scanner for staff; no tab bar. */
export default async function ScanPage() {
  const { membership } = await requireStaff();
  const today = almatyDayKey(new Date());
  const events = (await getOrganizationProjects(membership.organization.id))
    .filter((project) => project.status === "published" && touchesAlmatyDay(project, today));
  const summary = events.length
    ? {
        projectIds: events.map((project) => project.id),
        done: events.reduce((sum, project) => sum + project.counts.attended + project.counts.completed, 0),
        total: events.reduce((sum, project) => sum + project.taken, 0),
      }
    : null;
  return <Scanner today={summary} participantsHref={events[0] ? `/coordinator/projects/${events[0].id}` : "/coordinator/projects"} />;
}
