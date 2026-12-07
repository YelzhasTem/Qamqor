import type { Metadata } from "next";
import Link from "next/link";
import { Info, Search, ShieldCheck, UserCog, UsersRound, X } from "lucide-react";
import { UserRoleManager } from "@/components/admin/user-role-manager";
import { StatCard } from "@/components/dashboard/stat-card";
import { RoleBadges } from "@/components/shared/role-badges";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/datetime";
import { getLocale, getServerDictionary } from "@/lib/i18n/server";
import { initials } from "@/lib/utils";
import { isCoordinatorRole } from "@/types/roles";

export const metadata: Metadata = { title: "Управление пользователями" };

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const locale = await getLocale();
  const { t } = await getServerDictionary();
  await requireRole("admin");
  const { q } = await searchParams;
  const query = q?.trim().slice(0, 100) ?? "";
  const normalizedQuery = query.toLocaleLowerCase("ru-RU");
  const supabase = await createClient();
  const { data: users, error } = await supabase.rpc("admin_list_users");
  if (error) throw new Error("Не удалось загрузить пользователей");

  const coordinators = (users ?? []).filter((user) => isCoordinatorRole(user.role)).length;
  const volunteers = (users ?? []).filter((user) => user.role === "volunteer").length;
  const filteredUsers = normalizedQuery
    ? (users ?? []).filter((user) => [user.full_name, user.email].some((value) => value.toLocaleLowerCase("ru-RU").includes(normalizedQuery)))
    : (users ?? []);

  return <div>
    <div>
      <p className="text-sm font-bold text-primary">Администрирование</p>
      <h1 className="mt-1 text-3xl font-black tracking-tight">Пользователи и роли</h1>
      <p className="mt-2 text-sm text-muted-foreground">Назначайте координаторов и удаляйте аккаунты волонтёров. Роль администратора через этот раздел не выдаётся.</p>
      <p className="mt-3 flex items-start gap-2 rounded-row bg-inset p-3 text-sm leading-5 text-ink"><Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{t.coordinator.admin.roleNotice}</p>
    </div>
    <div className="mt-7 grid gap-4 sm:grid-cols-3">
      <StatCard label="Всего пользователей" value={users?.length ?? 0} icon={UsersRound} />
      <StatCard label="Волонтёров" value={volunteers} icon={UsersRound} tone="success" />
      <StatCard label="Координаторов" value={coordinators} icon={UserCog} tone="info" />
    </div>
    <form method="get" className="mt-7 flex flex-col gap-3 rounded-2xl border bg-surface p-4 sm:flex-row sm:items-center">
      <div className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input name="q" defaultValue={query} className="pl-10" placeholder="Поиск по имени или email" aria-label="Поиск пользователей" />
      </div>
      <Button type="submit"><Search />Найти</Button>
      {query ? <Button asChild type="button" variant="outline"><Link href="/admin/users"><X />Сбросить</Link></Button> : null}
    </form>
    {query ? <p className="mt-3 text-sm text-muted-foreground">Найдено пользователей: <span className="font-bold text-foreground">{filteredUsers.length}</span></p> : null}
    <Card className="mt-7 overflow-hidden">
      <CardContent className="p-0">
        <Table>
          <TableHeader><TableRow><TableHead>Пользователь</TableHead><TableHead>Роли</TableHead><TableHead>Регистрация</TableHead><TableHead className="text-right">Действие</TableHead></TableRow></TableHeader>
          <TableBody>{filteredUsers.map((user) => <TableRow key={user.id}>
            <TableCell><div className="flex items-center gap-3"><Avatar className="size-10"><AvatarImage src={user.avatar_url ?? undefined} /><AvatarFallback>{initials(user.full_name)}</AvatarFallback></Avatar><div className="min-w-0"><p className="truncate font-bold">{user.full_name}</p><p className="mt-0.5 truncate text-xs text-muted-foreground">{user.email}</p></div></div></TableCell>
            <TableCell><RoleBadges role={user.role} /></TableCell>
            <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(user.created_at, locale, "fullShort")}</TableCell>
            <TableCell className="text-right"><UserRoleManager userId={user.id} fullName={user.full_name} role={user.role} /></TableCell>
          </TableRow>)}</TableBody>
        </Table>
        {!filteredUsers.length ? <div className="flex min-h-48 flex-col items-center justify-center p-8 text-center"><ShieldCheck className="size-10 text-primary" /><p className="mt-4 font-bold">Пользователи не найдены</p>{query ? <p className="mt-2 text-sm text-muted-foreground">Попробуйте изменить запрос или сбросить поиск.</p> : null}</div> : null}
      </CardContent>
    </Card>
  </div>;
}
