"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, ChevronDown, ClipboardList, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/components/i18n/language-provider";
import { PersonAvatar, useExperienceNote } from "@/components/coordinator/person";
import { Chip } from "@/components/shared/chip";
import { ConfirmSheet } from "@/components/shared/confirm-sheet";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { setApplicationStatusAction } from "@/lib/actions/applications";
import { formatDate, formatDateTime } from "@/lib/datetime";
import { errorText } from "@/lib/errors";
import { fill, plural } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";
import type { Database } from "@/types/database";

type ApplicationStatus = Database["public"]["Enums"]["application_status"];
import type { ApplicationsFilter } from "@/lib/staff-filters";
import type { ProjectAccess } from "@/types/roles";

export type ApplicationsProject = { id: string; title: string; startDate: string; pending: number; free: number; capacity: number };
export type ApplicationsRow = { id: string; name: string; avatarUrl: string | null; experienceHours: number; appliedAt: string; status: ApplicationStatus; own: boolean };

function listUrl(projectId: string, filter: ApplicationsFilter) {
  const params = new URLSearchParams({ project: projectId });
  if (filter !== "pending") params.set("filter", filter);
  return `/coordinator/applications?${params.toString()}`;
}

/** Back to «Координирую»: a project coordinator has no staff navigation. */
function BackToCoordinating() {
  const { t } = useLanguage();
  return (
    <Link href="/coordinating" className="-ml-1 mb-2 inline-flex min-h-11 items-center gap-1.5 px-1 text-[15px] font-semibold text-ink-secondary hover:text-ink">
      <ArrowLeft aria-hidden="true" className="size-4" />{t.roles.coordinating.back}
    </Link>
  );
}

export function NoOpenProjects({ access }: { access: ProjectAccess }) {
  const { t } = useLanguage();
  return (
    <div>
      {access === "project" ? <BackToCoordinating /> : null}
      <h1 className="text-[28px] leading-tight font-extrabold tracking-tight sm:text-[32px]">{t.coordinator.applications.title}</h1>
      <EmptyState
        className="mt-6"
        icon={ClipboardList}
        title={access === "project" ? t.roles.coordinating.noOpenProjects : t.coordinator.applications.noProjectsTitle}
        action={access === "project"
          ? { label: t.roles.coordinating.notFoundAction, href: "/coordinating" }
          : { label: t.coordinator.common.createProject, href: "/coordinator/projects/new" }}
      />
    </div>
  );
}

