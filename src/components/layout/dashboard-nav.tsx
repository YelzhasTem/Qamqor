"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

// The old layout serves platform admins only since Part 3: staff of an
// organization have their own shell and volunteers the volunteer shell.
const adminLinks = [
  { href: "/admin/users", label: "Пользователи", icon: ShieldCheck },
  { href: "/profile", label: "Профиль", icon: UserRound },
];

export function DashboardNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return <nav className="grid gap-1.5">{adminLinks.map(({ href, label, icon: Icon }) => {
    const active = pathname.startsWith(href);
    return <Link key={href} href={href} onClick={onNavigate} aria-current={active ? "page" : undefined} className={cn("flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition", active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-inset hover:text-foreground")}><Icon className="size-4.5" />{label}</Link>;
  })}</nav>;
}
