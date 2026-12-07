import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CoordinatingView } from "@/components/coordinator/coordinating-view";
import { getCurrentProfile } from "@/lib/auth";
import { almatyDayKey } from "@/lib/datetime";
import { getServerDictionary } from "@/lib/i18n/server";
import { getManagedProjects, touchesAlmatyDay, type ManagedProject } from "@/lib/queries/staff";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.roles.coordinating.title };
}

const PAST_LIMIT = 8;

/**
 * «Координирую»: the projects a volunteer was put in charge of, in whatever
 * organization. Built from the parts of «Сегодня», limited to assigned
 * projects (public.managed_project_stats decides which). Someone with no
 * assignment goes to the start screen.
 */
export default async function CoordinatingPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/auth/login");
  const projects = (await getManagedProjects()).filter((project) => project.access === "project");
  if (!projects.length) redirect("/dashboard");

  const now = Date.now();
  const today = almatyDayKey(new Date());
  const ended = (project: ManagedProject) => new Date(project.end_date).getTime() <= now;
  const live = projects.filter((project) => (project.status === "published" || project.status === "draft") && !ended(project));
  const events = live.filter((project) => project.status === "published" && touchesAlmatyDay(project, today));
  // Hours of a running event are confirmed after it ends.
  const hours = projects
    .filter((project) => project.counts.pendingHours > 0 && ended(project) && project.status !== "cancelled")
    .sort((a, b) => b.start_date.localeCompare(a.start_date));
  const past = projects
    .filter((project) => !live.includes(project))
    .sort((a, b) => b.start_date.localeCompare(a.start_date));

  return (
    <CoordinatingView
      events={events.map((project) => ({
        id: project.id,
        title: project.title,
        startDate: project.start_date,
        endDate: project.end_date,
        address: project.address,
        attended: project.counts.attended + project.counts.completed,
        expected: project.taken,
      }))}
      upcoming={live.map((project) => ({
        id: project.id,
        title: project.title,
        organizationName: project.organizationName,
        status: project.status,
        startDate: project.start_date,
        endDate: project.end_date,
        pending: project.counts.pending,
        taken: project.taken,
        capacity: project.required_volunteers,
      }))}
      hours={hours.map((project) => ({
        id: project.id,
        title: project.title,
        startDate: project.start_date,
        participants: project.counts.attended + project.counts.completed,
      }))}
      past={past.slice(0, PAST_LIMIT).map((project) => ({
        id: project.id,
        title: project.title,
        organizationName: project.organizationName,
        status: project.status,
        startDate: project.start_date,
      }))}
    />
  );
}
