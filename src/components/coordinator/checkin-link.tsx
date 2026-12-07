"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, ScanLine, UserCheck } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { CheckinOutcomeView, toOutcome, type Outcome } from "@/components/coordinator/checkin-outcome";
import { PersonAvatar } from "@/components/coordinator/person";
import { Button } from "@/components/ui/button";
import { checkInAction, type CheckinResult } from "@/lib/actions/applications";
import { formatEventWhen, formatTime } from "@/lib/datetime";
import { fill } from "@/lib/i18n/format";

/**
 * What staff see when the phone's own camera opens a check-in link. Opening
 * the page changes nothing; only the button calls check_in.
 */
export function CheckinLinkCard({ code, preview }: { code: string; preview: CheckinResult }) {
  const { locale, t } = useLanguage();
  const copy = t.coordinator;
  const [pending, setPending] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const state = {
    ready: copy.common.waiting,
    already_checked_in: fill(copy.common.alreadyCheckedInAt, { time: preview.checked_in_at ? formatTime(preview.checked_in_at) : "" }),
    too_early: copy.scanner.tooEarly,
    closed: copy.scanner.closed,
  }[preview.outcome as "ready" | "already_checked_in" | "too_early" | "closed"] ?? copy.common.waiting;

  async function markPresent() {
    setPending(true);
    const answer = await checkInAction(code).catch(() => ({ success: false as const, error: "unknown" }));
    setPending(false);
    setOutcome(toOutcome(answer));
    if (answer.success && answer.data.outcome === "checked_in") navigator.vibrate?.(80);
  }

  return (
    <main className="mx-auto w-full max-w-[480px] px-4 pt-[calc(1.25rem+var(--safe-top))] pb-[calc(2rem+var(--safe-bottom))]">
      <h1 className="text-center text-lg font-extrabold">{copy.checkin.title}</h1>
      <section className="mt-5 rounded-card border border-hairline bg-surface p-5">
        <div className="flex items-center gap-4">
          <PersonAvatar name={preview.volunteer_name ?? ""} avatarUrl={preview.volunteer_avatar_url} className="size-14" />
          <p className="min-w-0 text-xl leading-snug font-extrabold">{preview.volunteer_name}</p>
        </div>
        <p className="mt-4 font-bold">{preview.project_title}</p>
        {preview.start_date && preview.end_date ? <p className="mt-1 text-[15px] text-ink-secondary">{formatEventWhen(preview.start_date, preview.end_date, locale)}</p> : null}
        {outcome ? (
          <div aria-live="polite" className="mt-5 border-t border-hairline pt-5">
            <CheckinOutcomeView outcome={outcome} />
          </div>
        ) : (
          <>
            <p className="mt-4 text-[15px]"><span className="text-ink-secondary">{copy.checkin.state}: </span><span className="font-semibold">{state}</span></p>
            {preview.outcome === "ready" ? (
              <Button size="lg" className="mt-5 w-full" disabled={pending} onClick={() => void markPresent()}>
                {pending ? <Loader2 className="animate-spin" /> : <UserCheck />}{copy.checkin.markPresent}
              </Button>
            ) : null}
          </>
        )}
      </section>
      <Button asChild variant="secondary" size="lg" className="mt-4 w-full">
        <Link href="/coordinator/scan"><ScanLine />{copy.checkin.openScanner}</Link>
      </Button>
    </main>
  );
}

/** Anyone else who is signed in, including the volunteer who owns the code: nothing about the code. */
export function CheckinNotForYou() {
  const { t } = useLanguage();
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col items-center justify-center px-4 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-inset text-ink-muted"><ScanLine aria-hidden="true" className="size-8" /></span>
      <h1 className="mt-5 text-xl leading-snug font-extrabold">{t.coordinator.checkin.notStaffText}</h1>
      <Button asChild variant="secondary" size="lg" className="mt-6"><Link href="/dashboard">{t.coordinator.checkin.toStart}</Link></Button>
    </main>
  );
}
