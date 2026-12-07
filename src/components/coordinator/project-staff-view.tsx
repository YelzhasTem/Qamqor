"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Ban, Phone, CalendarDays, CheckCircle2, ClipboardList, ExternalLink, Laptop, Loader2, MapPin, MoreHorizontal, Pencil, ScanLine, Send, Trash2, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/components/i18n/language-provider";
import { PersonAvatar, useHoursFormat } from "@/components/coordinator/person";
import { ProjectCoordinatorsBlock, type ProjectCoordinator } from "@/components/coordinator/project-coordinators-block";
import { ConfirmSheet } from "@/components/shared/confirm-sheet";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { correctHoursAction, setApplicationStatusAction, setHoursAction } from "@/lib/actions/applications";
import { deleteProjectAction, setProjectStatusAction } from "@/lib/actions/projects";
import { formatDate, formatEventWhen, formatTime } from "@/lib/datetime";
import { errorText } from "@/lib/errors";
import { fill, plural, translateValue } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";
import type { Database } from "@/types/database";
import type { ProjectAccess } from "@/types/roles";

type ApplicationStatus = Database["public"]["Enums"]["application_status"];
type HoursStatus = Database["public"]["Enums"]["hour_status"];
type ProjectStatus = Database["public"]["Enums"]["project_status"];

export type StaffProjectView = {
  id: string;
  title: string;
  status: ProjectStatus;
  startDate: string;
  endDate: string;
  address: string | null;
  format: string;
  city: string;
  capacity: number;
  volunteerHours: number;
  pending: number;
  hasApplications: boolean;
  checkinOpen: boolean;
};

export type StaffParticipant = {
  id: string;
  name: string;
  avatarUrl: string | null;
  status: ApplicationStatus;
  checkedInAt: string | null;
  hours: { value: number; status: HoursStatus } | null;
  /** The latest correction of confirmed hours (public.hours_corrections). */
  correction: { at: string; reason: string } | null;
  own: boolean;
  /** Only while the database allows it (public.organization_phones). */
  phone: string | null;
};

type Tab = "participants" | "hours";
type ProjectAction = "publish" | "complete" | "cancel" | "delete";

