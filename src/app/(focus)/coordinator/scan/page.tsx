import type { Metadata } from "next";
import { Scanner } from "@/components/coordinator/scanner";
import { requireAnyProjectAccess } from "@/lib/auth";
import { almatyDayKey } from "@/lib/datetime";
import { getServerDictionary } from "@/lib/i18n/server";
import { getManagedProjects, touchesAlmatyDay } from "@/lib/queries/staff";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.coordinator.scanner.title };
}

/**
 * Full-screen QR scanner for whoever manages a project; no tab bar. The
 * database accepts only codes of projects the caller manages (public.check_in).
 */
export default async function ScanPage() {
  const { access } = await requireAnyProjectAccess();
  const today = almatyDayKey(new Date());
  const events = (await getManagedProjects())
    .filter((project) => project.status === "published" && touchesAlmatyDay(project, today));
  const home = access === "organization" ? "/cabinet" : "/coordinating";
  const summary = events.length
    ? {
        projectIds: events.map((project) => project.id),
        done: events.reduce((sum, project) => sum + project.counts.attended + project.counts.completed, 0),
        total: events.reduce((sum, project) => sum + project.taken, 0),
      }
    : null;
  return (
    <Scanner
      today={summary}
      participantsHref={events[0] ? `/coordinator/projects/${events[0].id}` : access === "organization" ? "/coordinator/projects" : home}
      homeHref={home}
    />
  );
}
