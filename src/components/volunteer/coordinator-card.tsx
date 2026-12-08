"use client";

import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { Button } from "@/components/ui/button";
import { formatEventStart } from "@/lib/datetime";
import { fill } from "@/lib/i18n/format";

export type CoordinatorCardData = { title: string; startDate: string; pending: number };

/**
 * On the feed, above the next-event card: the nearest project the volunteer
 * coordinates that has not ended, and the way into «Координирую».
 */
export function CoordinatorCard({ title, startDate, pending }: CoordinatorCardData) {
  const { locale, t } = useLanguage();
  const copy = t.roles.ways;
  return (
    <section aria-label={copy.feedLabel} className="rounded-card border border-hairline bg-surface p-5">
      <p className="flex items-center gap-2 text-sm font-semibold text-ink-secondary">
        <ClipboardCheck aria-hidden="true" className="size-4 shrink-0" />{copy.feedLabel}
      </p>
      <p className="mt-2 text-lg leading-snug font-extrabold text-balance">{title}</p>
      <p className="mt-1 text-[15px] text-ink-secondary">{formatEventStart(startDate, locale)}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button asChild>
          <Link href="/coordinating">{copy.feedOpen}</Link>
        </Button>
        {pending ? <span className="rounded-full bg-waiting px-2.5 py-1 text-sm font-semibold text-waiting-foreground">{fill(copy.feedNewApplications, { count: pending })}</span> : null}
      </div>
    </section>
  );
}
