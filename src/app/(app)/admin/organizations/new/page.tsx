import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { OrganizationForm } from "@/components/admin/organization-form";
import { requireRole } from "@/lib/auth";
import { getServerDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.admin.form.newTitle };
}

export default async function NewOrganizationPage() {
  await requireRole("admin");
  const { t } = await getServerDictionary();
  return (
    <div className="max-w-[720px]">
      <Link href="/admin/organizations" className="-ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-[15px] font-semibold text-ink-secondary hover:text-ink">
        <ArrowLeft aria-hidden="true" className="size-4" />{t.admin.form.back}
      </Link>
      <h1 className="mt-2 text-[28px] leading-tight font-extrabold tracking-tight">{t.admin.form.newTitle}</h1>
      <section className="mt-5 rounded-card border border-hairline bg-surface p-4 sm:p-5">
        <OrganizationForm />
      </section>
    </div>
  );
}
