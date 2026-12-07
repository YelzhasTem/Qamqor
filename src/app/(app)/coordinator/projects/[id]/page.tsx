import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectStaffView } from "@/components/coordinator/project-staff-view";
import { requireStaff } from "@/lib/auth";
import { almatyDayKey } from "@/lib/datetime";
import { getServerDictionary } from "@/lib/i18n/server";
import { getPhones, getProjectApplications, getStaffProject } from "@/lib/queries/staff";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.coordinator.shell.projects };
}

/** A project of the staff member's organization: participants, check-in by hand and hours. */
export default async function StaffProjectPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params;
  const { tab } = await searchParams;
  const { profile, membership } = await requireStaff();
  const project = await getStaffProject(id, membership.organization.id);
  if (!project) notFound();

  const applications = await getProjectApplications(project.id, membership.organization.id);
  const phones = await getPhones(membership.organization.id, applications.filter((row) => row.status === "approved" || row.status === "attended" || row.status === "completed").map((row) => row.volunteer.id));
  const participants = applications
    .filter((row) => row.status === "approved" || row.status === "attended" || row.status === "completed")
    .sort((a, b) => a.volunteer.name.localeCompare(b.volunteer.name))
    .map((row) => ({
      id: row.id,
      name: row.volunteer.name,
      avatarUrl: row.volunteer.avatarUrl,
      status: row.status,
      checkedInAt: row.checkedInAt,
      hours: row.hours,
      correction: row.correction,
      own: row.volunteer.id === profile.id,
      phone: phones.get(row.volunteer.id) ?? null,
    }));
  const total = project.counts.pending + project.counts.approved + project.counts.attended + project.counts.completed + project.counts.rejected;
  // Mirrors public.assert_mark_open: published or completed, and the Almaty start day has come.
  const checkinOpen = (project.status === "published" || project.status === "completed") && almatyDayKey(project.start_date) <= almatyDayKey(new Date());

  return (
    <ProjectStaffView
      key={project.id}
      project={{
        id: project.id,
        title: project.title,
        status: project.status,
        startDate: project.start_date,
        endDate: project.end_date,
        address: project.address,
        format: project.format,
        city: project.city,
        capacity: project.required_volunteers,
        volunteerHours: Number(project.volunteer_hours),
        pending: project.counts.pending,
        hasApplications: total > 0,
        checkinOpen,
      }}
      participants={participants}
      isHead={membership.role === "head"}
      initialTab={tab === "hours" ? "hours" : "participants"}
    />
  );
}
