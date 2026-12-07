"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PersonAvatar } from "@/components/coordinator/person";
import { useLanguage } from "@/components/i18n/language-provider";
import { ConfirmSheet } from "@/components/shared/confirm-sheet";
import { Button } from "@/components/ui/button";
import { deleteVolunteerUserAction } from "@/lib/actions/admin";
import { formatDate } from "@/lib/datetime";
import { errorText } from "@/lib/errors";
import { fill } from "@/lib/i18n/format";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: "volunteer" | "coordinator" | "admin";
  organization: string | null;
  /** Organization coordinator of `organization`. */
  teamRole: "head" | null;
  /** Projects this volunteer coordinates (public.project_coordinators). */
  coordinatedProjects: number;
  createdAt: string;
};

/** /admin/users: a table from 1024px, cards on phones. Deleting a volunteer asks first. */
export function UsersList({ users }: { users: AdminUser[] }) {
  const router = useRouter();
  const { locale, t } = useLanguage();
  const copy = t.admin.users;
  const [deleting, setDeleting] = useState<AdminUser | null>(null);
  const [busy, setBusy] = useState(false);

  async function remove(user: AdminUser) {
    setBusy(true);
    const result = await deleteVolunteerUserAction(user.id);
    setBusy(false);
    setDeleting(null);
    if (!result.success) {
      toast.error(errorText(result.error, t));
      return;
    }
    toast.success(copy.deleted);
    router.refresh();
  }

  const organizationOf = (user: AdminUser) => user.organization && user.teamRole
    ? fill(copy.teamRole, { organization: user.organization, role: t.admin.roles[user.teamRole] })
    : copy.noOrganization;
  const roleOf = (user: AdminUser) => (
    <>
      {copy.roles[user.role]}
      {user.coordinatedProjects > 0 ? <span className="block text-sm text-ink-secondary">{fill(copy.coordinates, { count: user.coordinatedProjects })}</span> : null}
    </>
  );
  const action = (user: AdminUser) => user.role === "volunteer" && !user.teamRole ? (
    <Button variant="secondary" size="sm" onClick={() => setDeleting(user)} aria-label={fill(copy.deleteLabel, { name: user.name })}>
      <Trash2 />{copy.delete}
    </Button>
  ) : null;

  return (
    <>
      <div className="mt-4 hidden overflow-hidden rounded-card border border-hairline bg-surface lg:block">
        <table className="w-full border-collapse text-left text-[15px]">
          <thead className="bg-inset text-sm">
            <tr>
              <th scope="col" className="p-3 font-bold">{copy.columns.name}</th>
              <th scope="col" className="p-3 font-bold">{copy.columns.email}</th>
              <th scope="col" className="p-3 font-bold">{copy.columns.role}</th>
              <th scope="col" className="p-3 font-bold">{copy.columns.organization}</th>
              <th scope="col" className="p-3 font-bold">{copy.columns.signedUp}</th>
              <th scope="col" className="p-3 font-bold"><span className="sr-only">{copy.columns.actions}</span></th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-t border-hairline">
                <th scope="row" className="p-3 font-normal">
                  <span className="flex items-center gap-3">
                    <PersonAvatar name={user.name} avatarUrl={user.avatarUrl} className="size-9" />
                    <span className="font-bold">{user.name}</span>
                  </span>
                </th>
                <td className="p-3 break-all text-ink-secondary">{user.email}</td>
                <td className="p-3">{roleOf(user)}</td>
                <td className="p-3 text-ink-secondary">{organizationOf(user)}</td>
                <td className="p-3 whitespace-nowrap text-ink-secondary">{formatDate(user.createdAt, locale, "full")}</td>
                <td className="p-3 text-right">{action(user)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="mt-4 grid gap-2 lg:hidden">
        {users.map((user) => (
          <li key={user.id} className="rounded-card border border-hairline bg-surface p-4">
            <div className="flex items-center gap-3">
              <PersonAvatar name={user.name} avatarUrl={user.avatarUrl} />
              <div className="min-w-0">
                <p className="truncate font-bold">{user.name}</p>
                <p className="text-sm break-all text-ink-secondary">{user.email}</p>
              </div>
            </div>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              <dt className="text-ink-secondary">{copy.columns.role}</dt><dd>{roleOf(user)}</dd>
              <dt className="text-ink-secondary">{copy.columns.organization}</dt><dd className="min-w-0 break-words">{organizationOf(user)}</dd>
              <dt className="text-ink-secondary">{copy.columns.signedUp}</dt><dd>{formatDate(user.createdAt, locale, "full")}</dd>
            </dl>
            {action(user) ? <div className="mt-3">{action(user)}</div> : null}
          </li>
        ))}
      </ul>

      <ConfirmSheet
        open={deleting !== null}
        onOpenChange={(open) => { if (!open) setDeleting(null); }}
        title={copy.deleteTitle}
        text={fill(copy.deleteText, { name: deleting?.name ?? "" })}
        confirmLabel={copy.delete}
        cancelLabel={copy.keep}
        onConfirm={() => { if (deleting) void remove(deleting); }}
        pending={busy}
      />
    </>
  );
}
