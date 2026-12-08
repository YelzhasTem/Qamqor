"use client";

import type { LucideIcon } from "lucide-react";
import { AlertTriangle, Ban, CalendarClock, CheckCircle2, History, SearchX } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import type { CheckinActionResult, CheckinResult } from "@/lib/actions/applications";
import { formatDateTime, formatTime } from "@/lib/datetime";
import { fill } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";

export type OutcomeKind = "checked_in" | "already" | "not_found" | "too_early" | "closed" | "failed";
export type Outcome = { kind: OutcomeKind; result?: CheckinResult };

/** Turns a check-in answer (or its error code) into one of the outcomes the screens show. */
export function toOutcome(answer: CheckinActionResult): Outcome {
  if (answer.success) return { kind: answer.data.outcome === "already_checked_in" ? "already" : "checked_in", result: answer.data };
  if (answer.error === "checkin_not_found") return { kind: "not_found" };
  if (answer.error === "checkin_too_early") return { kind: "too_early", result: answer.data };
  if (answer.error === "checkin_closed") return { kind: "closed", result: answer.data };
  return { kind: "failed" };
}

const visuals: Record<OutcomeKind, { icon: LucideIcon; tone: string }> = {
  checked_in: { icon: CheckCircle2, tone: "bg-positive text-positive-foreground" },
  already: { icon: History, tone: "bg-informative text-informative-foreground" },
  not_found: { icon: SearchX, tone: "bg-negative text-negative-foreground" },
  too_early: { icon: CalendarClock, tone: "bg-waiting text-waiting-foreground" },
  closed: { icon: Ban, tone: "bg-negative text-negative-foreground" },
  failed: { icon: AlertTriangle, tone: "bg-negative text-negative-foreground" },
};

/** Icon and text for an outcome; status is never shown by colour alone. */
export function CheckinOutcomeView({ outcome, className }: { outcome: Outcome; className?: string }) {
  const { locale, t } = useLanguage();
  const copy = t.coordinator.scanner;
  const { icon: Icon, tone } = visuals[outcome.kind];
  const result = outcome.result;
  const time = result?.checked_in_at ? formatTime(result.checked_in_at) : "";
  const headline = {
    checked_in: fill(copy.checkedIn, { time }),
    already: fill(copy.already, { time }),
    not_found: copy.notFound,
    too_early: copy.tooEarly,
    closed: copy.closed,
    failed: copy.failed,
  }[outcome.kind];
  const showPerson = outcome.kind === "checked_in" || outcome.kind === "already";

  return (
    <div className={cn("flex items-start gap-4", className)}>
      <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-full", tone)}>
        <Icon aria-hidden="true" className="size-6" />
      </span>
      <div className="min-w-0 pt-0.5">
        {showPerson && result ? <p className="text-xl leading-snug font-extrabold">{result.volunteer_name}</p> : null}
        <p className={cn(showPerson ? "mt-0.5 text-[15px] font-semibold" : "text-lg leading-snug font-extrabold")}>{headline}</p>
        {showPerson && result ? <p className="mt-1 text-[15px] text-ink-secondary">{result.project_title}</p> : null}
        {outcome.kind === "too_early" && result?.start_date ? (
          <p className="mt-1 text-[15px] text-ink-secondary">{fill(copy.tooEarlyDate, { date: formatDateTime(result.start_date, locale, "dayMonth") })}</p>
        ) : null}
      </div>
    </div>
  );
}
