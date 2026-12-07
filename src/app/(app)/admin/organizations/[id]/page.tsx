import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { OrganizationForm } from "@/components/admin/organization-form";
import { OrgStatusBadge } from "@/components/admin/org-status-badge";
import { TeamBlock } from "@/components/admin/team-block";
import { VisibilitySwitch } from "@/components/admin/visibility-switch";
import { OrganizationAvatar } from "@/components/organizations/organization-avatar";
import { requireRole } from "@/lib/auth";
import { getServerDictionary } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.admin.organizations.title };
}

/** One organization: its details, active or hidden, and its team. */
export default async function AdminOrganizationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  await requireRole("admin");
  const { t } = await getServerDictionary();
  const supabase = await createClient();
  const [{ data: organization }, { data: team }] = await Promise.all([
    supabase.from("organizations").select("id, name, slug, summary, category, city, status, logo_url").eq("id", id).maybeSingle(),
    supabase.rpc("admin_organization_team", { target_org: id }),
  ]);
  if (!organization) notFound();

  return (
    <div className="max-w-[720px]">
      <Link href="/admin/organizations" className="-ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-[15px] font-semibold text-ink-secondary hover:text-ink">
        <ArrowLeft aria-hidden="true" className="size-4" />{t.admin.form.back}
      </Link>
      <div className="mt-2 flex items-center gap-4">
        <OrganizationAvatar name={organization.name} logoUrl={organization.logo_url} className="size-14 text-base" />
        <div className="min-w-0">
          <h1 className="text-[26px] leading-tight font-extrabold tracking-tight break-words sm:text-[28px]">{organization.name}</h1>
          <OrgStatusBadge status={organization.status} className="mt-1" />
        </div>
      </div>

      <section className="mt-5 rounded-card border border-hairline bg-surface p-4 sm:p-5">
        <OrganizationForm
          key={`${organization.id}-${organization.slug}`}
          id={organization.id}
          initial={{ name: organization.name, slug: organization.slug, summary: organization.summary, category: organization.category ?? "", city: organization.city }}
        />
      </section>

      <section aria-labelledby="visibility-title" className="mt-5 rounded-card border border-hairline bg-surface p-4 sm:p-5">
        <h2 id="visibility-title" className="mb-3 text-lg font-extrabold">{t.admin.visibility.title}</h2>
        <VisibilitySwitch id={organization.id} status={organization.status === "hidden" ? "hidden" : "active"} />
      </section>

      <div className="mt-5">
        <TeamBlock
          organizationId={organization.id}
          team={(team ?? []).map((row) => ({ id: row.user_id, name: row.full_name, email: row.email, role: row.role === "head" ? "head" : "coordinator", joinedAt: row.joined_at }))}
        />
      </div>
    </div>
  );
}
