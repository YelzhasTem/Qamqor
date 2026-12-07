import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckinLinkCard, CheckinNotForYou } from "@/components/coordinator/checkin-link";
import { getCurrentUser, getStaffMembership } from "@/lib/auth";
import { extractCheckinCode } from "@/lib/checkin";
import { getServerDictionary } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.coordinator.checkin.title, robots: { index: false } };
}

/**
 * Target of the QR link. Staff of the code's organization get a preview and a
 * button; everyone else gets the same calm page, whether the code exists or not.
 */
export default async function CheckinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/auth/login?next=${encodeURIComponent(`/checkin/${raw}`)}`);
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    // Keep the raw value; it will not match the code format.
  }
  const code = extractCheckinCode(decoded);
  const membership = await getStaffMembership();
  if (!code || !membership) return <CheckinNotForYou />;
  const supabase = await createClient();
  // checkin_preview changes nothing and answers checkin_not_found for unknown
  // codes and for codes of other organizations alike.
  const { data, error } = await supabase.rpc("checkin_preview", { code });
  if (error || !data?.application_id) return <CheckinNotForYou />;
  return <CheckinLinkCard code={code} preview={data} />;
}
