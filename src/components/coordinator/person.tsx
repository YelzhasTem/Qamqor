"use client";

import { useLanguage } from "@/components/i18n/language-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatDate } from "@/lib/datetime";
import { fill } from "@/lib/i18n/format";
import { cn, initials } from "@/lib/utils";

/** A volunteer's avatar with initials as the fallback. Decorative: the name is always next to it. */
export function PersonAvatar({ name, avatarUrl, className }: { name: string; avatarUrl: string | null; className?: string }) {
  return (
    <Avatar className={cn("size-11", className)}>
      <AvatarImage src={avatarUrl ?? undefined} alt="" />
      <AvatarFallback aria-hidden="true">{initials(name)}</AvatarFallback>
    </Avatar>
  );
}

/** Hours as people write them: "4", "4,5" (ru, kk) or "4.5" (en). */
export function useHoursFormat() {
  const { locale } = useLanguage();
  return (value: number) => new Intl.NumberFormat(locale === "en" ? "en-US" : locale === "kk" ? "kk-KZ" : "ru-RU", { maximumFractionDigits: 2 }).format(value);
}

/** "Первый раз" or "54 ч опыта", from the volunteer's confirmed hours on the platform. */
export function useExperienceNote() {
  const { t } = useLanguage();
  const hours = useHoursFormat();
  return (confirmedHours: number) => (confirmedHours > 0 ? fill(t.coordinator.common.experience, { count: hours(confirmedHours) }) : t.coordinator.common.firstTime);
}

/** "на 29 нояб." */
export function useForDate() {
  const { locale, t } = useLanguage();
  return (value: string) => fill(t.coordinator.common.forDate, { date: formatDate(value, locale, "dayMonthShort") });
}