export function ApplicationsView({
  project,
  projects,
  filter,
  counts,
  rows,
  access,
}: {
  project: ApplicationsProject;
  projects: ApplicationsProject[];
  filter: ApplicationsFilter;
  counts: Record<ApplicationsFilter, number>;
  rows: ApplicationsRow[];
  /** A project coordinator sees this page inside the volunteer shell. */
  access: ProjectAccess;
}) {
  const router = useRouter();
  const { locale, t } = useLanguage();
  const copy = t.coordinator.applications;
  const experience = useExperienceNote();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [switching, startSwitch] = useTransition();
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Only rows whose next move exists in this list can be selected: never the
  // caller's own application, and not people already checked in.
  const selectable = useMemo(() => rows.filter((row) => !row.own && (filter !== "approved" || row.status === "approved")), [rows, filter]);
  const allSelected = selectable.length > 0 && selected.length === selectable.length;
  const overCapacity = filter !== "approved" && selected.length > project.free;

  // The selected project and filter live in the URL, so a reload or a refresh
  // after an action keeps showing the same list.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("project") !== project.id) {
      url.searchParams.set("project", project.id);
      window.history.replaceState(window.history.state, "", url.toString());
    }
  }, [project.id]);

  function go(next: { project?: string; filter?: ApplicationsFilter }) {
    setSelected([]);
    startSwitch(() => router.replace(listUrl(next.project ?? project.id, next.filter ?? (next.project ? "pending" : filter)), { scroll: false }));
  }

  function toggle(id: string) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  async function apply(status: "approved" | "rejected") {
    setBusy(true);
    const result = await setApplicationStatusAction(selected, status);
    setBusy(false);
    setConfirmOpen(false);
    if (!result.success) {
      toast.error(errorText(result.error, t));
      return;
    }
    toast.success(fill(status === "approved" ? copy.approvedToast : copy.rejectedToast, { count: result.data?.count ?? selected.length }));
    setSelected([]);
    // Stay on this project and filter (the URL may not name them yet).
    router.replace(listUrl(project.id, filter), { scroll: false });
    router.refresh();
  }

  const projectLabel = `${project.title} · ${formatDate(project.startDate, locale, "dayMonthShort")}`;

  return (
    <div className={cn(selected.length > 0 && "pb-24")}>
      {access === "project" ? <BackToCoordinating /> : null}
      <h1 className="text-[28px] leading-tight font-extrabold tracking-tight sm:text-[32px]">{copy.title}</h1>

      <button
        type="button"
        onClick={() => setPickerOpen(true)}
        aria-label={fill(copy.projectPicker, { title: projectLabel })}
        className="mt-3 inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border border-control bg-surface px-4 text-[15px] font-semibold text-ink hover:bg-page"
      >
        <span className="truncate">{projectLabel}</span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
      </button>

      <Sheet open={pickerOpen} onOpenChange={setPickerOpen}>
        <SheetContent side="bottom" title={copy.projectPickerTitle} showTitle>
          <ul className="mt-4 grid grid-cols-1 gap-2">
            {projects.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/coordinator/applications?project=${item.id}`}
                  replace
                  onClick={() => { setSelected([]); setPickerOpen(false); }}
                  aria-current={item.id === project.id ? "true" : undefined}
                  className={cn("flex min-h-14 items-center gap-3 rounded-row border px-4 py-2.5 transition-colors hover:bg-page", item.id === project.id ? "border-ink" : "border-hairline")}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{item.title}</span>
                    <span className="block text-sm text-ink-secondary">{formatDateTime(item.startDate, locale, "dayMonth")}</span>
                  </span>
                  {item.pending ? <span className="shrink-0 rounded-full bg-waiting px-2.5 py-1 text-xs font-semibold text-waiting-foreground">{fill(copy.pendingCount, { count: item.pending })}</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        </SheetContent>
      </Sheet>

      <div role="group" aria-label={copy.filtersLabel} className="scroll-row -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
        {(["pending", "approved", "rejected"] as const).map((key) => (
          <Chip key={key} pressed={filter === key} onClick={() => go({ filter: key })}>
            {copy.filters[key]}
            <span className={cn("rounded-full px-1.5 text-xs", filter === key ? "bg-white/20" : "bg-inset")}>{counts[key]}</span>
          </Chip>
        ))}
      </div>

      <div className="mt-4 flex min-h-11 items-center justify-between gap-3">
        <p className="text-[15px] font-semibold">{plural(locale, project.capacity, t.coordinator.common.places, { free: project.free, total: project.capacity })}</p>
        {selectable.length ? (
          <button
            type="button"
            onClick={() => setSelected(allSelected ? [] : selectable.map((row) => row.id))}
            className="inline-flex min-h-11 items-center px-1 text-[15px] font-semibold text-ink underline decoration-control underline-offset-4 hover:decoration-ink"
          >
            {allSelected ? copy.clearSelection : copy.selectAll}
          </button>
        ) : null}
      </div>

      <div aria-busy={switching} className={cn("mt-2 transition-opacity", switching && "opacity-60")}>
        {rows.length === 0 ? (
          <p className="rounded-card border border-hairline bg-surface p-6 text-center text-[15px] text-ink-secondary">{copy.empty}</p>
        ) : (
          <>
            <ul className="grid grid-cols-1 gap-2 lg:hidden">
              {rows.map((row) => {
                const canSelect = selectable.some((item) => item.id === row.id);
                const checked = selected.includes(row.id);
                const content = (
                  <>
                    <PersonAvatar name={row.name} avatarUrl={row.avatarUrl} />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 font-bold break-words">{row.name}</span>
                      <span className="block truncate text-sm text-ink-secondary">{experience(row.experienceHours)}</span>
                      {/* Under the name, so the badge never squeezes it. */}
                      {filter === "approved" && row.status !== "approved" ? <span className="mt-1.5 block"><StatusBadge status={row.status} kind="application" /></span> : null}
                      {row.own ? <span className="mt-1 block text-sm leading-5 text-ink-secondary">{t.roles.pages.ownApplication}</span> : null}
                    </span>
                  </>
                );
                return (
                  <li key={row.id}>
                    {canSelect ? (
                      <label className={cn("flex min-h-16 cursor-pointer items-center gap-3 rounded-row border bg-surface p-3 transition-colors", checked ? "border-ink" : "border-hairline hover:bg-page")}>
                        <span className="flex size-11 shrink-0 items-center justify-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggle(row.id)}
                            aria-label={fill(copy.selectRow, { name: row.name })}
                            className="size-5 accent-[var(--ink)]"
                          />
                        </span>
                        {content}
                      </label>
                    ) : (
                      <div className="flex min-h-16 items-center gap-3 rounded-row border border-hairline bg-surface p-3 pl-[3.75rem]">{content}</div>
                    )}
                  </li>
                );
              })}
            </ul>

            <div className="hidden overflow-hidden rounded-card border border-hairline bg-surface lg:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16"><span className="sr-only">{copy.columns.select}</span></TableHead>
                    <TableHead>{copy.columns.volunteer}</TableHead>
                    <TableHead>{copy.columns.experience}</TableHead>
                    <TableHead>{copy.columns.applied}</TableHead>
                    <TableHead>{copy.columns.status}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => {
                    const canSelect = selectable.some((item) => item.id === row.id);
                    const checked = selected.includes(row.id);
                    return (
                      <TableRow key={row.id} onClick={canSelect ? () => toggle(row.id) : undefined} className={cn(canSelect && "cursor-pointer", checked && "bg-page")}>
                        <TableCell className="py-1">
                          {canSelect ? (
                            <label className="flex size-11 cursor-pointer items-center justify-center" onClick={(event) => event.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggle(row.id)}
                                aria-label={fill(copy.selectRow, { name: row.name })}
                                className="size-5 accent-[var(--ink)]"
                              />
                            </label>
                          ) : null}
                        </TableCell>
                        <TableCell>
                          <span className="flex items-center gap-3">
                            <PersonAvatar name={row.name} avatarUrl={row.avatarUrl} className="size-9" />
                            <span className="min-w-0">
                              <span className="block font-bold">{row.name}</span>
                              {row.own ? <span className="block text-sm text-ink-secondary">{t.roles.pages.ownApplication}</span> : null}
                            </span>
                          </span>
                        </TableCell>
                        <TableCell className="text-ink-secondary">{experience(row.experienceHours)}</TableCell>
                        <TableCell className="whitespace-nowrap text-ink-secondary">{formatDateTime(row.appliedAt, locale, "dayMonthShort")}</TableCell>
                        <TableCell><StatusBadge status={row.status} kind="application" /></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </div>

      {selected.length > 0 ? (
        <div
          role="region"
          aria-label={copy.bulkLabel}
          className={cn(
            "fixed inset-x-0 bottom-[calc(4rem+var(--safe-bottom))] z-30 px-3 lg:bottom-6 lg:left-60 lg:px-8",
            // The volunteer shell has its rail and no tab bar from 768px.
            access === "project" && "md:bottom-6 md:left-60 md:px-6",
          )}
        >
          <div className="mx-auto flex max-w-[640px] flex-wrap items-center gap-2 rounded-card bg-ink px-4 py-3 text-white shadow-xl lg:max-w-[1036px]">
            {/* Below 640px the counts line takes its own row above the buttons. */}
            <p aria-live="polite" className="min-w-0 basis-full text-[15px] font-semibold sm:basis-0 sm:flex-1">
              {overCapacity ? fill(copy.overCapacity, { count: selected.length, free: project.free }) : fill(copy.selected, { count: selected.length })}
            </p>
            <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
              {busy ? <Loader2 aria-hidden="true" className="size-5 animate-spin" /> : null}
              {filter === "pending" || filter === "approved" ? (
                <Button
                  variant="ghost"
                  className="text-white hover:bg-white/15"
                  disabled={busy}
                  onClick={() => (filter === "approved" ? setConfirmOpen(true) : void apply("rejected"))}
                >
                  <X />{copy.reject}
                </Button>
              ) : null}
              {filter === "pending" || filter === "rejected" ? (
                <Button className="bg-surface text-ink hover:bg-surface/90" disabled={busy || overCapacity} onClick={() => void apply("approved")}>
                  <Check />{copy.approve}
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmSheet
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={copy.confirmRejectTitle}
        text={copy.confirmRejectText}
        confirmLabel={copy.confirmRejectAction}
        cancelLabel={t.coordinator.common.cancel}
        onConfirm={() => void apply("rejected")}
        pending={busy}
      />
    </div>
  );
}
