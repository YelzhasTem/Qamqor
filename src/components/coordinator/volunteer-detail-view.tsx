"use client";

import Link from "next/link";
import { ArrowLeft, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/i18n/language-provider";
import { PersonAvatar, useHoursFormat } from "@/components/coordinator/person";
import { StatusBadge } from "@/components/shared/status-badge";
import { formatDate, formatEventWhen } from "@/lib/datetime";
import { fill, plural } from "@/lib/i18n/format";
import type { Database } from "@/types/database";

type ApplicationStatus = Database["public"]["Enums"]["application_status"];
type HoursStatus = Database["public"]["Enums"]["hour_status"];

export type VolunteerHistoryRow = {
  id: string;
  projectId: string;
  title: string;
  startDate: string;
  endDate: string;
  status: ApplicationStatus;
  hours: { value: number; status: HoursStatus } | null;
};

export function VolunteerDetailView({
  person,
  events,
  confirmedHours,
  history,
}: {
  person: { name: string; avatarUrl: string | null; joinedAt: string; phone: string | null };
  events: number;
  confirmedHours: number;
  history: VolunteerHistoryRow[];
}) {
  const { locale, t } = useLanguage();
  const copy = t.coordinator.volunteers;
  const hours = useHoursFormat();

  return (
    <div>
      <Link href="/coordinator/volunteers" className="-ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-[15px] font-semibold text-ink-secondary hover:text-ink">
        <ArrowLeft aria-hidden="true" className="size-4" />{copy.back}
      </Link>

      <div className="mt-3 flex items-center gap-4">
        <PersonAvatar name={person.name} avatarUrl={person.avatarUrl} className="size-16 text-lg" />
        <div className="min-w-0">
          <h1 className="text-[26px] leading-tight font-extrabold tracking-tight sm:text-[32px]">{person.name}</h1>
          <p className="mt-1 text-[15px] text-ink-secondary">{fill(copy.since, { date: formatDate(person.joinedAt, locale, "full") })}</p>
        </div>
      </div>

      {person.phone ? (
        <dl className="mt-5 flex min-h-16 items-center gap-3 rounded-card border border-hairline bg-surface p-3 pl-4 sm:max-w-md">
          <div className="min-w-0 flex-1">
            <dt className="text-sm text-ink-secondary">{t.personal.phone.label}</dt>
            <dd className="font-bold">{person.phone}</dd>
          </div>
          <dd>
            <Button asChild size="icon" variant="secondary">
              <a href={`tel:${person.phone.replace(/[^\d+]/g, "")}`} aria-label={fill(t.personal.phone.call, { name: person.name })}><Phone /></a>
            </Button>
          </dd>
        </dl>
      ) : null}

      <dl className="mt-5 grid grid-cols-2 gap-2 sm:max-w-md">
        <div className="rounded-card border border-hairline bg-surface p-4">
          <dt className="text-sm text-ink-secondary">{copy.columns.events}</dt>
          <dd className="mt-1 text-xl font-extrabold">{plural(locale, events, copy.events, { count: events })}</dd>
        </div>
        <div className="rounded-card border border-hairline bg-surface p-4">
          <dt className="text-sm text-ink-secondary">{copy.columns.hours}</dt>
          <dd className="mt-1 text-xl font-extrabold">{fill(copy.hours, { count: hours(confirmedHours) })}</dd>
        </div>
      </dl>

      <h2 className="mt-8 text-lg font-extrabold">{copy.history}</h2>
      {history.length === 0 ? (
        <p className="mt-3 rounded-card border border-hairline bg-surface p-5 text-[15px] text-ink-secondary">{copy.noHistory}</p>
      ) : (
        <ul className="mt-3 grid grid-cols-1 gap-2">
          {history.map((row) => (
            <li key={row.id}>
              <Link href={`/coordinator/projects/${row.projectId}`} className="block rounded-row border border-hairline bg-surface p-3.5 transition-colors hover:bg-page">
                <span className="block font-bold">{row.title}</span>
                <span className="mt-0.5 block text-sm text-ink-secondary">{formatEventWhen(row.startDate, row.endDate, locale)}</span>
                <span className="mt-2 flex flex-wrap items-center gap-2">
                  <StatusBadge kind="application" status={row.status} />
                  {row.hours ? <StatusBadge kind="hours" status={row.hours.status} /> : null}
                  {row.hours ? <span className="text-sm font-semibold">{fill(copy.hoursValue, { count: hours(row.hours.value) })}</span> : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
