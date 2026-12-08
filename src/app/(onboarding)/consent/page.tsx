import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ConsentScreen } from "@/components/personal/consent-screen";
import { legal } from "@/config/legal";
import { getCurrentProfile } from "@/lib/auth";
import { getServerDictionary } from "@/lib/i18n/server";
import { postSignInPath } from "@/lib/onboarding";
import { safeRedirect } from "@/lib/utils";
import { standMode, standRobots } from "@/config/stand";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.personal.consent.title, robots: standMode ? standRobots : { index: false } };
}

export default async function ConsentPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const destination = safeRedirect(next);
  const profile = await getCurrentProfile();
  if (!profile) redirect(`/auth/login?next=${encodeURIComponent(`/consent?next=${destination}`)}`);
  // Already agreed to this version: go on.
  if (profile.consent_version === legal.policyVersion) redirect(postSignInPath(profile.onboarded_at, destination));
  return <ConsentScreen next={destination} />;
}
