"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { Logo } from "@/components/layout/logo";
import { ConsentCheckbox } from "@/components/personal/consent-checkbox";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { acceptConsentAction } from "@/lib/actions/consent";
import { signOutAction } from "@/lib/actions/auth";
import { errorText } from "@/lib/errors";

/** /consent: a calm full-screen page shown once before anything that needs sign-in. */
export function ConsentScreen({ next }: { next: string }) {
  const router = useRouter();
  const { t } = useLanguage();
  const copy = t.personal.consent;
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!agreed) {
      setError(copy.required);
      return;
    }
    setError(undefined);
    setBusy(true);
    const result = await acceptConsentAction(true, next);
    if (!result.success) {
      setBusy(false);
      setError(errorText(result.error, t));
      return;
    }
    router.replace(result.data?.next ?? "/dashboard");
    router.refresh();
  }

  return (
    <div className="flex min-h-dvh flex-col px-4 pt-[calc(1.25rem+var(--safe-top))] pb-[calc(1.5rem+var(--safe-bottom))]">
      <div className="mx-auto flex w-full max-w-[560px] items-center justify-between gap-3">
        <Logo href="/" />
        <LanguageSwitcher />
      </div>
      <main className="mx-auto flex w-full max-w-[560px] flex-1 flex-col justify-center py-8">
        <span className="flex size-14 items-center justify-center rounded-full bg-inset"><ShieldCheck aria-hidden="true" className="size-7" /></span>
        <h1 className="mt-5 text-[28px] leading-tight font-extrabold tracking-tight">{copy.title}</h1>
        <ul className="mt-4 grid gap-3 text-[15px] leading-6 text-ink-secondary">
          {copy.lines.map((line) => <li key={line} className="flex gap-3"><span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-ink-muted" />{line}</li>)}
        </ul>
        <p className="mt-4">
          <Link href="/privacy" target="_blank" rel="noopener" className="inline-flex min-h-11 items-center text-[15px] font-semibold underline underline-offset-4">
            {copy.readPolicy}<span className="sr-only"> {copy.newTab}</span>
          </Link>
        </p>
        <form onSubmit={(event) => void submit(event)} noValidate className="mt-5 grid gap-5 rounded-card border border-hairline bg-surface p-4">
          <ConsentCheckbox id="consent" checked={agreed} onChange={(event) => { setAgreed(event.target.checked); if (event.target.checked) setError(undefined); }} error={error && !agreed ? error : undefined} />
          {error && agreed ? <FormMessage message={error} /> : null}
          <Button type="submit" size="lg" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : null}{copy.continue}</Button>
        </form>
        <form action={signOutAction} className="mt-4 self-center">
          <Button type="submit" variant="link" className="min-h-11">{copy.signOut}</Button>
        </form>
      </main>
    </div>
  );
}
