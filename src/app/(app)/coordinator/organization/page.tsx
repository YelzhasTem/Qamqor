import type { Metadata } from "next";
import { OrganizationView } from "@/components/coordinator/organization-view";
import { requireStaff } from "@/lib/auth";
import { getServerDictionary } from "@/lib/i18n/server";
import { getPeople } from "@/lib/queries/staff";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.coordinator.organization.title };
}

/** The staff member's organization: totals and the team. Changes go through the platform admin. */
export default async function StaffOrganizationPage() {
  const { membership } = await requireStaff();
  const organization = membership.organization;
  const supabase = await createClient();
  const [{ data: summary }, { data: team }] = await Promise.all([
    supabase.rpc("organization_summary", { target_org: organization.id }),
    supabase
      .from("organization_members")
      .select("user_id, role")
      .eq("organization_id", organization.id)
      .in("role", ["head", "coordinator"]),
  ]);
  const people = await getPeople(organization.id, (team ?? []).map((row) => row.user_id));
  const totals = summary?.[0];

  return (
    <OrganizationView
      isHead={membership.role === "head"}
      organization={{ name: organization.name, summary: organization.summary, logoUrl: organization.logoUrl }}
      totals={{
        volunteers: Number(totals?.volunteers ?? 0),
        events: Number(totals?.events_held ?? 0),
        hours: Number(totals?.confirmed_hours ?? 0),
      }}
      team={(team ?? [])
        .map((row) => ({
          id: row.user_id,
          role: row.role === "head" ? ("head" as const) : ("coordinator" as const),
          name: people.get(row.user_id)?.name ?? "",
          avatarUrl: people.get(row.user_id)?.avatarUrl ?? null,
        }))
        .sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name) : a.role === "head" ? -1 : 1))}
    />
  );
}
