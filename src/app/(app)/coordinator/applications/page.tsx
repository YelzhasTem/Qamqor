import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ApplicationsView, NoOpenProjects, type ApplicationsProject } from "@/components/coordinator/applications-view";
import { filterStatuses, type ApplicationsFilter } from "@/lib/staff-filters";
import { requireAnyProjectAccess } from "@/lib/auth";
import { getServerDictionary } from "@/lib/i18n/server";
import { getManagedProjects, getProjectApplications, openProjects, type StaffProject } from "@/lib/queries/staff";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.coordinator.applications.title };
}

function toPickerItem(project: StaffProject): ApplicationsProject {
  return { id: project.id, title: project.title, startDate: project.start_date, pending: project.counts.pending, free: project.free, capacity: project.required_volunteers };
}

export default async function StaffApplicationsPage({ searchParams }: { searchParams: Promise<{ project?: string; filter?: string }> }) {
  const { profile, access } = await requireAnyProjectAccess();
  const { project: requested, filter: requestedFilter } = await searchParams;
  // Only projects the caller manages: every project of the organization for
  // an organization coordinator, the assigned ones for a project coordinator.
  const projects = await getManagedProjects();
  const open = openProjects(projects);

  // A project somebody else manages gets the same answer as an unknown one.
  if (requested && !projects.some((project) => project.id === requested)) notFound();
  // Any managed project can be opened by link (for example from a past
  // project's page); the picker lists the open ones.
  const selected = projects.find((project) => project.id === requested)
    ?? open.find((project) => project.counts.pending > 0)
    ?? open[0];
  if (!selected) return <NoOpenProjects access={access} />;

  const filter: ApplicationsFilter = requestedFilter === "approved" || requestedFilter === "rejected" ? requestedFilter : "pending";
  const applications = await getProjectApplications(selected.id);
  const counts = {
    pending: applications.filter((row) => filterStatuses.pending.includes(row.status)).length,
    approved: applications.filter((row) => filterStatuses.approved.includes(row.status)).length,
    rejected: applications.filter((row) => filterStatuses.rejected.includes(row.status)).length,
  };
  const rows = applications
    .filter((row) => filterStatuses[filter].includes(row.status))
    .sort((a, b) => (filter === "pending" ? a.appliedAt.localeCompare(b.appliedAt) : a.volunteer.name.localeCompare(b.volunteer.name)))
    .map((row) => ({
      id: row.id,
      name: row.volunteer.name,
      avatarUrl: row.volunteer.avatarUrl,
      experienceHours: row.experienceHours,
      appliedAt: row.appliedAt,
      status: row.status,
      own: row.volunteer.id === profile.id,
    }));
  const pickerProjects = open.some((project) => project.id === selected.id) ? open : [selected, ...open];

  return (
    <ApplicationsView
      key={`${selected.id}-${filter}`}
      project={toPickerItem(selected)}
      projects={pickerProjects.map(toPickerItem)}
      filter={filter}
      counts={counts}
      rows={rows}
      access={access}
    />
  );
}