export function ProjectStaffView({
  project,
  participants,
  coordinators,
  access,
  viewerId,
  initialTab,
}: {
  project: StaffProjectView;
  participants: StaffParticipant[];
  coordinators: ProjectCoordinator[];
  /** An organization coordinator does everything; a project coordinator a part of it. */
  access: ProjectAccess;
  viewerId: string;
  initialTab: Tab;
}) {
  const { locale, t } = useLanguage();
  const copy = t.coordinator.project;
  const [tab, setTab] = useState<Tab>(initialTab);
  const byOrganization = access === "organization";

  function changeTab(next: string) {
    const value: Tab = next === "hours" ? "hours" : "participants";
    setTab(value);
    // Keep the tab in the address so a reload or a shared link opens it.
    const url = new URL(window.location.href);
    if (value === "hours") url.searchParams.set("tab", "hours");
    else url.searchParams.delete("tab");
    window.history.replaceState(window.history.state, "", url.toString());
  }

  const place = project.format === "online"
    ? t.volunteer.project.online
    : [translateValue(project.city, t.common.cities), project.address].filter(Boolean).join(", ");

  return (
    <div>
      <Link href={byOrganization ? "/coordinator/projects" : "/coordinating"} className="-ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-[15px] font-semibold text-ink-secondary hover:text-ink">
        <ArrowLeft aria-hidden="true" className="size-4" />{byOrganization ? copy.back : t.roles.coordinating.back}
      </Link>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <StatusBadge kind="project" status={project.status} />
      </div>
      <h1 className="mt-2 text-[26px] leading-tight font-extrabold tracking-tight text-balance sm:text-[32px]">{project.title}</h1>
      <ul className="mt-3 grid grid-cols-1 gap-1.5 text-[15px] text-ink-secondary">
        <li className="min-w-0 flex items-start gap-2"><CalendarDays aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{formatEventWhen(project.startDate, project.endDate, locale)}</li>
        <li className="min-w-0 flex items-start gap-2">
          {project.format === "online" ? <Laptop aria-hidden="true" className="mt-0.5 size-4 shrink-0" /> : <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}
          <span className="min-w-0">{place}</span>
        </li>
      </ul>

      {byOrganization ? <ProjectActions project={project} /> : <CoordinatorActions project={project} />}

      <ProjectCoordinatorsBlock projectId={project.id} coordinators={coordinators} canManage={byOrganization} viewerId={viewerId} />

      <Tabs value={tab} onValueChange={changeTab} className="mt-6">
        <TabsList aria-label={copy.tabsLabel} className="grid w-full grid-cols-2 sm:inline-grid sm:w-auto">
          <TabsTrigger value="participants">{copy.tabParticipants}</TabsTrigger>
          <TabsTrigger value="hours">{copy.tabHours}</TabsTrigger>
        </TabsList>
        <TabsContent value="participants">
          <ParticipantsTab project={project} participants={participants} />
        </TabsContent>
        <TabsContent value="hours">
          <HoursTab project={project} participants={participants} access={access} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/** What a project coordinator may do: no publishing, completing, cancelling or deleting. */
function CoordinatorActions({ project }: { project: StaffProjectView }) {
  const { t } = useLanguage();
  const copy = t.coordinator.project;
  return (
    <div className="mt-5 flex flex-wrap gap-2">
      <Button asChild variant={project.pending ? "default" : "secondary"}>
        <Link href={`/coordinator/applications?project=${project.id}`}>
          <ClipboardList />
          {project.pending ? fill(copy.applicationsCount, { count: project.pending }) : copy.applications}
        </Link>
      </Button>
      <Button asChild variant="secondary">
        <Link href={`/coordinator/projects/${project.id}/edit`}><Pencil />{copy.edit}</Link>
      </Button>
      <Button asChild variant="secondary">
        <Link href="/coordinator/scan"><ScanLine />{t.roles.coordinating.scan}</Link>
      </Button>
      <Button asChild variant="secondary">
        <Link href={`/projects/${project.id}`}><ExternalLink />{copy.publicPage}</Link>
      </Button>
    </div>
  );
}

function ProjectActions({ project }: { project: StaffProjectView }) {
  const router = useRouter();
  const { t } = useLanguage();
  const copy = t.coordinator.project;
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirm, setConfirm] = useState<ProjectAction | null>(null);
  const [busy, setBusy] = useState(false);

  const available: ProjectAction[] = [];
  if (project.status === "draft") available.push("publish");
  if (project.status === "published") available.push("complete", "cancel");
  if (!project.hasApplications) available.push("delete");

  const visuals: Record<ProjectAction, { label: string; icon: typeof Send; sheet: { title: string; text: string; action: string }; tone: "default" | "destructive" }> = {
    publish: { label: copy.publish, icon: Send, sheet: copy.confirmPublish, tone: "default" },
    complete: { label: copy.complete, icon: CheckCircle2, sheet: copy.confirmComplete, tone: "default" },
    cancel: { label: copy.cancelProject, icon: Ban, sheet: copy.confirmCancel, tone: "destructive" },
    delete: { label: copy.delete, icon: Trash2, sheet: copy.confirmDelete, tone: "destructive" },
  };

  async function run(action: ProjectAction) {
    setBusy(true);
    const result = action === "delete"
      ? await deleteProjectAction(project.id)
      : await setProjectStatusAction(project.id, action === "publish" ? "published" : action === "complete" ? "completed" : "cancelled");
    setBusy(false);
    setConfirm(null);
    if (!result.success) {
      toast.error(errorText(result.error, t));
      return;
    }
    toast.success(action === "publish" ? copy.published : action === "complete" ? copy.completed : action === "cancel" ? copy.cancelled : copy.deleted);
    if (action === "delete") router.push("/coordinator/projects");
    router.refresh();
  }

  const current = confirm ? visuals[confirm] : null;

  return (
    <>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button asChild variant={project.pending ? "default" : "secondary"}>
          <Link href={`/coordinator/applications?project=${project.id}`}>
            <ClipboardList />
            {project.pending ? fill(copy.applicationsCount, { count: project.pending }) : copy.applications}
          </Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href={`/coordinator/projects/${project.id}/edit`}><Pencil />{copy.edit}</Link>
        </Button>
        <Button variant="secondary" onClick={() => setMenuOpen(true)} aria-haspopup="dialog">
          <MoreHorizontal />{copy.actions}
        </Button>
      </div>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="bottom" title={copy.actions} showTitle>
          <ul className="mt-4 grid grid-cols-1 gap-2">
            <li>
              <Link href={`/projects/${project.id}`} className="flex min-h-13 items-center gap-3 rounded-row border border-hairline px-4 font-semibold hover:bg-page">
                <ExternalLink aria-hidden="true" className="size-5" />{copy.publicPage}
              </Link>
            </li>
            {available.map((action) => {
              const { label, icon: Icon, tone } = visuals[action];
              return (
                <li key={action}>
                  <button
                    type="button"
                    onClick={() => { setMenuOpen(false); setConfirm(action); }}
                    className={cn("flex min-h-13 w-full items-center gap-3 rounded-row border border-hairline px-4 text-left font-semibold hover:bg-page", tone === "destructive" && "text-negative-foreground")}
                  >
                    <Icon aria-hidden="true" className="size-5" />{label}
                  </button>
                </li>
              );
            })}
          </ul>
        </SheetContent>
      </Sheet>

      <ConfirmSheet
        open={confirm !== null}
        onOpenChange={(open) => { if (!open) setConfirm(null); }}
        title={current?.sheet.title ?? ""}
        text={current?.sheet.text ?? ""}
        confirmLabel={current?.sheet.action ?? ""}
        cancelLabel={t.coordinator.common.keep}
        onConfirm={() => { if (confirm) void run(confirm); }}
        pending={busy}
        tone={current?.tone ?? "default"}
      />
    </>
  );
}

function ParticipantsTab({ project, participants }: { project: StaffProjectView; participants: StaffParticipant[] }) {
  const router = useRouter();
  const { t } = useLanguage();
  const copy = t.coordinator.project;
  const [busyId, setBusyId] = useState<string | null>(null);
  const [unmarking, setUnmarking] = useState<StaffParticipant | null>(null);

  const done = participants.filter((row) => row.status === "attended" || row.status === "completed").length;
  const total = participants.length;

  async function change(row: StaffParticipant, status: "attended" | "approved") {
    setBusyId(row.id);
    const result = await setApplicationStatusAction([row.id], status);
    setBusyId(null);
    setUnmarking(null);
    if (!result.success) {
      toast.error(errorText(result.error, t));
      return;
    }
    toast.success(fill(status === "attended" ? copy.marked : copy.unmarked, { name: row.name }));
    router.refresh();
  }

  if (!total) {
    return <p className="rounded-card border border-hairline bg-surface p-6 text-center text-[15px] text-ink-secondary">{copy.noParticipants}</p>;
  }

  return (
    <div>
      <div className="rounded-card border border-hairline bg-surface p-4">
        <p className="text-[15px] font-semibold">{fill(copy.checkedInCount, { done, total })}</p>
        <div
          role="progressbar"
          aria-label={fill(copy.checkedInCount, { done, total })}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-inset"
        >
          <span className="block h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (done / total) * 100)}%` }} />
        </div>
      </div>

      <ul className="mt-3 grid grid-cols-1 gap-2 lg:grid-cols-2">
        {participants.map((row) => {
          const checkedIn = row.status === "attended" || row.status === "completed";
          const state = (
            <>
              {checkedIn ? <UserCheck aria-hidden="true" className="size-4 shrink-0" /> : null}
              <span className="min-w-0">
                {checkedIn
                  ? row.checkedInAt ? fill(t.coordinator.common.checkedInAt, { time: formatTime(row.checkedInAt) }) : t.statuses.application.attended
                  : t.coordinator.common.waiting}
              </span>
            </>
          );
          const stateClass = cn("items-center gap-1 text-sm", checkedIn ? "font-semibold text-positive-foreground" : "text-ink-secondary");
          return (
            // Below 640px the name has a line of its own (up to two lines); the
            // state, the call button and the mark button sit on the line under it.
            <li key={row.id} className="min-w-0 rounded-row border border-hairline bg-surface p-3 sm:flex sm:min-h-16 sm:items-center sm:gap-3">
              <div className="flex min-w-0 items-center gap-3 sm:flex-1">
                <PersonAvatar name={row.name} avatarUrl={row.avatarUrl} />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 font-bold break-words sm:line-clamp-none sm:block sm:truncate">{row.name}</span>
                  <span className={cn("mt-0.5 hidden sm:flex", stateClass)}>{state}</span>
                </span>
              </div>
              <div className="mt-2 flex min-h-11 flex-wrap items-center gap-x-2 gap-y-1 sm:mt-0 sm:shrink-0 sm:flex-nowrap">
                <span className={cn("flex min-w-0 flex-1 sm:hidden", stateClass)}>{state}</span>
                {row.phone && !row.own ? (
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="hidden text-sm font-semibold whitespace-nowrap text-ink-secondary lg:inline">{row.phone}</span>
                    <Button asChild size="icon" variant="secondary">
                      <a href={`tel:${row.phone.replace(/[^\d+]/g, "")}`} aria-label={fill(t.personal.phone.call, { name: row.name })}><Phone /></a>
                    </Button>
                  </span>
                ) : null}
                {row.own ? (
                  <span className="basis-full text-sm leading-5 text-ink-secondary sm:max-w-56 sm:basis-auto">{t.roles.pages.ownApplication}</span>
                ) : row.status === "approved" && project.checkinOpen ? (
                  <Button size="sm" className="shrink-0" onClick={() => void change(row, "attended")} disabled={busyId !== null} aria-label={fill(copy.markLabel, { name: row.name })}>
                    {busyId === row.id ? <Loader2 className="animate-spin" /> : null}
                    {copy.mark}
                  </Button>
                ) : row.status === "attended" && row.hours?.status !== "confirmed" ? (
                  <Button size="sm" variant="ghost" className="shrink-0" onClick={() => setUnmarking(row)} disabled={busyId !== null} aria-label={fill(copy.unmarkLabel, { name: row.name })}>
                    {copy.unmark}
                  </Button>
                ) : row.status === "completed" ? (
                  <StatusBadge kind="application" status="completed" />
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      <ConfirmSheet
        open={unmarking !== null}
        onOpenChange={(open) => { if (!open) setUnmarking(null); }}
        title={copy.unmarkTitle}
        text={fill(copy.unmarkText, { name: unmarking?.name ?? "" })}
        confirmLabel={copy.unmark}
        cancelLabel={t.coordinator.common.keep}
        onConfirm={() => { if (unmarking) void change(unmarking, "approved"); }}
        pending={busyId !== null}
      />
    </div>
  );
}

function HoursTab({ project, participants, access }: { project: StaffProjectView; participants: StaffParticipant[]; access: ProjectAccess }) {
  // Only an organization coordinator corrects confirmed hours (public.correct_hours).
  const isHead = access === "organization";
  const router = useRouter();
  const { locale, t } = useLanguage();
  const copy = t.coordinator.project;
  const hoursText = useHoursFormat();
  const rows = participants.filter((row) => row.status === "attended" || row.status === "completed");
  const open = rows.filter((row) => row.status === "attended" && !row.own);
  const toConfirm = open.filter((row) => row.hours?.status !== "rejected");
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(rows.map((row) => [row.id, String(row.hours?.value ?? project.volunteerHours)])),
  );
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [correcting, setCorrecting] = useState<StaffParticipant | null>(null);
  const [reasonShown, setReasonShown] = useState<string | null>(null);
  const corrections = t.personal.corrections;

  if (project.volunteerHours <= 0) {
    return <p className="rounded-card border border-hairline bg-surface p-6 text-center text-[15px] text-ink-secondary">{t.coordinator.errors.hours_not_offered}</p>;
  }
  if (!rows.length) {
    return <p className="rounded-card border border-hairline bg-surface p-6 text-center text-[15px] text-ink-secondary">{copy.noHours}</p>;
  }

  function parse(id: string) {
    const value = Number((values[id] ?? "").replace(",", "."));
    return Number.isFinite(value) && value > 0 && value <= project.volunteerHours * 2 ? value : null;
  }

  async function decide(targets: StaffParticipant[], decision: "confirm" | "reject") {
    let hours: number[] | undefined;
    if (decision === "confirm") {
      const parsed = targets.map((row) => parse(row.id));
      if (parsed.some((value) => value === null)) {
        toast.error(t.coordinator.errors.hours_out_of_range);
        return;
      }
      hours = parsed as number[];
    }
    setBusy(true);
    const result = await setHoursAction(targets.map((row) => row.id), decision, hours);
    setBusy(false);
    setConfirmOpen(false);
    if (!result.success) {
      toast.error(errorText(result.error, t));
      return;
    }
    toast.success(decision === "confirm" ? fill(copy.confirmedToast, { count: result.data?.count ?? targets.length }) : fill(copy.declinedToast, { name: targets[0]?.name ?? "" }));
    router.refresh();
  }

  return (
    <div className={cn(toConfirm.length > 0 && "pb-24 lg:pb-0")}>
      <ul className="grid grid-cols-1 gap-2">
        {rows.map((row) => {
          const editable = row.status === "attended" && !row.own;
          const inputId = `hours-${row.id}`;
          return (
            <li key={row.id} className="min-w-0 flex flex-wrap items-center gap-3 rounded-row border border-hairline bg-surface p-3">
              <PersonAvatar name={row.name} avatarUrl={row.avatarUrl} />
              <span className="min-w-0 flex-1 basis-40">
                <span className="block truncate font-bold">{row.name}</span>
                <span className="mt-1 block">
                  {row.status === "completed"
                    ? <StatusBadge kind="hours" status="confirmed" />
                    : <StatusBadge kind="hours" status={row.hours?.status === "rejected" ? "rejected" : "pending"} />}
                </span>
              </span>
              {editable ? (
                <span className="ml-auto flex items-center gap-2">
                  <label htmlFor={inputId} className="sr-only">{fill(copy.hoursField, { name: row.name })}</label>
                  <input
                    id={inputId}
                    inputMode="decimal"
                    value={values[row.id] ?? ""}
                    onChange={(event) => setValues((current) => ({ ...current, [row.id]: event.target.value }))}
                    aria-invalid={parse(row.id) === null}
                    className="h-11 w-20 rounded-control border border-control bg-surface px-3 text-center text-[15px] font-semibold aria-[invalid=true]:border-negative-foreground"
                  />
                  <span aria-hidden="true" className="text-sm text-ink-secondary">{fill(t.coordinator.common.hours, { count: "" }).trim()}</span>
                  {row.hours?.status === "rejected" ? (
                    <Button size="sm" variant="secondary" disabled={busy} onClick={() => void decide([row], "confirm")} aria-label={fill(copy.confirmOneLabel, { name: row.name })}>
                      {copy.confirmOne}
                    </Button>
                  ) : (
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => void decide([row], "reject")} aria-label={fill(copy.declineLabel, { name: row.name })}>
                      {copy.decline}
                    </Button>
                  )}
                </span>
              ) : row.status === "completed" ? (
                <span className="ml-auto flex items-center gap-2">
                  <span className="text-[15px] font-bold">{fill(t.coordinator.common.hours, { count: hoursText(row.hours?.value ?? project.volunteerHours) })}</span>
                  {isHead && !row.own ? (
                    <Button size="sm" variant="secondary" disabled={busy} onClick={() => setCorrecting(row)} aria-label={fill(corrections.fixLabel, { name: row.name })}>
                      <Pencil />{corrections.fix}
                    </Button>
                  ) : null}
                </span>
              ) : null}
              {row.correction ? (
                <div className="basis-full">
                  <button
                    type="button"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-control text-sm font-semibold text-ink-secondary underline underline-offset-4 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-expanded={reasonShown === row.id}
                    aria-controls={`correction-${row.id}`}
                    onClick={() => setReasonShown((current) => (current === row.id ? null : row.id))}
                  >
                    {fill(corrections.corrected, { date: formatDate(row.correction.at, locale) })}
                    <span className="sr-only">. {reasonShown === row.id ? corrections.hideReason : corrections.showReason}</span>
                  </button>
                  {reasonShown === row.id ? (
                    <p id={`correction-${row.id}`} className="mt-1 text-[15px] leading-6 text-ink-secondary">{fill(corrections.reasonValue, { reason: row.correction.reason })}</p>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-[15px] leading-6 text-ink-secondary">{corrections.note}</p>

      {toConfirm.length ? (
        <div
          className={cn(
            "fixed inset-x-0 bottom-[calc(4.75rem+var(--safe-bottom))] z-30 px-4 lg:static lg:mt-4 lg:px-0",
            // The volunteer shell has its rail and no tab bar from 768px.
            access === "project" && "md:bottom-6 md:left-60 md:px-6 lg:left-auto",
          )}
        >
          <div className="mx-auto max-w-[640px] lg:mx-0">
            <Button size="lg" variant="brand" className="w-full shadow-lg lg:w-auto lg:shadow-none" onClick={() => setConfirmOpen(true)} disabled={busy}>
              <CheckCircle2 />{copy.confirmAll} · {toConfirm.length}
            </Button>
          </div>
        </div>
      ) : null}

      <ConfirmSheet
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={copy.confirmAllTitle}
        text={plural(locale, toConfirm.length, copy.confirmAllText, { count: toConfirm.length })}
        confirmLabel={copy.confirmAllAction}
        cancelLabel={t.coordinator.common.keep}
        onConfirm={() => void decide(toConfirm, "confirm")}
        pending={busy}
        tone="default"
      />

      <CorrectHoursSheet
        row={correcting}
        maxHours={project.volunteerHours * 2}
        onClose={() => setCorrecting(null)}
        onDone={() => { setCorrecting(null); router.refresh(); }}
      />
    </div>
  );
}

/** An organization coordinator changes or cancels confirmed hours, always with a reason (public.correct_hours). */
function CorrectHoursSheet({ row, maxHours, onClose, onDone }: { row: StaffParticipant | null; maxHours: number; onClose: () => void; onDone: () => void }) {
  const { t } = useLanguage();
  const copy = t.personal.corrections;
  const [hours, setHours] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState<"save" | "cancel" | null>(null);
  const [touched, setTouched] = useState(false);
  const [lastId, setLastId] = useState<string | null>(null);

  if (row && row.id !== lastId) {
    setLastId(row.id);
    setHours(String(row.hours?.value ?? ""));
    setReason("");
    setTouched(false);
  }

  const parsed = Number(hours.replace(",", "."));
  const hoursValid = hours.trim() !== "" && Number.isFinite(parsed) && parsed > 0 && parsed <= maxHours;
  const reasonValid = reason.trim().length >= 5;

  async function submit(mode: "save" | "cancel") {
    if (!row) return;
    setTouched(true);
    if (!reasonValid || (mode === "save" && !hoursValid)) return;
    setBusy(mode);
    const result = await correctHoursAction(row.id, mode === "cancel" ? 0 : parsed, reason.trim());
    setBusy(null);
    if (!result.success) {
      toast.error(errorText(result.error, t));
      return;
    }
    toast.success(mode === "cancel" ? copy.cancelled : copy.saved);
    onDone();
  }

  return (
    <Sheet open={row !== null} onOpenChange={(next) => { if (!next && !busy) onClose(); }}>
      <SheetContent side="bottom" title={copy.title} showTitle>
        {row ? (
          <form
            className="mt-2 grid gap-4"
            onSubmit={(event) => { event.preventDefault(); void submit("save"); }}
            noValidate
          >
            <p className="text-[15px] leading-6 text-ink-secondary">{fill(copy.person, { name: row.name })}</p>
            <div className="grid gap-1.5">
              <Label htmlFor="correct-hours">{copy.hours}</Label>
              <Input
                id="correct-hours"
                inputMode="decimal"
                value={hours}
                onChange={(event) => setHours(event.target.value)}
                aria-invalid={touched && !hoursValid}
                aria-describedby="correct-hours-hint"
                className="max-w-32"
              />
              <p id="correct-hours-hint" className="text-sm text-ink-secondary">{fill(copy.hoursHint, { max: String(maxHours) })}</p>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="correct-reason">{copy.reason}</Label>
              <Textarea
                id="correct-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                maxLength={500}
                rows={3}
                required
                aria-invalid={touched && !reasonValid}
                aria-describedby="correct-reason-hint"
              />
              <p id="correct-reason-hint" className={cn("text-sm", touched && !reasonValid ? "font-semibold text-negative-foreground" : "text-ink-secondary")}>{copy.reasonHint}</p>
            </div>
            <div className="grid gap-2.5">
              <Button type="submit" size="lg" disabled={busy !== null}>
                {busy === "save" ? <Loader2 className="animate-spin" /> : null}{copy.save}
              </Button>
              <Button type="button" size="lg" variant="secondary" disabled={busy !== null} onClick={onClose}>{copy.notNow}</Button>
              <Button type="button" size="lg" variant="destructive" disabled={busy !== null} onClick={() => void submit("cancel")} aria-describedby="correct-cancel-hint">
                {busy === "cancel" ? <Loader2 className="animate-spin" /> : <Ban />}{copy.cancelHours}
              </Button>
              <p id="correct-cancel-hint" className="text-sm text-ink-secondary">{copy.cancelHint}</p>
            </div>
          </form>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
