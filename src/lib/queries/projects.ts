import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { Project, ProjectWithMeta } from "@/types/app";

export async function getPlatformStats() {
  const supabase = await createClient();
  const { data } = await supabase.from("platform_stats").select("*").maybeSingle();
  return { volunteers: Number(data?.volunteers ?? 0), projects: Number(data?.projects ?? 0), confirmedHours: Number(data?.confirmed_hours ?? 0) };
}

async function enrichProjects(projects: Project[]): Promise<ProjectWithMeta[]> {
  if (!projects.length) return [];
  const supabase = await createClient();
  const projectIds = projects.map((project) => project.id);
  // No names here: a staff member's name is not public (see docs/DATA.md).
  const { data: stats } = await supabase.from("project_public_stats").select("*").in("project_id", projectIds);
  const statsMap = new Map((stats ?? []).map((item) => [item.project_id, item]));
  return projects.map((project) => ({
    ...project,
    participantCount: Number(statsMap.get(project.id)?.participant_count ?? 0),
    availablePlaces: Number(statsMap.get(project.id)?.available_places ?? project.required_volunteers),
  }));
}

export async function getPopularProjects(limit = 3) {
  const supabase = await createClient();
  const { data } = await supabase.from("projects").select("*").eq("status", "published").gte("end_date", new Date().toISOString()).order("start_date", { ascending: true }).limit(limit);
  return enrichProjects(data ?? []);
}

export async function getDashboardProjects(limit = 100) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("status", "published")
    .gte("end_date", new Date().toISOString())
    .order("start_date", { ascending: true })
    .limit(limit);
  if (error) throw error;
  return enrichProjects(data ?? []);
}

export async function getProjectById(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("projects").select("*").eq("id", id).maybeSingle();
  if (!data) return null;
  const [project] = await enrichProjects([data]);
  return project ?? null;
}
