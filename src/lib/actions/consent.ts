"use server";

import { legal } from "@/config/legal";
import { requireUser } from "@/lib/auth";
import { toErrorCode } from "@/lib/errors";
import { postSignInPath } from "@/lib/onboarding";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/actions/profile";

/**
 * Stores the caller's consent to the current policy version through
 * public.accept_consent and returns where to go next: the organization picker
 * first for people who have not finished onboarding, otherwise `next`.
 */
export async function acceptConsentAction(agreed: boolean, next: string | null): Promise<ActionResult<{ next: string }>> {
  if (agreed !== true) return { success: false, error: "consent_required" };
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_consent", { version: legal.policyVersion });
  if (error) return { success: false, error: toErrorCode(error) };
  const { data: profile } = await supabase.from("profiles").select("onboarded_at").eq("id", user.id).maybeSingle();
  return { success: true, data: { next: postSignInPath(profile?.onboarded_at, next) } };
}
