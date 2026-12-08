import type { Metadata } from "next";
import { MoreView } from "@/components/coordinator/more-view";
import { requireStaff } from "@/lib/auth";
import { getServerDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.coordinator.more.title };
}

/** The phone tab «Ещё»: projects, organization, profile, language and sign-out. */
export default async function StaffMorePage() {
  const { profile, membership } = await requireStaff();
  return (
    <MoreView
      person={{ name: profile.full_name, avatarUrl: profile.avatar_url }}
      organization={{ name: membership.organization.name, logoUrl: membership.organization.logoUrl }}
      role={membership.role}
    />
  );
}
