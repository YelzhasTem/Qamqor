"use client";

import { Info } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { PersonAvatar, useHoursFormat } from "@/components/coordinator/person";
import { OrganizationAvatar } from "@/components/organizations/organization-avatar";

type TeamPerson = { id: string; name: string; avatarUrl: string | null };

export function OrganizationView({
  organization,
  totals,
  team,
}: {
  organization: { name: string; summary: string | null; logoUrl: string | null };
  totals: { volunteers: number; events: number; hours: number };
  /** Organization coordinators, read-only: only the platform admin appoints them. */
  team: TeamPerson[];
}) {
  const { t } = useLanguage();
  const copy = t.coordinator.organization;
  const hours = useHoursFormat();

  return (
    <div>
      <h1 className="sr-only">{copy.title}</h1>
      <div className="flex items-center gap-4">
        <OrganizationAvatar name={organization.name} logoUrl={organization.logoUrl} className="size-16 text-lg" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink-secondary" aria-hidden="true">{copy.title}</p>
          <p className="text-[26px] leading-tight font-extrabold tracking-tight sm:text-[32px]">{organization.name}</p>
        </div>
      </div>
      {organization.summary ? <p className="mt-4 max-w-2xl text-[15px] leading-6 text-ink-secondary">{organization.summary}</p> : null}

      <dl className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {[
          { label: copy.volunteers, value: String(totals.volunteers) },
          { label: copy.events, value: String(totals.events) },
          { label: copy.hours, value: hours(totals.hours) },
        ].map((item) => (
          <div key={item.label} className="rounded-card border border-hairline bg-surface p-4">
            <dt className="text-sm text-ink-secondary">{item.label}</dt>
            <dd className="mt-1 text-2xl font-extrabold">{item.value}</dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-8 text-lg font-extrabold">{copy.team}</h2>
      <ul className="mt-3 grid grid-cols-1 gap-2 lg:grid-cols-2">
        {team.map((person) => (
          <li key={person.id} className="min-w-0 flex min-h-16 items-center gap-3 rounded-row border border-hairline bg-surface p-3">
            <PersonAvatar name={person.name} avatarUrl={person.avatarUrl} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold">{person.name}</span>
              <span className="block text-sm text-ink-secondary">{copy.roles.head}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 max-w-2xl text-[15px] leading-6 text-ink-secondary">{t.roles.team.note}</p>

      <p className="mt-6 flex items-start gap-3 rounded-row bg-inset p-4 text-[15px] leading-6">
        <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0" />{copy.contactAdmin}
      </p>
    </div>
  );
}
