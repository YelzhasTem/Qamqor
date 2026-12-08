"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Search, UserMinus, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/components/i18n/language-provider";
import { PersonAvatar } from "@/components/coordinator/person";
import { ConfirmSheet } from "@/components/shared/confirm-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { assignProjectCoordinatorAction, searchAssignableVolunteersAction, unassignProjectCoordinatorAction, type AssignableVolunteer } from "@/lib/actions/coordinators";
import { errorText } from "@/lib/errors";
import { fill } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";

export type ProjectCoordinator = { id: string; name: string; avatarUrl: string | null };

/**
 * «Координаторы проекта» on the staff project page. An organization
 * coordinator assigns volunteers of the organization by name and removes them;
 * a project coordinator sees the same list read-only.
 */
export function ProjectCoordinatorsBlock({
  projectId,
  coordinators,
  canManage,
  viewerId,
}: {
  projectId: string;
  coordinators: ProjectCoordinator[];
  /** Organization coordinators assign and remove; everyone else reads. */
  canManage: boolean;
  viewerId: string;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const copy = t.roles.block;
  const [sheetOpen, setSheetOpen] = useState(false);
  const [removing, setRemoving] = useState<ProjectCoordinator | null>(null);
  const [busy, setBusy] = useState(false);

  async function remove(person: ProjectCoordinator) {
    setBusy(true);
    const result = await unassignProjectCoordinatorAction(projectId, person.id);
    setBusy(false);
    setRemoving(null);
    if (!result.success) {
      toast.error(errorText(result.error, t));
      router.refresh();
      return;
    }
    toast.success(fill(copy.removed, { name: person.name }));
    router.refresh();
  }

  return (
    <section aria-labelledby="project-coordinators-title" className="mt-6 rounded-card border border-hairline bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 id="project-coordinators-title" className="text-lg font-extrabold">{copy.title}</h2>
        {canManage ? (
          <Button variant="secondary" size="sm" onClick={() => setSheetOpen(true)} aria-haspopup="dialog">
            <UserPlus />{copy.assign}
          </Button>
        ) : null}
      </div>

      {coordinators.length ? (
        <ul className="mt-3 grid grid-cols-1 gap-2 lg:grid-cols-2">
          {coordinators.map((person) => (
            <li key={person.id} className="flex min-h-16 min-w-0 items-center gap-3 rounded-row border border-hairline p-3">
              <PersonAvatar name={person.name} avatarUrl={person.avatarUrl} />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 font-bold leading-snug break-words">{person.name}</span>
                {person.id === viewerId ? <span className="block text-sm text-ink-secondary">{copy.you}</span> : null}
              </span>
              {canManage ? (
                <Button variant="secondary" size="sm" onClick={() => setRemoving(person)} disabled={busy} aria-label={fill(copy.removeLabel, { name: person.name })}>
                  <UserMinus />{copy.remove}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[15px] leading-6 text-ink-secondary">{copy.empty}</p>
      )}

      {canManage ? (
        <>
          <AssignSheet
            open={sheetOpen}
            onOpenChange={setSheetOpen}
            projectId={projectId}
            assignedIds={coordinators.map((person) => person.id)}
          />
          <ConfirmSheet
            open={removing !== null}
            onOpenChange={(open) => { if (!open) setRemoving(null); }}
            title={copy.removeTitle}
            text={copy.removeText}
            extra={removing?.name}
            confirmLabel={copy.remove}
            cancelLabel={copy.keep}
            onConfirm={() => { if (removing) void remove(removing); }}
            pending={busy}
          />
        </>
      ) : null}
    </section>
  );
}

/** Search over the organization's volunteers; a tap assigns. */
function AssignSheet({ open, onOpenChange, projectId, assignedIds }: { open: boolean; onOpenChange: (open: boolean) => void; projectId: string; assignedIds: string[] }) {
  const router = useRouter();
  const { t } = useLanguage();
  const copy = t.roles.block;
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<AssignableVolunteer[] | null>(null);
  const [more, setMore] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [assigning, setAssigning] = useState<string | null>(null);
  const [justAssigned, setJustAssigned] = useState<string[]>([]);
  const requestRef = useRef(0);

  // Load when the sheet opens and, a moment after typing stops, on every change of the search text.
  useEffect(() => {
    if (!open) return;
    const request = ++requestRef.current;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      const result = await searchAssignableVolunteersAction(query).catch(() => ({ success: false as const, error: "unknown" }));
      if (request !== requestRef.current) return;
      setLoading(false);
      if (!result.success || !result.data) {
        setRows([]);
        setMore(null);
        return;
      }
      setRows(result.data.rows);
      setMore(result.data.total > result.data.rows.length ? result.data.rows.length : null);
    }, query ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [open, query]);

  function change(next: boolean) {
    if (assigning) return;
    if (!next) {
      setQuery("");
      setRows(null);
      setJustAssigned([]);
    }
    onOpenChange(next);
  }

  async function assign(person: AssignableVolunteer) {
    setAssigning(person.id);
    const result = await assignProjectCoordinatorAction(projectId, person.id);
    setAssigning(null);
    if (!result.success) {
      toast.error(result.error === "not_a_member" ? copy.notMember : errorText(result.error, t));
      return;
    }
    setJustAssigned((current) => [...current, person.id]);
    toast.success(fill(copy.assigned, { name: person.name }));
    router.refresh();
  }

  const taken = new Set([...assignedIds, ...justAssigned]);

  return (
    <Sheet open={open} onOpenChange={change}>
      <SheetContent side="bottom" title={copy.assign} showTitle>
        <div className="relative mt-4">
          <label htmlFor="assign-coordinator-search" className="sr-only">{copy.search}</label>
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-secondary" />
          <Input
            id="assign-coordinator-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={copy.search}
            autoComplete="off"
            className="pl-11"
          />
        </div>

        <div aria-live="polite" aria-busy={loading} className="mt-3 min-h-40">
          {rows === null ? (
            <p className="flex items-center gap-2 p-2 text-[15px] text-ink-secondary"><Loader2 aria-hidden="true" className="size-4 animate-spin" />{copy.searching}</p>
          ) : rows.length === 0 ? (
            <p className="rounded-row border border-hairline p-4 text-center text-[15px] text-ink-secondary">{query.trim() ? copy.nobody : copy.noVolunteers}</p>
          ) : (
            <ul id="assign-coordinator-results" className={cn("grid grid-cols-1 gap-2 transition-opacity", loading && "opacity-60")}>
              {rows.map((person) => {
                const already = taken.has(person.id);
                const content = (
                  <>
                    <PersonAvatar name={person.name} avatarUrl={person.avatarUrl} />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 font-bold leading-snug break-words">{person.name}</span>
                      {already ? <span className="mt-0.5 flex items-center gap-1 text-sm font-semibold text-positive-foreground"><Check aria-hidden="true" className="size-4 shrink-0" />{copy.already}</span> : null}
                    </span>
                    {assigning === person.id ? <Loader2 aria-hidden="true" className="size-5 shrink-0 animate-spin text-ink-secondary" /> : null}
                  </>
                );
                return (
                  <li key={person.id}>
                    {already ? (
                      <div className="flex min-h-16 items-center gap-3 rounded-row border border-hairline bg-page p-3">{content}</div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void assign(person)}
                        disabled={assigning !== null}
                        aria-label={fill(copy.assignLabel, { name: person.name })}
                        className="flex min-h-16 w-full items-center gap-3 rounded-row border border-hairline bg-surface p-3 text-left transition-colors hover:bg-page disabled:cursor-not-allowed"
                      >
                        {content}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {rows && more ? <p className="mt-3 text-sm text-ink-secondary">{fill(copy.refine, { count: more })}</p> : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
