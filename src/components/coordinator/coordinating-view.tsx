"use client";

import Link from "next/link";
import { ChevronRight, Clock3 } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { EventCard, type TodayEvent, type TodayHoursProject } from "@/components/coordinator/today-view";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { formatDate, formatEventWhen } from "@/lib/datetime";
import { fill, plural } from "@/lib/i18n/format";
import type { Database } from "@/types/database";

type ProjectStatus = Database["public"]["Enums"]["project_status"];

export type CoordinatedProject = {
  id: string;
  title: string;
  organizationName: string;
  status: ProjectStatus;
  startDate: string;
  endDate: string;
  pending: number;
  taken: number;
  capacity: number;
};

export type CoordinatedPastProject = { id: string; title: string; organizationName: string; status: ProjectStatus; startDate: string };

/**
 * «Координирую»: what a project coordinator needs today and next, inside the
 * volunteer shell. Every link leads to the staff page of an assigned project.
 */
export function CoordinatingView({
  events,
  upcoming,
  hours,
  past,
}: {
  events: TodayEvent[];
  upcoming: CoordinatedProject[];
  hours: TodayHoursProject[];
  past: CoordinatedPastProject[];
}) {
  const { locale, t } = useLanguage();
  const copy = t.roles.coordinating;
  const today = t.coordinator.today;
  const list = t.coordinator.projects;

  return (
    <div>
      <h1 className="text-[28px] leading-tight font-extrabold tracking-tight">{copy.title}</h1>

      {events.length ? (
        <section aria-label={today.eventsLabel} className="mt-5 grid gap-3">
          {events.map((event) => <EventCard key={event.id} event={event} />)}
        </section>
      ) : null}

      <section aria-labelledby="coordinating-projects" className="mt-7">
        <h2 id="coordinating-projects" className="text-lg font-extrabold">{copy.myProjects}</h2>
        {upcoming.length ? (
          <ul className="mt-3 grid grid-cols-1 gap-2">
            {upcoming.map((project) => (
              <li key={project.id}>
                <Link href={`/coordinator/projects/${project.id}`} className="flex items-center gap-3 rounded-card border border-hairline bg-surface p-4 transition-colors hover:bg-page">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink-secondary">{project.organizationName}</span>
                    <span className="mt-0.5 block font-bold text-balance">{project.title}</span>
                    <span className="mt-1 block text-sm text-ink-secondary">{formatEventWhen(project.startDate, project.endDate, locale)}</span>
                    <span className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                      {project.status === "published" ? null : <StatusBadge kind="project" status={project.status} />}
                      {project.pending ? <span className="rounded-full bg-waiting px-2.5 py-1 text-xs font-semibold text-waiting-foreground">{fill(list.newApplications, { count: project.pending })}</span> : null}
                      <span className="text-ink-secondary">{fill(list.seats, { taken: project.taken, total: project.capacity })}</span>
                    </span>
                  </span>
                  <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 rounded-card border border-hairline bg-surface p-5 text-[15px] text-ink-secondary">{copy.noUpcoming}</p>
        )}
      </section>

      {hours.length ? (
        <section aria-labelledby="coordinating-hours" className="mt-7">
          <h2 id="coordinating-hours" className="text-lg font-extrabold">{today.confirmHours}</h2>
          <ul className="mt-3 grid grid-cols-1 gap-3">
            {hours.map((project) => (
              <li key={project.id} className="rounded-card border border-hairline bg-surface p-4">
                <p className="font-bold">{project.title}</p>
                <p className="mt-1 text-sm text-ink-secondary">
                  {formatDate(project.startDate, locale, "dayMonth")} · {plural(locale, project.participants, today.participantsCount)}
                </p>
                <Button asChild variant="secondary" className="mt-3">
                  <Link href={`/coordinator/projects/${project.id}?tab=hours`}><Clock3 />{today.confirmHoursButton}</Link>
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {past.length ? (
        <section aria-labelledby="coordinating-past" className="mt-7">
          <h2 id="coordinating-past" className="text-lg font-extrabold">{copy.past}</h2>
          <ul className="mt-3 divide-y divide-hairline overflow-hidden rounded-card border border-hairline bg-surface">
            {past.map((project) => (
              <li key={project.id}>
                <Link href={`/coordinator/projects/${project.id}`} className="flex min-h-14 items-center gap-3 px-4 py-3 transition-colors hover:bg-page">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-balance">{project.title}</span>
                    <span className="mt-0.5 block text-sm text-ink-secondary">{formatDate(project.startDate, locale, "dayMonth")} · {project.organizationName}</span>
                    <span className="mt-1.5 block"><StatusBadge kind="project" status={project.status} /></span>
                  </span>
                  <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
