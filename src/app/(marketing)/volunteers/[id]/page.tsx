import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicVolunteerView } from "@/components/volunteers/public-volunteer-view";
import { getServerDictionary } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { standMode, standRobots } from "@/config/stand";

// The views return a volunteer only while their public profile is on, or to
// the volunteer themselves (public.public_volunteer_profiles).
async function readProfile(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("public_volunteer_profiles").select("*").eq("id", id).maybeSingle();
  return data;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const { t } = await getServerDictionary();
  const profile = await readProfile(id);
  if (!profile) return { title: t.personal.publicProfile.notFound };
  return {
    title: profile.full_name ?? t.marketing.volunteerProfile.role,
    description: t.personal.publicProfile.metaDescription,
    // A hidden profile (seen by its owner only) is never indexed.
    robots: standMode ? standRobots : profile.public_profile ? undefined : { index: false, follow: false },
  };
}

export default async function PublicVolunteerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = await readProfile(id);
  if (!profile) notFound();
  const supabase = await createClient();
  const [{ data: projects }, { data: awarded }] = await Promise.all([
    supabase.from("public_volunteer_projects").select("*").eq("volunteer_id", id).order("end_date", { ascending: false }),
    supabase.from("volunteer_achievements").select("awarded_at, achievements(id, title, description, required_hours)").eq("volunteer_id", id).order("awarded_at", { ascending: false }),
  ]);
  return (
    <PublicVolunteerView
      profile={{
        name: profile.full_name ?? "",
        avatarUrl: profile.avatar_url,
        bio: profile.bio,
        confirmedHours: Number(profile.confirmed_hours ?? 0),
        completedProjects: Number(profile.completed_projects ?? 0),
        isPublic: Boolean(profile.public_profile),
      }}
      projects={(projects ?? []).map((row) => ({ id: row.project_id ?? "", title: row.title ?? "", city: row.city ?? "", endDate: row.end_date ?? "", hours: Number(row.hours ?? 0) }))}
      achievements={(awarded ?? []).flatMap((row) => row.achievements ? [{ id: row.achievements.id, title: row.achievements.title, description: row.achievements.description, requiredHours: Number(row.achievements.required_hours), awardedAt: row.awarded_at }] : [])}
    />
  );
}
