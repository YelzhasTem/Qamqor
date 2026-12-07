import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VolunteerDetailView } from "@/components/coordinator/volunteer-detail-view";
import { requireStaff } from "@/lib/auth";
import { getServerDictionary } from "@/lib/i18n/server";
import { getPeople, getPhones } from "@/lib/queries/staff";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.coordinator.volunteers.title };
}

/**
 * One volunteer of the organization: membership date and the history of
 * applications to this organization's projects. The phone only while the
 * database allows it (public.organization_phones); never the e-mail.
 */
export default async function StaffVolunteerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { membership } = await requireStaff();
  const organizationId = membership.organization.id;
  const supabase = await createClient();

  // RLS lets staff read their organization's memberships; anyone else is not found.
  const { data: member } = await supabase
    .from("organization_members")
    .select("user_id, role, joined_at")
    .eq("organization_id", organizationId)
    .eq("user_id", id)
    .eq("role", "volunteer")
    .maybeSingle();
  if (!member) notFound();

  const [people, phones, { data: applications }, { data: hours }] = await Promise.all([
    getPeople(organizationId, [id]),
    getPhones(organizationId, [id]),
    supabase
      .from("project_applications")
      .select("id, status, applied_at, project_id, projects!inner(title, start_date, end_date, organization_id)")
      .eq("volunteer_id", id)
      .eq("projects.organization_id", organizationId)
      .order("applied_at", { ascending: false })
      .limit(200),
    supabase.from("volunteer_hours").select("project_id, hours, status").eq("volunteer_id", id).limit(500),
  ]);
  const person = people.get(id);
  const hoursByProject = new Map((hours ?? []).map((row) => [row.project_id, row]));
  const history = (applications ?? []).map((row) => {
    const hoursRow = hoursByProject.get(row.project_id);
    return {
      id: row.id,
      projectId: row.project_id,
      title: row.projects.title,
      startDate: row.projects.start_date,
      endDate: row.projects.end_date,
      status: row.status,
      hours: hoursRow ? { value: Number(hoursRow.hours), status: hoursRow.status } : null,
    };
  });

  return (
    <VolunteerDetailView
      person={{ name: person?.name ?? "", avatarUrl: person?.avatarUrl ?? null, joinedAt: member.joined_at, phone: phones.get(id) ?? null }}
      events={history.filter((row) => row.status === "attended" || row.status === "completed").length}
      confirmedHours={history.reduce((sum, row) => sum + (row.hours?.status === "confirmed" ? row.hours.value : 0), 0)}
      history={history}
    />
  );
}
