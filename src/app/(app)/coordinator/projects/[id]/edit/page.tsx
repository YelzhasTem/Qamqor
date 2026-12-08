import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ProjectForm } from "@/components/forms/project-form";
import { requireProjectAccess } from "@/lib/auth";
import { getServerDictionary } from "@/lib/i18n/server";
import { getManagedProject } from "@/lib/queries/staff";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.coordinator.form.editTitle };
}

/**
 * The project form for whoever manages the project. An organization
 * coordinator edits everything; a project coordinator six fields (the rest
 * is shown read-only, and the database refuses it anyway).
 */
export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [{ access }, { t }] = await Promise.all([requireProjectAccess(id), getServerDictionary()]);
  const supabase = await createClient();
  const [{ data: project }, { data: whatsappGroup }, managed] = await Promise.all([
    supabase.from("projects").select("*").eq("id", id).maybeSingle(),
    supabase.from("project_whatsapp_groups").select("whatsapp_group_url").eq("project_id", id).maybeSingle(),
    getManagedProject(id),
  ]);
  if (!project || !managed) notFound();
  const copy = t.coordinator.form;

  return (
    <div className="mx-auto max-w-[820px]">
      <Link href={`/coordinator/projects/${project.id}`} className="-ml-1 inline-flex min-h-11 max-w-full items-center gap-1.5 px-1 text-[15px] font-semibold text-ink-secondary hover:text-ink">
        <ArrowLeft aria-hidden="true" className="size-4 shrink-0" /><span className="truncate">{project.title}</span>
      </Link>
      <h1 className="mt-2 text-[28px] leading-tight font-extrabold tracking-tight sm:text-[32px]">{copy.editTitle}</h1>
      <p className="mt-2 text-[15px] leading-6 text-ink-secondary">{copy.editLead}</p>
      <div className="mt-6">
        <ProjectForm
          organizationName={managed.organizationName}
          project={project}
          whatsappGroupUrl={whatsappGroup?.whatsapp_group_url ?? ""}
          access={access}
          taken={managed.taken}
          approved={managed.counts.approved}
        />
      </div>
    </div>
  );
}
