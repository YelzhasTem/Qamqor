"use client";

import Link from "next/link";
import { ChevronRight, FolderKanban, Plus } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatEventWhen } from "@/lib/datetime";
import { fill } from "@/lib/i18n/format";
import type { Database } from "@/types/database";

type ProjectStatus = Database["public"]["Enums"]["project_status"];

export type ProjectListItem = {
  id: string;
  title: string;
  status: ProjectStatus;
  startDate: string;
  endDate: string;
  pending: number;
  taken: number;
  capacity: number;
  /** Names of the project coordinators; empty when the organization coordinators run it. */
  coordinators: string[];
};

type GroupKey = "upcoming" | "drafts" | "past";

export function ProjectsListView({ groups }: { groups: { key: GroupKey; items: ProjectListItem[] }[] }) {
  const { locale, t } = useLanguage();
  const copy = t.coordinator.projects;
  const roles = t.roles.list;
  const coordinatorsLine = (item: ProjectListItem) => (item.coordinators.length ? fill(roles.coordinators, { names: item.coordinators.join(", ") }) : roles.none);
  const empty = groups.every((group) => group.items.length === 0);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] leading-tight font-extrabold tracking-tight sm:text-[32px]">{copy.title}</h1>
        <Button asChild>
          <Link href="/coordinator/projects/new"><Plus />{t.coordinator.common.createProject}</Link>
        </Button>
      </div>

      {empty ? (
        <EmptyState className="mt-6" icon={FolderKanban} title={copy.empty} action={{ label: t.coordinator.common.createProject, href: "/coordinator/projects/new" }} />
      ) : (
        groups.map((group) => (
          <section key={group.key} aria-labelledby={`projects-${group.key}`} className="mt-8">
            <h2 id={`projects-${group.key}`} className="text-lg font-extrabold">
              {copy[group.key]} <span className="font-semibold text-ink-secondary">· {group.items.length}</span>
            </h2>
            {group.items.length === 0 ? (
              <p className="mt-3 rounded-card border border-hairline bg-surface p-5 text-[15px] text-ink-secondary">{copy.emptyGroup}</p>
            ) : (
              <>
                <ul className="mt-3 grid grid-cols-1 gap-2 lg:hidden">
                  {group.items.map((item) => (
                    <li key={item.id}>
                      <Link href={`/coordinator/projects/${item.id}`} className="flex items-center gap-3 rounded-card border border-hairline bg-surface p-4 transition-colors hover:bg-page">
                        <span className="min-w-0 flex-1">
                          <span className="block font-bold text-balance">{item.title}</span>
                          <span className="mt-1 block text-sm text-ink-secondary">{formatEventWhen(item.startDate, item.endDate, locale)}</span>
                          <span className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                            <StatusBadge kind="project" status={item.status} />
                            {item.pending ? <span className="rounded-full bg-waiting px-2.5 py-1 text-xs font-semibold text-waiting-foreground">{fill(copy.newApplications, { count: item.pending })}</span> : null}
                            <span className="text-ink-secondary">{fill(copy.seats, { taken: item.taken, total: item.capacity })}</span>
                          </span>
                          <span className="mt-2 block text-sm text-ink-secondary">{coordinatorsLine(item)}</span>
                        </span>
                        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 hidden overflow-hidden rounded-card border border-hairline bg-surface lg:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{copy.columns.title}</TableHead>
                        <TableHead>{copy.columns.date}</TableHead>
                        <TableHead>{copy.columns.status}</TableHead>
                        <TableHead>{roles.column}</TableHead>
                        <TableHead className="text-right">{copy.columns.applications}</TableHead>
                        <TableHead className="text-right">{copy.columns.seats}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {group.items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="max-w-[360px]">
                            <Link href={`/coordinator/projects/${item.id}`} className="inline-flex min-h-11 items-center font-bold underline decoration-transparent underline-offset-4 hover:decoration-ink">
                              {item.title}
                            </Link>
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-ink-secondary">{formatEventWhen(item.startDate, item.endDate, locale)}</TableCell>
                          <TableCell><StatusBadge kind="project" status={item.status} /></TableCell>
                          <TableCell className="max-w-[240px] text-ink-secondary">{item.coordinators.length ? item.coordinators.join(", ") : roles.none}</TableCell>
                          <TableCell className="text-right font-semibold">{item.pending || "—"}</TableCell>
                          <TableCell className="text-right whitespace-nowrap">{item.taken} / {item.capacity}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </section>
        ))
      )}
    </div>
  );
}
