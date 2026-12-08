import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProjectForm } from "@/components/forms/project-form";
import { requireStaff } from "@/lib/auth";
import { getServerDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.coordinator.form.newTitle };
}

export default async function NewProjectPage() {
  const [{ membership }, { t }] = await Promise.all([requireStaff(), getServerDictionary()]);
  const copy = t.coordinator.form;

  return (
    <div className="mx-auto max-w-[820px]">
      <Link href="/coordinator/projects" className="-ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-[15px] font-semibold text-ink-secondary hover:text-ink">
        <ArrowLeft aria-hidden="true" className="size-4" />{t.coordinator.project.back}
      </Link>
      <h1 className="mt-2 text-[28px] leading-tight font-extrabold tracking-tight sm:text-[32px]">{copy.newTitle}</h1>
      <p className="mt-2 text-[15px] leading-6 text-ink-secondary">{copy.newLead}</p>
      <div className="mt-6"><ProjectForm organizationName={membership.organization.name} /></div>
    </div>
  );
}
