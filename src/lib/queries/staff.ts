import "server-only";

import { cache } from "react";
import { getManagedStats, type ProjectAccess } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { almatyDayKey } from "@/lib/datetime";
import type { Database } from "@/types/database";

// Reads for the staff screens. Every query runs as the signed-in person, so
// RLS and the database functions decide what comes back; nothing here filters
// by coordinator_id. The organization_* functions answer organization
// coordinators only; the project_* functions answer whoever manages the project.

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

export type ManagedProject = StaffProject & {
  access: ProjectAccess;
  organizationId: string | null;
  organizationName: string;
};

/**
 * Every project the caller manages with its counts, the capacity and the
 * organization's name: all projects of the organization for an organization
 * coordinator, the assigned ones for a project coordinator. The list comes
 * from public.managed_project_stats; the rows themselves pass RLS.
 */
export const getManagedProjects = cache(async (): Promise<ManagedProject[]> => {
  const stats = await getManagedStats();
  if (!stats.length) return [];
  const supabase = await createClient();
  const ids = stats.map((row) => row.projectId);
  const rows: (Pick<ProjectRow, "id" | "title" | "status" | "start_date" | "end_date" | "address" | "format" | "required_volunteers" | "volunteer_hours" | "city" | "organization_id"> & { organizations: { name: string } | null })[] = [];
  // Ids go into the query string, so they are sent in chunks.
  for (let index = 0; index < ids.length; index += 100) {
    const { data } = await supabase
      .from("projects")
      .select("id, title, status, start_date, end_date, address, format, required_volunteers, volunteer_hours, city, organization_id, organizations(name)")
      .in("id", ids.slice(index, index + 100));
    rows.push(...(data ?? []));
  }
  const byProject = new Map(stats.map((row) => [row.projectId, row]));
  return rows
    .map((project) => {
      const row = byProject.get(project.id)!;
      const counts: ProjectCounts = { pending: row.pending, approved: row.approved, attended: row.attended, completed: row.completed, rejected: row.rejected, pendingHours: row.pendingHours };
      const taken = counts.approved + counts.attended + counts.completed;
      const { organizations, organization_id: organizationId, ...rest } = project;
      return {
        ...rest,
        counts,
        taken,
        free: Math.max(project.required_volunteers - taken, 0),
        access: row.access,
        organizationId,
        organizationName: organizations?.name ?? "",
      };
    })
    .sort((a, b) => a.start_date.localeCompare(b.start_date));
});

/** One project the caller manages, or null. */
export async function getManagedProject(projectId: string) {
  return (await getManagedProjects()).find((project) => project.id === projectId) ?? null;
}

