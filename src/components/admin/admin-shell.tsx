"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { Building2, LogOut, Menu, UsersRound } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { Logo } from "@/components/layout/logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { signOutAction } from "@/lib/actions/auth";
import { cn, initials } from "@/lib/utils";

type Person = { name: string; avatarUrl: string | null };

const links: { key: "organizations" | "users"; href: string; icon: LucideIcon }[] = [
  { key: "organizations", href: "/admin/organizations", icon: Building2 },
  { key: "users", href: "/admin/users", icon: UsersRound },
];

function isCurrent(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Destinations, the profile, the language switcher and «Выйти»: the sidebar and the phone Sheet share them. */
function Navigation({ person, onNavigate }: { person: Person; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const copy = t.admin.shell;
  const profileCurrent = isCurrent(pathname, "/profile");
  return (
    <>
      <nav aria-label={copy.navLabel} className="mt-6">
        <ul className="grid gap-1">
          {links.map(({ key, href, icon: Icon }) => {
            const current = isCurrent(pathname, href);
            return (
              <li key={key}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "flex min-h-12 items-center gap-3 rounded-row px-3 text-[15px] transition-colors",
                    current ? "bg-inset font-bold text-ink" : "font-medium text-ink-secondary hover:bg-page hover:text-ink",
                  )}
                >
                  <span className="flex size-8 items-center justify-center"><Icon aria-hidden="true" className="size-5" /></span>
                  {copy[key]}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="mt-auto grid gap-3 border-t border-hairline pt-4">
        <Link
          href="/profile"
          onClick={onNavigate}
          aria-current={profileCurrent ? "page" : undefined}
          className={cn("flex min-h-12 min-w-0 items-center gap-3 rounded-row px-2 transition-colors hover:bg-page", profileCurrent && "bg-inset")}
        >
          <Avatar className="size-9">
            <AvatarImage src={person.avatarUrl ?? undefined} alt="" />
            <AvatarFallback>{initials(person.name)}</AvatarFallback>
          </Avatar>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold">{person.name}</span>
            <span className="block text-[13px] text-ink-secondary">{copy.profile}</span>
          </span>
        </Link>
        <LanguageSwitcher className="self-start" />
        <form action={signOutAction}>
          <button type="submit" className="flex min-h-11 w-full items-center gap-3 rounded-row px-3 text-[15px] font-medium text-ink-secondary transition-colors hover:bg-page hover:text-ink">
            <LogOut aria-hidden="true" className="size-5" />
            {copy.signOut}
          </button>
        </form>
      </div>
    </>
  );
}

/**
 * Shell of the platform admin: from 1024px a sidebar with «Организации» and
 * «Пользователи», the profile, the language switcher and «Выйти»; below
 * 1024px a top bar with the same destinations in a Sheet.
 */
export function AdminShell({ person, children }: { person: Person; children: React.ReactNode }) {
  const { t } = useLanguage();
  const copy = t.admin.shell;
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-dvh bg-page lg:pl-60">
      <aside className="fixed top-[var(--stand-bar-h,0px)] bottom-0 left-0 z-30 hidden w-60 flex-col overflow-y-auto border-r border-hairline bg-surface px-4 py-5 lg:flex">
        <Logo href="/admin/organizations" className="px-2" />
        <p className="mt-6 rounded-row bg-page px-3 py-3 text-sm font-bold">{copy.role}</p>
        <Navigation person={person} />
      </aside>

      <header className="sticky top-0 z-30 flex min-h-14 items-center justify-between gap-3 border-b border-hairline bg-surface px-4 pt-[var(--safe-top)] lg:hidden">
        <Logo href="/admin/organizations" />
        <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label={copy.menu} aria-haspopup="dialog">
          <Menu />
        </Button>
      </header>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" title={copy.menu} className="flex flex-col">
          <p className="mt-2 text-sm font-bold text-ink-secondary">{copy.role}</p>
          <Navigation person={person} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <main className="mx-auto w-full max-w-[1100px] px-4 pt-5 pb-[calc(2rem+var(--safe-bottom))] md:px-6 md:pt-8 lg:px-8 lg:pt-10 lg:pb-16">
        {children}
      </main>
    </div>
  );
}
