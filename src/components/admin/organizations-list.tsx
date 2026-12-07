"use client";

import Link from "next/link";
import { Building2, ChevronRight, Plus } from "lucide-react";
import { useHoursFormat } from "@/components/coordinator/person";
import { useLanguage } from "@/components/i18n/language-provider";
import { OrganizationAvatar } from "@/components/organizations/organization-avatar";
import { OrgStatusBadge } from "@/components/admin/org-status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export type AdminOrganization = {
  id: string;
  name: string;
  logoUrl: string | null;
  status: string;
  volunteers: number;
  team: number;
  projects: number;
  hours: number;
};

/** /admin/organizations: a table from 1024px, cards on phones. */
export function OrganizationsList({ organizations }: { organizations: AdminOrganization[] }) {
  const { t } = useLanguage();
  const copy = t.admin.organizations;
  const hours = useHoursFormat();

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] leading-tight font-extrabold tracking-tight">{copy.title}</h1>
        <Button asChild><Link href="/admin/organizations/new"><Plus />{copy.create}</Link></Button>
      </div>

      {organizations.length === 0 ? (
        <EmptyState className="mt-5" icon={Building2} title={copy.empty} description={copy.emptyHint} />
      ) : (
        <>
          <div className="mt-5 hidden overflow-hidden rounded-card border border-hairline bg-surface lg:block">
            <table className="w-full border-collapse text-left text-[15px]">
              <thead className="bg-inset text-sm">
                <tr>
                  <th scope="col" className="p-3 font-bold">{copy.columns.name}</th>
                  <th scope="col" className="p-3 font-bold">{copy.columns.status}</th>
                  <th scope="col" className="p-3 text-right font-bold">{copy.columns.volunteers}</th>
                  <th scope="col" className="p-3 text-right font-bold">{copy.columns.team}</th>
                  <th scope="col" className="p-3 text-right font-bold">{copy.columns.projects}</th>
                  <th scope="col" className="p-3 text-right font-bold">{copy.columns.hours}</th>
                </tr>
              </thead>
              <tbody>
                {organizations.map((organization) => (
                  <tr key={organization.id} className="border-t border-hairline hover:bg-page">
                    <th scope="row" className="p-3 font-normal">
                      <Link href={`/admin/organizations/${organization.id}`} className="flex min-h-11 items-center gap-3 font-bold underline-offset-4 hover:underline">
                        <OrganizationAvatar name={organization.name} logoUrl={organization.logoUrl} className="size-9 text-xs" />
                        {organization.name}
                      </Link>
                    </th>
                    <td className="p-3"><OrgStatusBadge status={organization.status} /></td>
                    <td className="p-3 text-right tabular-nums">{organization.volunteers}</td>
                    <td className="p-3 text-right tabular-nums">{organization.team}</td>
                    <td className="p-3 text-right tabular-nums">{organization.projects}</td>
                    <td className="p-3 text-right tabular-nums">{hours(organization.hours)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="mt-5 grid gap-2 lg:hidden">
            {organizations.map((organization) => (
              <li key={organization.id}>
                <Link href={`/admin/organizations/${organization.id}`} className="block rounded-card border border-hairline bg-surface p-4 transition-colors hover:bg-page">
                  <span className="flex items-center gap-3">
                    <OrganizationAvatar name={organization.name} logoUrl={organization.logoUrl} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold break-words">{organization.name}</span>
                      <OrgStatusBadge status={organization.status} className="mt-1" />
                    </span>
                    <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-ink-muted" />
                  </span>
                  <span className="mt-3 grid grid-cols-2 gap-2 text-center min-[420px]:grid-cols-4">
                    {[
                      { label: copy.columns.volunteers, value: String(organization.volunteers) },
                      { label: copy.columns.team, value: String(organization.team) },
                      { label: copy.columns.projects, value: String(organization.projects) },
                      { label: copy.columns.hours, value: hours(organization.hours) },
                    ].map((item) => (
                      <span key={item.label} className="rounded-row bg-inset px-1 py-2">
                        <span className="block text-base font-extrabold">{item.value}</span>
                        <span className="block truncate text-xs text-ink-secondary">{item.label}</span>
                      </span>
                    ))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
