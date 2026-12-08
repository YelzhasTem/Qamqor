import type { Metadata } from "next";
import { ForOrganizationsPage } from "@/components/marketing/for-organizations-page";
import { getServerDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.forOrganizations.metaTitle, description: t.forOrganizations.metaDescription };
}

/** /for-organizations: what the product does for an organization today, and how a pilot runs. */
export default async function ForOrganizationsRoute() {
  const { locale, t } = await getServerDictionary();
  return <ForOrganizationsPage locale={locale} t={t} />;
}
