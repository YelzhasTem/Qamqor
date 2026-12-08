import type { Metadata } from "next";
import { VolunteersView } from "@/components/coordinator/volunteers-view";
import { requireStaff } from "@/lib/auth";
import { getServerDictionary } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

const PAGE_SIZE = 30;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.coordinator.volunteers.title };
}

/** Volunteers of the organization (public.organization_volunteers): search by name, "show more" paging. */
export default async function StaffVolunteersPage({ searchParams }: { searchParams: Promise<{ q?: string; n?: string }> }) {
  const { membership } = await requireStaff();
  const { q, n } = await searchParams;
  const search = (q ?? "").trim().slice(0, 80);
  const pages = Math.min(Math.max(Number.parseInt(n ?? "1", 10) || 1, 1), 50);
  const supabase = await createClient();
  const { data } = await supabase.rpc("organization_volunteers", {
    target_org: membership.organization.id,
    search: search || undefined,
    page_size: PAGE_SIZE * pages,
    page_offset: 0,
  });
  const rows = data ?? [];
  const total = rows.length ? Number(rows[0].total_count) : 0;

  return (
    <VolunteersView
      search={search}
      pages={pages}
      total={total}
      rows={rows.map((row) => ({
        id: row.id,
        name: row.full_name,
        avatarUrl: row.avatar_url,
        joinedAt: row.joined_at,
        events: Number(row.events_attended),
        hours: Number(row.confirmed_hours),
      }))}
    />
  );
}
