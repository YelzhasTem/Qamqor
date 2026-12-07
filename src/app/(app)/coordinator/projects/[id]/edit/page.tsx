import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ProjectForm } from "@/components/forms/project-form";
import { requireStaff } from "@/lib/auth";
import { getServerDictionary } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.coordinator.form.editTitle };
}

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ membership }, { t }] = await Promise.all([requireStaff(), getServerDictionary()]);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: project }, { data: whatsappGroup }] = await Promise.all([
    supabase.from("projects").select("*").eq("id", id).eq("organization_id", membership.organization.id).maybeSingle(),
    supabase.from("project_whatsapp_groups").select("whatsapp_group_url").eq("project_id", id).maybeSingle(),
  ]);
  if (!project) notFound();
  const copy = t.coordinator.form;

  return (
    <div className="mx-auto max-w-[820px]">
      <Link href={`/coordinator/projects/${project.id}`} className="-ml-1 inline-flex min-h-11 max-w-full items-center gap-1.5 px-1 text-[15px] font-semibold text-ink-secondary hover:text-ink">
        <ArrowLeft aria-hidden="true" className="size-4 shrink-0" /><span className="truncate">{project.title}</span>
      </Link>
      <h1 className="mt-2 text-[28px] leading-tight font-extrabold tracking-tight sm:text-[32px]">{copy.editTitle}</h1>
      <p className="mt-2 text-[15px] leading-6 text-ink-secondary">{copy.editLead}</p>
      <div className="mt-6">
        <ProjectForm organizationName={membership.organization.name} project={project} whatsappGroupUrl={whatsappGroup?.whatsapp_group_url ?? ""} />
      </div>
    </div>
  );
}
