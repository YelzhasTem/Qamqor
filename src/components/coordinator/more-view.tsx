"use client";

import Link from "next/link";
import { Building2, ChevronRight, FolderKanban, LogOut, UserRound, type LucideIcon } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { PersonAvatar } from "@/components/coordinator/person";
import { OrganizationAvatar } from "@/components/organizations/organization-avatar";
import { signOutAction } from "@/lib/actions/auth";
import type { StaffRole } from "@/lib/auth";

export function MoreView({
  person,
  organization,
  role,
}: {
  person: { name: string; avatarUrl: string | null };
  organization: { name: string; logoUrl: string | null };
  role: StaffRole;
}) {
  const { t } = useLanguage();
  const shell = t.coordinator.shell;
  const copy = t.coordinator.more;
  const links: { href: string; label: string; icon: LucideIcon }[] = [
    { href: "/coordinator/projects", label: shell.projects, icon: FolderKanban },
    { href: "/coordinator/organization", label: shell.organization, icon: Building2 },
    { href: "/profile", label: shell.profile, icon: UserRound },
  ];

  return (
    <div>
      <h1 className="text-[28px] leading-tight font-extrabold tracking-tight sm:text-[32px]">{copy.title}</h1>

      <div className="mt-4 flex items-center gap-3 rounded-card border border-hairline bg-surface p-4">
        <PersonAvatar name={person.name} avatarUrl={person.avatarUrl} className="size-12" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{person.name}</p>
          <p className="flex items-center gap-1.5 truncate text-sm text-ink-secondary">
            <OrganizationAvatar name={organization.name} logoUrl={organization.logoUrl} className="size-5 text-[9px]" />
            <span className="truncate">{organization.name} · {shell.role[role]}</span>
          </p>
        </div>
      </div>

      <nav aria-label={copy.title} className="mt-4">
        <ul className="overflow-hidden rounded-card border border-hairline bg-surface">
          {links.map(({ href, label, icon: Icon }) => (
            <li key={href} className="border-b border-hairline last:border-b-0">
              <Link href={href} className="flex min-h-14 items-center gap-3 px-4 text-[15px] font-semibold transition-colors hover:bg-page">
                <Icon aria-hidden="true" className="size-5 text-ink-secondary" />
                <span className="flex-1">{label}</span>
                <ChevronRight aria-hidden="true" className="size-5 text-ink-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-labelledby="more-language" className="mt-6">
        <h2 id="more-language" className="text-lg font-extrabold">{copy.language}</h2>
        <LanguageSwitcher className="mt-3" />
      </section>

      <form action={signOutAction} className="mt-6">
        <button type="submit" className="flex min-h-13 w-full items-center justify-center gap-2 rounded-button border border-control bg-surface px-4 text-[15px] font-semibold hover:bg-page">
          <LogOut aria-hidden="true" className="size-5" />{copy.signOut}
        </button>
      </form>
    </div>
  );
}
