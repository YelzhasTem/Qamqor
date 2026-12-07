"use client";

import { CheckCircle2, EyeOff } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { cn } from "@/lib/utils";

/** «Активна» or «Скрыта», with an icon so the status never depends on colour alone. */
export function OrgStatusBadge({ status, className }: { status: string; className?: string }) {
  const { t } = useLanguage();
  const active = status === "active";
  const Icon = active ? CheckCircle2 : EyeOff;
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full py-1 pr-2.5 pl-2 text-xs font-semibold leading-4", active ? "bg-positive text-positive-foreground" : "bg-inset text-ink-muted", className)}>
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      {active ? t.admin.status.active : t.admin.status.hidden}
    </span>
  );
}
