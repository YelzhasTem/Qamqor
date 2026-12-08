import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TodayView } from "@/components/coordinator/today-view";
import { coordinatesProjects, getCurrentProfile, getStaffMembership, requireStaff } from "@/lib/auth";
import { almatyDayKey } from "@/lib/datetime";
import { getServerDictionary } from "@/lib/i18n/server";
import { getNewApplications, getOrganizationProjects, openProjects, touchesAlmatyDay } from "@/lib/queries/staff";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.coordinator.shell.today };
}

/**
 * «Сегодня» for organization coordinators. A project coordinator goes to
 * «Координирую»; other volunteers keep their hours on /hours (the old link).
 */
export default async function CabinetPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/auth/login");
  if (profile.role === "admin") redirect("/admin/organizations");
  if (profile.role === "volunteer" && !(await getStaffMembership())) redirect((await coordinatesProjects()) ? "/coordinating" : "/hours");
  const { membership } = await requireStaff();
  const organizationId = membership.organization.id;

  const now = new Date();
  const today = almatyDayKey(now);
  const [projects, applications] = await Promise.all([getOrganizationProjects(organizationId), getNewApplications(organizationId, 5)]);
  const open = openProjects(projects, now.getTime());
  const published = projects.filter((project) => project.status === "published");
  const events = published.filter((project) => touchesAlmatyDay(project, today));
  const nextEvent = events.length ? null : published.find((project) => new Date(project.start_date).getTime() > now.getTime()) ?? null;
  // Only events that are over: hours of a running event are confirmed after it ends.
  const hoursProjects = projects
    .filter((project) => project.counts.pendingHours > 0 && new Date(project.end_date).getTime() <= now.getTime())
    .sort((a, b) => b.start_date.localeCompare(a.start_date));

  return (
    <TodayView
      organization={{ name: membership.organization.name, logoUrl: membership.organization.logoUrl }}
      role={membership.role}
      now={now.toISOString()}
      hasProjects={projects.length > 0}
      events={events.map((project) => ({
        id: project.id,
        title: project.title,
        startDate: project.start_date,
        endDate: project.end_date,
        address: project.address,
        attended: project.counts.attended + project.counts.completed,
        expected: project.counts.approved + project.counts.attended + project.counts.completed,
      }))}
      nextEvent={nextEvent ? { id: nextEvent.id, title: nextEvent.title, startDate: nextEvent.start_date } : null}
      pendingCount={open.reduce((sum, project) => sum + project.counts.pending, 0)}
      applications={applications.map((application) => ({
        id: application.id,
        name: application.volunteer.name,
        avatarUrl: application.volunteer.avatarUrl,
        experienceHours: application.experienceHours,
        projectStart: application.projectStart,
      }))}
      hoursProjects={hoursProjects.map((project) => ({
        id: project.id,
        title: project.title,
        startDate: project.start_date,
        participants: project.counts.attended + project.counts.completed,
      }))}
    />
  );
}
