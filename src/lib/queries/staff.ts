import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { almatyDayKey } from "@/lib/datetime";
import type { Database } from "@/types/database";

// Reads for the staff screens. Every query runs as the signed-in staff member,
// so RLS and the staff functions decide what comes back; nothing here filters
// by coordinator_id.

type ApplicationStatus = Database["public"]["Enums"]["application_status"];
type HoursStatus = Database["public"]["Enums"]["hour_status"];
type ProjectRow = Database["public"]["Tables"]["projects"]["Row"];

export type ProjectCounts = {
  pending: number;
  approved: number;
  attended: number;
  completed: number;
  rejected: number;
  pendingHours: number;
};

export type StaffProject = Pick<
  ProjectRow,
  "id" | "title" | "status" | "start_date" | "end_date" | "address" | "format" | "required_volunteers" | "volunteer_hours" | "city"
> & {
  counts: ProjectCounts;
  /** approved + attended + completed */
  taken: number;
  free: number;
};

const emptyCounts: ProjectCounts = { pending: 0, approved: 0, attended: 0, completed: 0, rejected: 0, pendingHours: 0 };

/** Every project of the organization with its application counts. */
export const getOrganizationProjects = cache(async (organizationId: string): Promise<StaffProject[]> => {
  const supabase = await createClient();
  const [{ data: projects }, { data: stats }] = await Promise.all([
    supabase
      .from("projects")
      .select("id, title, status, start_date, end_date, address, format, required_volunteers, volunteer_hours, city")
      .eq("organization_id", organizationId)
      .order("start_date", { ascending: true }),
    supabase.rpc("organization_project_stats", { target_org: organizationId }),
  ]);
  const byProject = new Map((stats ?? []).map((row) => [row.project_id, row]));
  return (projects ?? []).map((project) => {
    const row = byProject.get(project.id);
    const counts: ProjectCounts = row
      ? {
          pending: Number(row.pending),
          approved: Number(row.approved),
          attended: Number(row.attended),
          completed: Number(row.completed),
          rejected: Number(row.rejected),
          pendingHours: Number(row.pending_hours),
        }
      : emptyCounts;
    const taken = counts.approved + counts.attended + counts.completed;
    return { ...project, counts, taken, free: Math.max(project.required_volunteers - taken, 0) };
  });
});

/** Published projects that have not ended, nearest first. */
export function openProjects(projects: StaffProject[], now = Date.now()) {
  return projects
    .filter((project) => project.status === "published" && new Date(project.end_date).getTime() > now)
    .sort((a, b) => a.start_date.localeCompare(b.start_date));
}

/** Pending applications to published projects that have not ended: the tab badge. */
export async function getPendingCount(organizationId: string) {
  return openProjects(await getOrganizationProjects(organizationId)).reduce((sum, project) => sum + project.counts.pending, 0);
}

/** Whether the project's time range touches the given Almaty day. */
export function touchesAlmatyDay(project: Pick<ProjectRow, "start_date" | "end_date">, dayKey: string) {
  return almatyDayKey(project.start_date) <= dayKey && almatyDayKey(project.end_date) >= dayKey;
}

/** Confirmed hours of volunteers on the whole platform (public_volunteer_profiles). */
export async function getExperience(volunteerIds: string[]) {
  if (!volunteerIds.length) return new Map<string, number>();
  const supabase = await createClient();
  const { data } = await supabase.from("public_volunteer_profiles").select("id, confirmed_hours").in("id", [...new Set(volunteerIds)]);
  return new Map((data ?? []).map((row) => [row.id ?? "", Number(row.confirmed_hours ?? 0)]));
}

export type PersonSummary = { id: string; name: string; avatarUrl: string | null };

/** Names and avatars from the public, privacy-safe profile view. No phone, no e-mail. */
export async function getPeople(ids: string[]) {
  if (!ids.length) return new Map<string, PersonSummary>();
  const supabase = await createClient();
  const { data } = await supabase.from("public_profiles").select("id, full_name, avatar_url").in("id", [...new Set(ids)]);
  return new Map((data ?? []).map((row) => [row.id ?? "", { id: row.id ?? "", name: row.full_name ?? "", avatarUrl: row.avatar_url }]));
}

export type StaffApplication = {
  id: string;
  projectId: string;
  status: ApplicationStatus;
  appliedAt: string;
  checkedInAt: string | null;
  volunteer: PersonSummary;
  experienceHours: number;
  hours: { value: number; status: HoursStatus } | null;
};

/** Every application of one project with names, experience and hours. */
export async function getProjectApplications(projectId: string): Promise<StaffApplication[]> {
  const supabase = await createClient();
  const [{ data: applications }, { data: hours }] = await Promise.all([
    supabase
      .from("project_applications")
      .select("id, project_id, volunteer_id, status, applied_at, checked_in_at")
      .eq("project_id", projectId)
      .order("applied_at", { ascending: true })
      .limit(5000),
    supabase.from("volunteer_hours").select("volunteer_id, hours, status").eq("project_id", projectId).limit(5000),
  ]);
  const ids = (applications ?? []).map((row) => row.volunteer_id);
  const [people, experience] = await Promise.all([getPeople(ids), getExperience(ids)]);
  const hoursByVolunteer = new Map((hours ?? []).map((row) => [row.volunteer_id, row]));
  return (applications ?? []).map((row) => {
    const hoursRow = hoursByVolunteer.get(row.volunteer_id);
    return {
      id: row.id,
      projectId: row.project_id,
      status: row.status,
      appliedAt: row.applied_at,
      checkedInAt: row.checked_in_at,
      volunteer: people.get(row.volunteer_id) ?? { id: row.volunteer_id, name: "", avatarUrl: null },
      experienceHours: experience.get(row.volunteer_id) ?? 0,
      hours: hoursRow ? { value: Number(hoursRow.hours), status: hoursRow.status } : null,
    };
  });
}

export type NewApplication = {
  id: string;
  projectId: string;
  projectTitle: string;
  projectStart: string;
  appliedAt: string;
  volunteer: PersonSummary;
  experienceHours: number;
};

/** Newest pending applications across the organization's open projects. */
export async function getNewApplications(organizationId: string, limit = 5): Promise<NewApplication[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("project_applications")
    .select("id, project_id, volunteer_id, applied_at, projects!inner(title, start_date, end_date, status, organization_id)")
    .eq("status", "pending")
    .eq("projects.organization_id", organizationId)
    .eq("projects.status", "published")
    .gt("projects.end_date", new Date().toISOString())
    .order("applied_at", { ascending: false })
    .limit(limit);
  const rows = data ?? [];
  const ids = rows.map((row) => row.volunteer_id);
  const [people, experience] = await Promise.all([getPeople(ids), getExperience(ids)]);
  return rows.map((row) => ({
    id: row.id,
    projectId: row.project_id,
    projectTitle: row.projects.title,
    projectStart: row.projects.start_date,
    appliedAt: row.applied_at,
    volunteer: people.get(row.volunteer_id) ?? { id: row.volunteer_id, name: "", avatarUrl: null },
    experienceHours: experience.get(row.volunteer_id) ?? 0,
  }));
}

/** A project of the caller's organization, or null (RLS hides other organizations' drafts). */
export async function getStaffProject(projectId: string, organizationId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) return null;
  const projects = await getOrganizationProjects(organizationId);
  return projects.find((project) => project.id === projectId) ?? null;
}
