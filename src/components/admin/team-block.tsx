"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, UserMinus } from "lucide-react";
import { toast } from "sonner";
import { PersonAvatar } from "@/components/coordinator/person";
import { FormField } from "@/components/forms/form-field";
import { useLanguage } from "@/components/i18n/language-provider";
import { ConfirmSheet } from "@/components/shared/confirm-sheet";
import { FormMessage } from "@/components/shared/form-message";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { appointStaffAction, removeStaffAction } from "@/lib/actions/admin";
import { formatDate } from "@/lib/datetime";
import { errorText } from "@/lib/errors";
import { fill } from "@/lib/i18n/format";

export type TeamMember = { id: string; name: string; email: string; role: "head" | "coordinator"; joinedAt: string };

/** The admin's «Команда» block: the team with e-mails, «Убрать из команды», and «Назначить в команду». */
export function TeamBlock({ organizationId, team }: { organizationId: string; team: TeamMember[] }) {
  const router = useRouter();
  const { locale, t } = useLanguage();
  const copy = t.admin.team;
  const [removing, setRemoving] = useState<TeamMember | null>(null);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"head" | "coordinator">("coordinator");
  const [error, setError] = useState<string>();

  async function remove(member: TeamMember) {
    setBusy(true);
    const result = await removeStaffAction(organizationId, member.id);
    setBusy(false);
    setRemoving(null);
    if (!result.success) {
      toast.error(errorText(result.error, t));
      return;
    }
    toast.success(fill(copy.removed, { name: member.name }));
    router.refresh();
  }

  async function appoint(event: React.FormEvent) {
    event.preventDefault();
    const value = email.trim();
    if (!value) {
      setError(copy.emailRequired);
      return;
    }
    setError(undefined);
    setBusy(true);
    const result = await appointStaffAction(organizationId, { email: value, role });
    setBusy(false);
    if (!result.success) {
      setError(errorText(result.error, t));
      return;
    }
    toast.success(fill(copy.appointed, { email: value }));
    setEmail("");
    router.refresh();
  }

  return (
    <section aria-labelledby="team-title" className="rounded-card border border-hairline bg-surface p-4 sm:p-5">
      <h2 id="team-title" className="text-lg font-extrabold">{copy.title}</h2>
      {team.length ? (
        <ul className="mt-3 grid gap-2">
          {team.map((member) => (
            <li key={member.id} className="flex min-w-0 flex-wrap items-center gap-3 rounded-row border border-hairline p-3">
              <PersonAvatar name={member.name} avatarUrl={null} />
              <span className="min-w-0 flex-1 basis-48">
                <span className="block truncate font-bold">{member.name}</span>
                <span className="block truncate text-sm text-ink-secondary">{member.email}</span>
                <span className="block text-sm text-ink-secondary">{t.admin.roles[member.role]} · {fill(copy.joined, { date: formatDate(member.joinedAt, locale, "full") })}</span>
              </span>
              <Button variant="secondary" size="sm" onClick={() => setRemoving(member)} disabled={busy} aria-label={fill(copy.removeLabel, { name: member.name })}>
                <UserMinus />{copy.remove}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-[15px] text-ink-secondary">{copy.empty}</p>
      )}

      <form noValidate onSubmit={(event) => void appoint(event)} className="mt-5 grid gap-4 border-t border-hairline pt-5">
        <h3 className="font-extrabold">{copy.appoint}</h3>
        <FormField id="appoint-email" label={copy.email}>
          <Input
            id="appoint-email"
            type="email"
            inputMode="email"
            autoComplete="off"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-describedby="appoint-email-hint"
          />
          <p id="appoint-email-hint" className="text-sm leading-5 text-ink-secondary">{copy.emailHint}</p>
        </FormField>
        <SegmentedControl
          label={copy.role}
          value={role}
          options={[{ value: "head", label: t.admin.roles.head }, { value: "coordinator", label: t.admin.roles.coordinator }]}
          onChange={setRole}
          className="w-full sm:w-fit"
        />
        <FormMessage message={error} />
        <Button type="submit" disabled={busy} className="w-full sm:w-fit">
          {busy ? <Loader2 className="animate-spin" /> : null}
          {copy.appointButton}
        </Button>
      </form>

      <ConfirmSheet
        open={removing !== null}
        onOpenChange={(open) => { if (!open) setRemoving(null); }}
        title={copy.removeTitle}
        text={fill(copy.removeText, { name: removing?.name ?? "" })}
        confirmLabel={copy.remove}
        cancelLabel={copy.keep}
        onConfirm={() => { if (removing) void remove(removing); }}
        pending={busy}
      />
    </section>
  );
}
