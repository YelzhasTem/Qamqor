"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronRight, Clock3, FolderKanban, Loader2, ScanLine, X } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/components/i18n/language-provider";
import { PersonAvatar, useExperienceNote, useForDate } from "@/components/coordinator/person";
import { OrganizationAvatar } from "@/components/organizations/organization-avatar";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { setApplicationStatusAction } from "@/lib/actions/applications";
import { formatDate, formatTimeRange } from "@/lib/datetime";
import { errorText } from "@/lib/errors";
import { fill, plural } from "@/lib/i18n/format";
import type { StaffRole } from "@/lib/auth";

export type TodayEvent = { id: string; title: string; startDate: string; endDate: string; address: string | null; attended: number; expected: number };
export type TodayHoursProject = { id: string; title: string; startDate: string; participants: number };
export type TodayApplication = { id: string; name: string; avatarUrl: string | null; experienceHours: number; projectStart: string };

export function TodayView({
  organization,
  role,
  now,
  hasProjects,
  events,
  nextEvent,
  pendingCount,
  applications,
  hoursProjects,
}: {
  organization: { name: string; logoUrl: string | null };
  role: StaffRole;
  now: string;
  hasProjects: boolean;
  events: TodayEvent[];
  nextEvent: { id: string; title: string; startDate: string } | null;
  pendingCount: number;
  applications: TodayApplication[];
  hoursProjects: TodayHoursProject[];
}) {
  const { locale, t } = useLanguage();
  const copy = t.coordinator.today;

  return (
    <div>
      <p className="flex items-center gap-2.5 text-sm font-semibold text-ink-secondary">
        <OrganizationAvatar name={organization.name} logoUrl={organization.logoUrl} className="size-8 text-xs" />
        <span className="min-w-0 truncate">{organization.name} · {t.coordinator.shell.role[role]}</span>
      </p>
      <h1 className="mt-3 text-[28px] leading-tight font-extrabold tracking-tight sm:text-[32px]">
        {fill(copy.title, { date: formatDate(now, locale, "dayMonth") })}
      </h1>

      {!hasProjects ? (
        <EmptyState
          className="mt-6"
          icon={FolderKanban}
          title={copy.noProjectsTitle}
          action={{ label: t.coordinator.common.createProject, href: "/coordinator/projects/new" }}
        />
      ) : (
        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
          <div className="grid gap-8">
            <section aria-label={copy.eventsLabel} className="grid gap-3">
              {events.length ? events.map((event) => <EventCard key={event.id} event={event} />) : (
                <div className="rounded-card border border-hairline bg-surface p-5">
                  <p className="text-lg font-extrabold">{copy.noEventTitle}</p>
                  {nextEvent ? (
                    <Link href={`/coordinator/projects/${nextEvent.id}`} className="mt-2 flex min-h-11 items-center gap-2 text-[15px] font-semibold text-ink underline decoration-control underline-offset-4 hover:decoration-ink">
                      {fill(copy.nextEvent, { date: formatDate(nextEvent.startDate, locale, "dayMonth"), title: nextEvent.title })}
                    </Link>
                  ) : null}
                </div>
              )}
            </section>

            {hoursProjects.length ? (
              <section aria-labelledby="today-hours">
                <h2 id="today-hours" className="text-lg font-extrabold">{copy.confirmHours}</h2>
                <ul className="mt-3 grid grid-cols-1 gap-3">
                  {hoursProjects.map((project) => (
                    <li key={project.id} className="rounded-card border border-hairline bg-surface p-4">
                      <p className="font-bold">{project.title}</p>
                      <p className="mt-1 text-sm text-ink-secondary">
                        {formatDate(project.startDate, locale, "dayMonth")} · {plural(locale, project.participants, copy.participantsCount)}
                      </p>
                      <Button asChild variant="secondary" className="mt-3">
                        <Link href={`/coordinator/projects/${project.id}?tab=hours`}><Clock3 />{copy.confirmHoursButton}</Link>
                      </Button>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          <NewApplications pendingCount={pendingCount} applications={applications} />
        </div>
      )}
    </div>
  );
}

/** The accent card of an event that touches today: progress, scanner and the participants list. */
export function EventCard({ event }: { event: TodayEvent }) {
  const { locale, t } = useLanguage();
  const copy = t.coordinator.today;
  const percent = event.expected ? Math.round((event.attended / event.expected) * 100) : 0;
  const progressLabel = fill(copy.progressLabel, { done: event.attended, total: event.expected });
  return (
    <article className="rounded-card bg-brand p-5 text-brand-foreground">
      <p className="text-[15px] font-semibold">
        {formatTimeRange(event.startDate, event.endDate, locale)}{event.address ? ` · ${event.address}` : ""}
      </p>
      <h2 className="mt-1 text-xl leading-snug font-extrabold">{event.title}</h2>
      <div className="mt-4 flex items-baseline justify-between gap-3 text-[15px]">
        <span className="font-semibold">{copy.checkedIn}</span>
        <span className="font-extrabold">{fill(copy.progress, { done: event.attended, total: event.expected })}</span>
      </div>
      <div
        role="progressbar"
        aria-label={progressLabel}
        aria-valuemin={0}
        aria-valuemax={event.expected}
        aria-valuenow={event.attended}
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-brand-foreground/30"
      >
        <div className="h-full rounded-full bg-brand-foreground" style={{ width: `${percent}%` }} />
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Button asChild className="bg-surface text-ink hover:bg-surface/90">
          <Link href="/coordinator/scan"><ScanLine />{copy.scan}</Link>
        </Button>
        <Link href={`/coordinator/projects/${event.id}`} className="inline-flex min-h-11 items-center gap-1 text-[15px] font-semibold underline underline-offset-4">
          {copy.participants}<ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </article>
  );
}

function NewApplications({ pendingCount, applications }: { pendingCount: number; applications: TodayApplication[] }) {
  const router = useRouter();
  const { t } = useLanguage();
  const copy = t.coordinator.today;
  const experience = useExperienceNote();
  const forDate = useForDate();
  const [removed, setRemoved] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const visible = applications.filter((application) => !removed.includes(application.id));
  const count = Math.max(pendingCount - removed.filter((id) => applications.some((application) => application.id === id)).length, 0);

  async function decide(application: TodayApplication, status: "approved" | "rejected") {
    setBusy(application.id);
    const result = await setApplicationStatusAction([application.id], status);
    setBusy(null);
    if (!result.success) {
      toast.error(errorText(result.error, t));
      return;
    }
    setRemoved((current) => [...current, application.id]);
    toast.success(fill(status === "approved" ? copy.approvedToast : copy.rejectedToast, { name: application.name }));
    router.refresh();
  }

  return (
    <section aria-labelledby="today-new">
      <div className="flex items-center justify-between gap-3">
        <h2 id="today-new" className="text-lg font-extrabold">
          {copy.newApplications} <span className="text-ink-secondary">{count}</span>
        </h2>
        <Link href="/coordinator/applications" className="inline-flex min-h-11 items-center gap-1 text-[15px] font-semibold text-ink underline decoration-control underline-offset-4 hover:decoration-ink">
          {copy.allApplications}
        </Link>
      </div>
      {visible.length ? (
        <ul className="mt-2 grid grid-cols-1 gap-2">
          {visible.map((application) => (
            <li key={application.id} className="min-w-0 flex items-center gap-3 rounded-row border border-hairline bg-surface p-3">
              <PersonAvatar name={application.name} avatarUrl={application.avatarUrl} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{application.name}</p>
                <p className="truncate text-sm text-ink-secondary">{experience(application.experienceHours)} · {forDate(application.projectStart)}</p>
              </div>
              {busy === application.id ? <Loader2 aria-hidden="true" className="size-5 animate-spin text-ink-secondary" /> : null}
              <Button
                variant="secondary"
                size="icon"
                aria-label={fill(copy.rejectLabel, { name: application.name })}
                disabled={busy !== null}
                onClick={() => void decide(application, "rejected")}
              >
                <X />
              </Button>
              <Button
                size="icon"
                aria-label={fill(copy.approveLabel, { name: application.name })}
                disabled={busy !== null}
                onClick={() => void decide(application, "approved")}
              >
                <Check />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 rounded-row border border-hairline bg-surface p-4 text-[15px] text-ink-secondary">{copy.noNewApplications}</p>
      )}
    </section>
  );
}
