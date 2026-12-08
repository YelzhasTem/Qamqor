"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { FlaskConical } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { standBarHiddenPaths } from "@/config/stand";
import { cn } from "@/lib/utils";

/**
 * The slim demo bar at the top of every page of the stand (rendered only in
 * stand mode, see src/config/stand.ts). It sits in the normal flow, so it
 * scrolls away and never covers a tab bar or a sticky action bar. The fixed
 * side rails of the app shells start below it: --stand-bar-h is the part of
 * the bar still on screen.
 */
export function StandBar() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  const hidden = standBarHiddenPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));

  useEffect(() => {
    const root = document.documentElement;
    const bar = ref.current;
    if (hidden || !bar) {
      root.style.removeProperty("--stand-bar-h");
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      root.style.setProperty("--stand-bar-h", `${Math.max(0, bar.offsetHeight - window.scrollY)}px`);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    const observer = new ResizeObserver(schedule);
    observer.observe(bar);
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
      root.style.removeProperty("--stand-bar-h");
    };
  }, [hidden]);

  if (hidden) return null;
  return (
    <div ref={ref} role="note" aria-label={t.stand.barLabel} data-stand-bar="" className="relative z-40 border-b border-waiting-foreground/20 bg-waiting text-waiting-foreground">
      <p className="mx-auto flex max-w-[1200px] items-start justify-center gap-2 px-4 py-2 text-[13px] leading-[18px] font-semibold sm:px-6">
        <FlaskConical aria-hidden="true" className="mt-px size-4 shrink-0" />
        <span>{t.stand.bar}</span>
      </p>
    </div>
  );
}

/** A notice inside a page of the stand (sign-up form, /privacy). */
export function StandNotice({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p role="note" data-stand-notice="" className={cn("flex items-start gap-2.5 rounded-row bg-waiting px-3.5 py-3 text-sm leading-5 font-semibold text-waiting-foreground", className)}>
      <FlaskConical aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
