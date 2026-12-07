import type { Metadata } from "next";
import { ProjectsListView } from "@/components/coordinator/projects-list-view";
import { requireStaff } from "@/lib/auth";
import { getServerDictionary } from "@/lib/i18n/server";
import { getOrganizationProjects, getProjectCoordinators } from "@/lib/queries/staff";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.coordinator.projects.title };
}

/** Every project of the organization coordinator's organization, in three groups. */
export default async function StaffProjectsPage() {
  const { membership } = await requireStaff();
  const projects = await getOrganizationProjects(membership.organization.id);
  const coordinators = await getProjectCoordinators(projects.map((project) => project.id));
  const now = Date.now();
  const toItem = (project: (typeof projects)[number]) => ({
    id: project.id,
    title: project.title,
    status: project.status,
    startDate: project.start_date,
    endDate: project.end_date,
    pending: project.counts.pending,
    taken: project.taken,
    capacity: project.required_volunteers,
    coordinators: (coordinators.get(project.id) ?? []).map((person) => person.name),
  });
  const upcoming = projects.filter((project) => project.status === "published" && new Date(project.end_date).getTime() > now);
  const drafts = projects.filter((project) => project.status === "draft");
  const past = projects
    .filter((project) => project.status !== "draft" && !upcoming.includes(project))
    .sort((a, b) => b.start_date.localeCompare(a.start_date));

  return (
    <ProjectsListView
      groups={[
        { key: "upcoming", items: upcoming.map(toItem) },
        { key: "drafts", items: drafts.map(toItem) },
        { key: "past", items: past.map(toItem) },
      ]}
    />
  );
}
