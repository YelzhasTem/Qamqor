import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { VolunteerProfile } from "@/components/volunteer/volunteer-profile";
import { getCurrentProfile, getStaffMembership } from "@/lib/auth";
import { getServerDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.volunteer.profile.title };
}

/** One profile screen for volunteers, staff and the platform admin. */
export default async function ProfilePage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/auth/login");
  const staff = profile.role === "volunteer" ? null : await getStaffMembership();
  return <VolunteerProfile profile={profile} staff={staff} />;
}
