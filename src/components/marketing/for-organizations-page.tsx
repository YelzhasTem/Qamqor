import Link from "next/link";
import type { StaticImageData } from "next/image";
import { ArrowRight, ClipboardList, FileBadge2, Languages, ScanLine, ShieldCheck, UserCog } from "lucide-react";
import { PhoneFrame } from "@/components/marketing/phone-frame";
import { Button } from "@/components/ui/button";
import { brand } from "@/config/brand";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";
import todayRu from "../../../docs/screenshots/part-5/product/ru/today.png";
import todayKk from "../../../docs/screenshots/part-5/product/kk/today.png";
import todayEn from "../../../docs/screenshots/part-5/product/en/today.png";
import applicationsRu from "../../../docs/screenshots/part-5/product/ru/applications.png";
import applicationsKk from "../../../docs/screenshots/part-5/product/kk/applications.png";
import applicationsEn from "../../../docs/screenshots/part-5/product/en/applications.png";
import hoursRu from "../../../docs/screenshots/part-5/product/ru/hours.png";
import hoursKk from "../../../docs/screenshots/part-5/product/kk/hours.png";
import hoursEn from "../../../docs/screenshots/part-5/product/en/hours.png";

// Real screenshots of the demo data (scripts/e2e/shots-part5.cjs, PHASE=product).
const screenshots: Record<Locale, Record<"today" | "applications" | "hours", StaticImageData>> = {
  ru: { today: todayRu, applications: applicationsRu, hours: hoursRu },
  kk: { today: todayKk, applications: applicationsKk, hours: hoursKk },
  en: { today: todayEn, applications: applicationsEn, hours: hoursEn },
};
const workIcons = [ClipboardList, ScanLine, FileBadge2, UserCog, ShieldCheck, Languages];

/** The brand button to the contact address, or the "contacts soon" line when there is none. */
function DiscussPilot({ label, noContact, className }: { label: string; noContact: string; className?: string }) {
  const href = brand.organizationsContactUrl;
  if (!href) return <p data-contact-missing="" className={cn("text-[15px] leading-6 font-semibold text-ink-secondary", className)}>{noContact}</p>;
  return (
    <Button asChild variant="brand" size="lg" className={cn("w-full sm:w-auto", className)}>
      <a href={href} target={href.startsWith("https:") ? "_blank" : undefined} rel="noreferrer">{label}<ArrowRight aria-hidden="true" /></a>
    </Button>
  );
}

export function ForOrganizationsPage({ locale, t }: { locale: Locale; t: Dictionary }) {
  const copy = t.forOrganizations;
  const shots = screenshots[locale];
  const sectionTitle = "text-[28px] leading-tight font-extrabold tracking-tight sm:text-4xl";

  return (
    <div className="overflow-x-clip">
      {/* Hero */}
      <section className="page-shell py-10 sm:py-14 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <div>
            <h1 className="text-balance text-[34px] leading-[1.08] font-extrabold tracking-[-0.03em] sm:text-5xl lg:text-[56px]">{copy.title}</h1>
            <p className="mt-5 max-w-xl text-lg leading-7 text-ink-secondary">{copy.lead}</p>
            <DiscussPilot label={copy.discuss} noContact={copy.noContact} className="mt-8" />
          </div>
          <PhoneFrame src={shots.today} alt={copy.screens.today} priority className="lg:max-w-[300px]" />
        </div>
      </section>

      {/* What already works */}
      <section aria-labelledby="works-title" className="py-12 sm:py-16">
        <div className="page-shell">
          <h2 id="works-title" className={sectionTitle}>{copy.works.title}</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {copy.works.items.map((item, index) => {
              const Icon = workIcons[index];
              return (
                <li key={item.title} className="rounded-card border border-hairline bg-surface p-5 sm:p-6">
                  <span className="flex size-11 items-center justify-center rounded-full bg-inset text-ink"><Icon aria-hidden="true" className="size-5" /></span>
                  <h3 className="mt-5 text-lg font-extrabold">{item.title}</h3>
                  <p className="mt-2 text-[15px] leading-6 text-ink-secondary">{item.text}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Screenshots */}
      <section aria-labelledby="screens-title" className="bg-inset py-12 sm:py-16">
        <div className="page-shell">
          <h2 id="screens-title" className={sectionTitle}>{copy.screens.title}</h2>
          <p className="mt-3 text-[15px] leading-6 text-ink-muted sm:text-base">{copy.screens.lead}</p>
          <div className="mt-8 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {(["applications", "hours", "today"] as const).map((key) => (
              <figure key={key} className={key === "today" ? "hidden lg:block" : undefined}>
                <PhoneFrame src={shots[key]} alt="" />
                <figcaption className="mx-auto mt-4 max-w-[260px] text-center text-[15px] leading-6 font-semibold text-ink">{copy.screens[key]}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* How the pilot works */}
      <section aria-labelledby="pilot-title" className="py-12 sm:py-16">
        <div className="page-shell">
          <h2 id="pilot-title" className={sectionTitle}>{copy.pilot.title}</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {copy.pilot.steps.map((step, index) => (
              <li key={step} className="rounded-card border border-hairline bg-surface p-5 sm:p-6">
                <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-full bg-ink text-sm font-extrabold text-white">{index + 1}</span>
                <p className="mt-4 text-[15px] leading-6 font-semibold">{step}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 max-w-2xl text-base leading-7 font-semibold">{copy.pilot.note}</p>
        </div>
      </section>

      {/* Not there yet, and data */}
      <section className="page-shell grid gap-4 pb-4 md:grid-cols-2">
        <div aria-labelledby="missing-title" role="region" className="rounded-card bg-inset p-5 sm:p-6">
          <h2 id="missing-title" className="text-xl font-extrabold">{copy.missing.title}</h2>
          <p className="mt-2 text-[15px] leading-6 text-ink-secondary">{copy.missing.text}</p>
        </div>
        <div aria-labelledby="data-title" role="region" className="rounded-card bg-inset p-5 sm:p-6">
          <h2 id="data-title" className="text-xl font-extrabold">{copy.data.title}</h2>
          <p className="mt-2 text-[15px] leading-6 text-ink-secondary">{copy.data.text}</p>
          <Link href="/privacy" className="mt-3 inline-flex min-h-11 items-center gap-1.5 font-semibold text-ink underline decoration-control underline-offset-4 hover:decoration-ink">
            {copy.data.link}<ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </section>

      {/* Call to action */}
      <section className="page-shell pt-12 sm:pt-16">
        <div className="rounded-card border border-hairline bg-surface px-6 py-10 sm:px-10 sm:py-12">
          <h2 className="max-w-2xl text-balance text-[28px] leading-tight font-extrabold tracking-tight sm:text-4xl">{copy.title}</h2>
          <p className="mt-3 max-w-xl text-[15px] leading-6 text-ink-secondary sm:text-base">{copy.pilot.note}</p>
          <DiscussPilot label={copy.discuss} noContact={copy.noContact} className="mt-7" />
        </div>
      </section>
    </div>
  );
}