/** Published projects that have not ended, nearest first. */
export function openProjects<T extends StaffProject>(projects: T[], now = Date.now()) {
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

export type PersonSummary = { id: string; name: string; avatarUrl: string | null };

/**
 * Names, avatars and platform confirmed hours through public.organization_people:
 * only members of the organization and applicants to its projects come back.
 * No phone, no e-mail.
 */
export async function getPeople(organizationId: string, ids: string[]) {
  const people = new Map<string, PersonSummary & { confirmedHours: number }>();
  if (!ids.length) return people;
  const supabase = await createClient();
  const { data } = await supabase.rpc("organization_people", { target_org: organizationId, person_ids: [...new Set(ids)] });
  for (const row of data ?? []) {
    people.set(row.id, { id: row.id, name: row.full_name, avatarUrl: row.avatar_url, confirmedHours: Number(row.confirmed_hours ?? 0) });
  }
  return people;
}

/**
 * Phone numbers through public.organization_phones: only people with an
 * approved, attended or completed application to a project of the
 * organization come back. Never e-mail.
 */
export async function getPhones(organizationId: string, ids: string[]) {
  const phones = new Map<string, string>();
  if (!ids.length) return phones;
  const supabase = await createClient();
  const { data } = await supabase.rpc("organization_phones", { target_org: organizationId, person_ids: [...new Set(ids)] });
  for (const row of data ?? []) if (row.phone) phones.set(row.id, row.phone);
  return phones;
}

/**
 * Names, avatars and platform confirmed hours of the people who applied to
 * one project (public.project_people), for whoever manages it.
 */
export async function getProjectPeople(projectId: string) {
  const people = new Map<string, PersonSummary & { confirmedHours: number }>();
  const supabase = await createClient();
  const { data } = await supabase.rpc("project_people", { target_project: projectId });
  for (const row of data ?? []) {
    people.set(row.id, { id: row.id, name: row.full_name, avatarUrl: row.avatar_url, confirmedHours: Number(row.confirmed_hours ?? 0) });
  }
  return people;
}

/**
 * Phones through public.project_phones: only people whose application to
 * this project is approved, attended or completed. Never e-mail.
 */
export async function getProjectPhones(projectId: string) {
  const phones = new Map<string, string>();
  const supabase = await createClient();
  const { data } = await supabase.rpc("project_phones", { target_project: projectId });
  for (const row of data ?? []) if (row.phone) phones.set(row.id, row.phone);
  return phones;
}

/**
 * Project coordinators by project through public.project_coordinators_of,
 * which answers only for projects the caller manages. Sorted by name.
 */
export async function getProjectCoordinators(projectIds: string[]) {
  const byProject = new Map<string, PersonSummary[]>();
  if (!projectIds.length) return byProject;
  const supabase = await createClient();
  const { data } = await supabase.rpc("project_coordinators_of", { project_ids: [...new Set(projectIds)] });
  for (const row of data ?? []) {
    const list = byProject.get(row.project_id) ?? [];
    list.push({ id: row.user_id, name: row.full_name, avatarUrl: row.avatar_url });
    byProject.set(row.project_id, list);
  }
  for (const list of byProject.values()) list.sort((a, b) => a.name.localeCompare(b.name));
  return byProject;
}

function personOf(people: Map<string, PersonSummary>, id: string): PersonSummary {
  const person = people.get(id);
  return person ? { id, name: person.name, avatarUrl: person.avatarUrl } : { id, name: "", avatarUrl: null };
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
  /** The latest correction of confirmed hours, if any (public.hours_corrections). */
  correction: { at: string; reason: string } | null;
};

/** Every application of one project with names, experience, hours and corrections. */
export async function getProjectApplications(projectId: string): Promise<StaffApplication[]> {
  const supabase = await createClient();
  const [{ data: applications }, { data: hours }, { data: corrections }, people] = await Promise.all([
    supabase
      .from("project_applications")
      .select("id, project_id, volunteer_id, status, applied_at, checked_in_at")
      .eq("project_id", projectId)
      .order("applied_at", { ascending: true })
      .limit(5000),
    supabase.from("volunteer_hours").select("volunteer_id, hours, status").eq("project_id", projectId).limit(5000),
    supabase
      .from("hours_corrections")
      .select("volunteer_id, reason, corrected_at")
      .eq("project_id", projectId)
      .order("corrected_at", { ascending: false })
      .limit(5000),
    getProjectPeople(projectId),
  ]);
  const latestCorrection = new Map<string, { at: string; reason: string }>();
  for (const row of corrections ?? []) {
    if (!latestCorrection.has(row.volunteer_id)) latestCorrection.set(row.volunteer_id, { at: row.corrected_at, reason: row.reason });
  }
  const hoursByVolunteer = new Map((hours ?? []).map((row) => [row.volunteer_id, row]));
  return (applications ?? []).map((row) => {
    const hoursRow = hoursByVolunteer.get(row.volunteer_id);
    return {
      id: row.id,
      projectId: row.project_id,
      status: row.status,
      appliedAt: row.applied_at,
      checkedInAt: row.checked_in_at,
      volunteer: personOf(people, row.volunteer_id),
      experienceHours: people.get(row.volunteer_id)?.confirmedHours ?? 0,
      hours: hoursRow ? { value: Number(hoursRow.hours), status: hoursRow.status } : null,
      correction: latestCorrection.get(row.volunteer_id) ?? null,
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
  const people = await getPeople(organizationId, ids);
  return rows.map((row) => ({
    id: row.id,
    projectId: row.project_id,
    projectTitle: row.projects.title,
    projectStart: row.projects.start_date,
    appliedAt: row.applied_at,
    volunteer: personOf(people, row.volunteer_id),
    experienceHours: people.get(row.volunteer_id)?.confirmedHours ?? 0,
  }));
}

/** A project of the caller's organization, or null (RLS hides other organizations' drafts). */
export async function getStaffProject(projectId: string, organizationId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(projectId)) return null;
  const projects = await getOrganizationProjects(organizationId);
  return projects.find((project) => project.id === projectId) ?? null;
}
