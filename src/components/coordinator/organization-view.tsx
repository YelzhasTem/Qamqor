"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Info, Loader2, UserMinus } from "lucide-react";
import { toast } from "sonner";
import { FormField } from "@/components/forms/form-field";
import { useLanguage } from "@/components/i18n/language-provider";
import { PersonAvatar, useHoursFormat } from "@/components/coordinator/person";
import { OrganizationAvatar } from "@/components/organizations/organization-avatar";
import { ConfirmSheet } from "@/components/shared/confirm-sheet";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { headAddCoordinatorAction, headRemoveCoordinatorAction } from "@/lib/actions/admin";
import { errorText } from "@/lib/errors";
import { fill } from "@/lib/i18n/format";

type TeamPerson = { id: string; role: "head" | "coordinator"; name: string; avatarUrl: string | null };

export function OrganizationView({
  organization,
  totals,
  team,
  isHead,
}: {
  organization: { name: string; summary: string | null; logoUrl: string | null };
  totals: { volunteers: number; events: number; hours: number };
  team: TeamPerson[];
  /** A head adds and removes coordinators; a coordinator sees the team read-only. */
  isHead: boolean;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const copy = t.coordinator.organization;
  const headCopy = t.admin.head;
  const hours = useHoursFormat();
  const [removing, setRemoving] = useState<TeamPerson | null>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function add(event: React.FormEvent) {
    event.preventDefault();
    const value = email.trim();
    if (!value) {
      setError(t.admin.team.emailRequired);
      return;
    }
    setError(undefined);
    setBusy(true);
    const result = await headAddCoordinatorAction(value);
    setBusy(false);
    if (!result.success) {
      setError(errorText(result.error, t));
      return;
    }
    toast.success(fill(headCopy.added, { email: value }));
    setEmail("");
    router.refresh();
  }

  async function remove(person: TeamPerson) {
    setBusy(true);
    const result = await headRemoveCoordinatorAction(person.id);
    setBusy(false);
    setRemoving(null);
    if (!result.success) {
      toast.error(errorText(result.error, t));
      return;
    }
    toast.success(fill(t.admin.team.removed, { name: person.name }));
    router.refresh();
  }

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
              <span className="block text-sm text-ink-secondary">{copy.roles[person.role]}</span>
            </span>
            {isHead && person.role === "coordinator" ? (
              <Button variant="secondary" size="sm" onClick={() => setRemoving(person)} disabled={busy} aria-label={fill(headCopy.removeLabel, { name: person.name })}>
                <UserMinus />{headCopy.remove}
              </Button>
            ) : null}
          </li>
        ))}
      </ul>

      {isHead ? (
        <form noValidate onSubmit={(event) => void add(event)} className="mt-4 grid gap-3 rounded-card border border-hairline bg-surface p-4 lg:max-w-xl">
          <h3 className="font-extrabold">{headCopy.add}</h3>
          <FormField id="add-coordinator-email" label={t.admin.team.email}>
            <Input id="add-coordinator-email" type="email" inputMode="email" autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} aria-describedby="add-coordinator-hint" />
            <p id="add-coordinator-hint" className="text-sm leading-5 text-ink-secondary">{t.admin.team.emailHint}</p>
          </FormField>
          <FormMessage message={error} />
          <Button type="submit" disabled={busy} className="w-full sm:w-fit">
            {busy ? <Loader2 className="animate-spin" /> : null}
            {headCopy.addButton}
          </Button>
        </form>
      ) : null}

      <ConfirmSheet
        open={removing !== null}
        onOpenChange={(open) => { if (!open) setRemoving(null); }}
        title={t.admin.team.removeTitle}
        text={fill(t.admin.team.removeText, { name: removing?.name ?? "" })}
        confirmLabel={headCopy.remove}
        cancelLabel={t.admin.team.keep}
        onConfirm={() => { if (removing) void remove(removing); }}
        pending={busy}
      />

      <p className="mt-6 flex items-start gap-3 rounded-row bg-inset p-4 text-[15px] leading-6">
        <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0" />{copy.contactAdmin}
      </p>
    </div>
  );
}
