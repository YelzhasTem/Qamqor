import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentProfile, getStaffMembership } from "@/lib/auth";
import { getServerDictionary } from "@/lib/i18n/server";
import { VolunteerFeedPage } from "@/components/volunteer/volunteer-feed-page";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.volunteer.feed.title };
}

/**
 * The web manifest starts here. Volunteers get the feed; staff of an
 * organization go to «Сегодня»; platform admins to the admin screens. A
 * coordinator without a staff membership sees the calm page from the layout.
 */
export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/auth/login");
  if (await getStaffMembership()) redirect("/cabinet");
  if (profile.role === "admin") redirect("/admin/organizations");
  if (profile.role !== "volunteer") return null;
  const { tab } = await searchParams;
  return <VolunteerFeedPage profile={profile} scope={tab === "all" ? "all" : "mine"} />;
}
