import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { UsersList } from "@/components/admin/users-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireRole } from "@/lib/auth";
import { fill } from "@/lib/i18n/format";
import { getServerDictionary } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.admin.users.title };
}

/** Every account with its e-mail, role, organization and coordinator roles (read-only). */
export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireRole("admin");
  const { t } = await getServerDictionary();
  const copy = t.admin.users;
  const { q } = await searchParams;
  const query = q?.trim().slice(0, 100) ?? "";
  const needle = query.toLocaleLowerCase();
  const supabase = await createClient();
  const { data } = await supabase.rpc("admin_list_users");
  const users = (data ?? []).map((row) => ({
    id: row.id,
    name: row.full_name,
    email: row.email,
    avatarUrl: row.avatar_url,
    role: row.role,
    organization: row.organization_name,
    teamRole: row.org_role === "head" ? ("head" as const) : null,
    coordinatedProjects: Number(row.coordinated_projects ?? 0),
    createdAt: row.created_at,
  }));
  const shown = needle ? users.filter((user) => [user.name, user.email].some((value) => value.toLocaleLowerCase().includes(needle))) : users;

  return (
    <div>
      <h1 className="text-[28px] leading-tight font-extrabold tracking-tight">{copy.title}</h1>
      <p className="mt-1 text-[15px] text-ink-secondary">{fill(copy.count, { count: users.length })}</p>
      <form method="get" role="search" className="mt-5 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="users-search" className="sr-only">{copy.search}</label>
        <Input id="users-search" name="q" defaultValue={query} placeholder={copy.search} className="sm:max-w-md" />
        <div className="flex gap-2">
          <Button type="submit"><Search />{copy.searchButton}</Button>
          {query ? <Button asChild variant="secondary"><Link href="/admin/users">{copy.reset}</Link></Button> : null}
        </div>
      </form>
      {query ? <p className="mt-3 text-sm text-ink-secondary" role="status">{fill(copy.found, { count: shown.length })}</p> : null}
      {shown.length ? <UsersList users={shown} /> : <p className="mt-4 rounded-card border border-hairline bg-surface p-6 text-center text-[15px] text-ink-secondary">{copy.empty}</p>}
    </div>
  );
}
