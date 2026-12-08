"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { ClipboardList, Building2, CalendarCheck, FolderKanban, LogOut, Menu, ScanLine, UsersRound } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { Logo } from "@/components/layout/logo";
import { OrganizationAvatar } from "@/components/organizations/organization-avatar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { signOutAction } from "@/lib/actions/auth";
import { plural } from "@/lib/i18n/format";
import type { StaffRole } from "@/lib/auth";
import { cn, initials } from "@/lib/utils";

export type StaffNavProps = {
  pendingCount: number;
  organization: { name: string; logoUrl: string | null };
  role: StaffRole;
  person: { name: string; avatarUrl: string | null };
};

type Key = "today" | "applications" | "scan" | "volunteers" | "more" | "projects" | "organization" | "scanner";

function isCurrent(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Pending count bubble; the number is also in the link's accessible name. */
function Badge({ count, className }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span aria-hidden="true" className={cn("inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-[11px] font-bold leading-none text-white", className)}>
      {count > 99 ? "99+" : count}
    </span>
  );
}

function useBadgeLabel(count: number) {
  const { locale, t } = useLanguage();
  return count > 0 ? plural(locale, count, t.coordinator.shell.applicationsBadge) : t.coordinator.shell.applications;
}

const tabs: { key: Key; href: string; icon: LucideIcon; also?: string[] }[] = [
  { key: "today", href: "/cabinet", icon: CalendarCheck },
  { key: "applications", href: "/coordinator/applications", icon: ClipboardList },
  { key: "scan", href: "/coordinator/scan", icon: ScanLine },
  { key: "volunteers", href: "/coordinator/volunteers", icon: UsersRound },
  { key: "more", href: "/coordinator/more", icon: Menu, also: ["/coordinator/projects", "/coordinator/organization", "/profile"] },
];

/** Bottom tab bar for phones and tablets (hidden from 1024px). */
export function StaffTabBar({ pendingCount }: Pick<StaffNavProps, "pendingCount">) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const labels = t.coordinator.shell;
  const badgeLabel = useBadgeLabel(pendingCount);
  return (
    <nav aria-label={labels.navLabel} className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-surface pb-[var(--safe-bottom)] lg:hidden">
      <ul className="mx-auto grid max-w-[640px] grid-cols-5">
        {tabs.map(({ key, href, icon: Icon, also }) => {
          const current = isCurrent(pathname, href) || (also ?? []).some((path) => isCurrent(pathname, path));
          if (key === "scan") {
            return (
              <li key={key} className="flex items-center justify-center py-1.5">
                <Link
                  href={href}
                  aria-label={labels.scan}
                  className="flex size-[52px] items-center justify-center rounded-[16px] bg-brand text-brand-foreground transition-colors hover:bg-brand-hover"
                >
                  <Icon aria-hidden="true" className="size-6" />
                </Link>
              </li>
            );
          }
          return (
            <li key={key}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                aria-label={key === "applications" ? badgeLabel : undefined}
                className={cn(
                  "relative flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[11px] leading-tight transition-colors",
                  current ? "font-bold text-ink" : "font-medium text-ink-secondary hover:text-ink",
                )}
              >
                <span className="relative">
                  <Icon aria-hidden="true" className="size-6" strokeWidth={current ? 2.4 : 2} />
                  {key === "applications" ? <Badge count={pendingCount} className="absolute -top-1.5 left-4" /> : null}
                </span>
                <span className="max-w-full truncate">{labels[key as "today" | "applications" | "volunteers" | "more"]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

const sidebarLinks: { key: Key; href: string; icon: LucideIcon }[] = [
  { key: "today", href: "/cabinet", icon: CalendarCheck },
  { key: "applications", href: "/coordinator/applications", icon: ClipboardList },
  { key: "projects", href: "/coordinator/projects", icon: FolderKanban },
  { key: "volunteers", href: "/coordinator/volunteers", icon: UsersRound },
  { key: "scanner", href: "/coordinator/scan", icon: ScanLine },
  { key: "organization", href: "/coordinator/organization", icon: Building2 },
];

/** The web cabinet's left sidebar, from 1024px. */
export function StaffSidebar({ pendingCount, organization, role, person }: StaffNavProps) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const labels = t.coordinator.shell;
  const badgeLabel = useBadgeLabel(pendingCount);
  return (
    <aside className="fixed top-[var(--stand-bar-h,0px)] bottom-0 left-0 z-30 hidden w-60 flex-col overflow-y-auto border-r border-hairline bg-surface px-4 py-5 lg:flex">
      <Logo href="/cabinet" className="px-2" />
      <div className="mt-6 flex items-center gap-3 rounded-row bg-page px-3 py-3">
        <OrganizationAvatar name={organization.name} logoUrl={organization.logoUrl} className="size-9 text-xs" />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">{organization.name}</p>
          <p className="truncate text-[13px] text-ink-secondary">{labels.role[role]}</p>
        </div>
      </div>
      <nav aria-label={labels.navLabel} className="mt-5">
        <ul className="grid gap-1">
          {sidebarLinks.map(({ key, href, icon: Icon }) => {
            const current = isCurrent(pathname, href);
            return (
              <li key={key}>
                <Link
                  href={href}
                  aria-current={current ? "page" : undefined}
                  aria-label={key === "applications" ? badgeLabel : undefined}
                  className={cn(
                    "flex min-h-12 items-center gap-3 rounded-row px-3 text-[15px] transition-colors",
                    current ? "bg-inset font-bold text-ink" : "font-medium text-ink-secondary hover:bg-page hover:text-ink",
                  )}
                >
                  {key === "scanner" ? (
                    <span className="flex size-8 items-center justify-center rounded-[10px] bg-brand text-brand-foreground"><Icon aria-hidden="true" className="size-[18px]" /></span>
                  ) : (
                    <span className="flex size-8 items-center justify-center"><Icon aria-hidden="true" className="size-5" /></span>
                  )}
                  <span className="min-w-0 flex-1 truncate">{labels[key as "today" | "applications" | "projects" | "volunteers" | "scanner" | "organization"]}</span>
                  {key === "applications" ? <Badge count={pendingCount} /> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="mt-auto grid gap-3 border-t border-hairline pt-4">
        <Link
          href="/profile"
          aria-current={isCurrent(pathname, "/profile") ? "page" : undefined}
          className={cn("flex min-h-12 items-center gap-3 rounded-row px-2 transition-colors hover:bg-page", isCurrent(pathname, "/profile") && "bg-inset")}
        >
          <Avatar className="size-9">
            <AvatarImage src={person.avatarUrl ?? undefined} alt="" />
            <AvatarFallback>{initials(person.name)}</AvatarFallback>
          </Avatar>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold">{person.name}</span>
            <span className="block text-[13px] text-ink-secondary">{labels.profile}</span>
          </span>
        </Link>
        <LanguageSwitcher className="self-start" />
        <form action={signOutAction}>
          <button type="submit" className="flex min-h-11 w-full items-center gap-3 rounded-row px-3 text-[15px] font-medium text-ink-secondary transition-colors hover:bg-page hover:text-ink">
            <LogOut aria-hidden="true" className="size-5" />
            {labels.signOut}
          </button>
        </form>
      </div>
    </aside>
  );
}
