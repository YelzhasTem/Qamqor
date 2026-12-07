"use client";

import Link from "next/link";
import { ChevronRight, Search, UsersRound } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { PersonAvatar, useHoursFormat } from "@/components/coordinator/person";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate } from "@/lib/datetime";
import { fill, plural } from "@/lib/i18n/format";

export type VolunteerRow = { id: string; name: string; avatarUrl: string | null; joinedAt: string; events: number; hours: number };

export function VolunteersView({ search, pages, total, rows }: { search: string; pages: number; total: number; rows: VolunteerRow[] }) {
  const { locale, t } = useLanguage();
  const copy = t.coordinator.volunteers;
  const hours = useHoursFormat();
  const moreParams = new URLSearchParams();
  if (search) moreParams.set("q", search);
  moreParams.set("n", String(pages + 1));

  return (
    <div>
      <h1 className="text-[28px] leading-tight font-extrabold tracking-tight sm:text-[32px]">
        {total || search ? fill(copy.titleCount, { count: total }) : copy.title}
      </h1>

      <form role="search" action="/coordinator/volunteers" className="mt-4 flex gap-2">
        <label htmlFor="volunteer-search" className="sr-only">{t.coordinator.common.search}</label>
        <div className="relative flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-secondary" />
          <Input id="volunteer-search" name="q" type="search" defaultValue={search} placeholder={t.coordinator.common.search} className="pl-11" autoComplete="off" />
        </div>
        <Button type="submit" variant="secondary" size="lg" aria-label={t.coordinator.common.search}><Search /></Button>
      </form>

      {rows.length === 0 ? (
        search
          ? <p className="mt-6 rounded-card border border-hairline bg-surface p-6 text-center text-[15px] text-ink-secondary">{t.coordinator.common.nobodyFound}</p>
          : <EmptyState className="mt-6" icon={UsersRound} title={copy.empty} />
      ) : (
        <>
          <ul className="mt-4 grid grid-cols-1 gap-2 lg:hidden">
            {rows.map((row) => (
              <li key={row.id}>
                <Link href={`/coordinator/volunteers/${row.id}`} className="flex min-h-16 items-center gap-3 rounded-row border border-hairline bg-surface p-3 transition-colors hover:bg-page">
                  <PersonAvatar name={row.name} avatarUrl={row.avatarUrl} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{row.name}</span>
                    <span className="block truncate text-sm text-ink-secondary">
                      {plural(locale, row.events, copy.events, { count: row.events })} · {fill(copy.hours, { count: hours(row.hours) })}
                    </span>
                  </span>
                  <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-4 hidden overflow-hidden rounded-card border border-hairline bg-surface lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{copy.columns.volunteer}</TableHead>
                  <TableHead>{copy.columns.since}</TableHead>
                  <TableHead className="text-right">{copy.columns.events}</TableHead>
                  <TableHead className="text-right">{copy.columns.hours}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <Link href={`/coordinator/volunteers/${row.id}`} className="flex min-h-11 items-center gap-3 font-bold underline decoration-transparent underline-offset-4 hover:decoration-ink">
                        <PersonAvatar name={row.name} avatarUrl={row.avatarUrl} className="size-9" />{row.name}
                      </Link>
                    </TableCell>
                    <TableCell className="text-ink-secondary">{formatDate(row.joinedAt, locale, "fullShort")}</TableCell>
                    <TableCell className="text-right">{row.events}</TableCell>
                    <TableCell className="text-right font-semibold">{hours(row.hours)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {rows.length < total ? (
            <Button asChild variant="secondary" size="lg" className="mt-4 w-full sm:w-auto">
              <Link href={`/coordinator/volunteers?${moreParams.toString()}`} scroll={false}>{t.coordinator.common.showMore}</Link>
            </Button>
          ) : null}
        </>
      )}
    </div>
  );
}
