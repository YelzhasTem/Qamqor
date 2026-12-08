import type { Metadata } from "next";
import { TriangleAlert } from "lucide-react";
import { StandNotice } from "@/components/stand/stand-bar";
import { legal } from "@/config/legal";
import { standMode } from "@/config/stand";
import { formatDate } from "@/lib/datetime";
import { fill } from "@/lib/i18n/format";
import { getServerDictionary } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerDictionary();
  return { title: t.privacy.title };
}

/**
 * /privacy: what the product stores, who sees what and how to delete an
 * account. A draft until src/config/legal.ts says a lawyer has read it.
 */
export default async function PrivacyPage() {
  const { locale, t } = await getServerDictionary();
  const copy = t.privacy;
  const values = { operatorName: legal.operatorName[locale], operatorContact: legal.operatorContact[locale], dataLocation: legal.dataLocation[locale] };
  const list = (items: readonly string[]) => (
    <ul className="mt-3 grid gap-2 text-[15px] leading-6 text-ink-secondary">
      {items.map((item) => <li key={item} className="flex gap-3"><span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-ink-muted" />{item}</li>)}
    </ul>
  );
  const section = (id: string, title: string, children: React.ReactNode) => (
    <section aria-labelledby={id} className="mt-8">
      <h2 id={id} className="text-xl font-extrabold">{title}</h2>
      {children}
    </section>
  );

  return (
    <article className="mx-auto w-full max-w-[760px] px-4 py-8 sm:px-6 sm:py-12">
      {legal.reviewedByLawyer ? null : (
        <p role="note" className="mb-6 flex items-start gap-3 rounded-row border border-hairline bg-inset p-4 text-[15px] leading-6 font-semibold">
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />{copy.draftBanner}
        </p>
      )}
      {standMode ? <StandNotice className="-mt-2 mb-6">{t.stand.privacyNotice}</StandNotice> : null}
      <h1 className="text-[28px] leading-tight font-extrabold tracking-tight sm:text-[36px]">{copy.title}</h1>
      <p className="mt-2 text-sm text-ink-secondary">{fill(copy.version, { date: formatDate(legal.policyDate, locale, "full") })}</p>
      <p className="mt-4 text-[15px] leading-6">{copy.intro}</p>

      {section("privacy-operator", copy.operator.title, <p className="mt-3 text-[15px] leading-6 text-ink-secondary">{fill(copy.operator.text, values)}</p>)}
      {section("privacy-data", copy.data.title, list(copy.data.items))}
      {section("privacy-purpose", copy.purpose.title, list(copy.purpose.items))}
      {section("privacy-access", copy.access.title, (
        <>
          <p className="mt-3 text-[15px] leading-6 text-ink-secondary">{copy.access.intro}</p>
          <div className="mt-3 overflow-hidden rounded-card border border-hairline bg-surface">
            <table className="w-full border-collapse text-left text-[15px] leading-6">
              <caption className="sr-only">{copy.access.title}</caption>
              <thead className="hidden bg-inset sm:table-header-group">
                <tr>
                  <th scope="col" className="w-1/3 p-3 font-bold">{copy.access.who}</th>
                  <th scope="col" className="p-3 font-bold">{copy.access.what}</th>
                </tr>
              </thead>
              <tbody>
                {copy.access.rows.map((row) => (
                  <tr key={row.who} className="block border-t border-hairline first:border-t-0 sm:table-row sm:first:border-t">
                    <th scope="row" className="block px-3 pt-3 font-bold sm:table-cell sm:p-3 sm:align-top">{row.who}</th>
                    <td className="block px-3 pt-1 pb-3 text-ink-secondary sm:table-cell sm:p-3">{row.what}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[15px] leading-6 text-ink-secondary">{copy.access.coordinatorNote}</p>
          <p className="mt-2 text-[15px] leading-6 text-ink-secondary">{copy.access.photoNote}</p>
          <p className="mt-2 text-[15px] leading-6 text-ink-secondary">{copy.access.chatNote}</p>
        </>
      ))}
      {section("privacy-location", copy.location.title, <p className="mt-3 text-[15px] leading-6 text-ink-secondary">{fill(copy.location.text, values)}</p>)}
      {section("privacy-retention", copy.retention.title, list(copy.retention.items))}
      {section("privacy-deletion", copy.deletion.title, list(copy.deletion.items))}
      {section("privacy-contacts", copy.contacts.title, <p className="mt-3 text-[15px] leading-6 text-ink-secondary">{fill(copy.contacts.text, values)}</p>)}
    </article>
  );
}
