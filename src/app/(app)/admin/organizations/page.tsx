import type { Metadata } from "next";
import { OrganizationsList } from "@/components/admin/organizations-list";
import { requireRole } from "@/lib/auth";
import { getServerDictionary } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.admin.organizations.title };
}

/** Every organization with its numbers (public.admin_organizations). No data about individual people. */
export default async function AdminOrganizationsPage() {
  await requireRole("admin");
  const supabase = await createClient();
  const { data } = await supabase.rpc("admin_organizations");
  return (
    <OrganizationsList
      organizations={(data ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        logoUrl: row.logo_url,
        status: row.status,
        volunteers: Number(row.volunteers),
        team: Number(row.team_size),
        projects: Number(row.projects),
        hours: Number(row.confirmed_hours),
      }))}
    />
  );
}
