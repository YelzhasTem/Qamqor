import { Building2, LogOut } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/lib/actions/auth";
import { getServerDictionary } from "@/lib/i18n/server";

/** A coordinator profile without a staff membership: one calm page, no staff screens. */
export async function NoOrganization() {
  const { t } = await getServerDictionary();
  const copy = t.coordinator.noOrganization;
  return (
    <div className="flex min-h-dvh flex-col bg-page px-4 pt-[calc(1.25rem+var(--safe-top))] pb-[calc(1.5rem+var(--safe-bottom))]">
      <Logo href="/" className="self-start" />
      <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col items-center justify-center text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-inset text-ink-muted"><Building2 aria-hidden="true" className="size-8" /></span>
        <h1 className="mt-5 text-2xl leading-tight font-extrabold">{copy.title}</h1>
        <p className="mt-3 text-[15px] leading-6 text-ink-secondary">{copy.text}</p>
        <form action={signOutAction} className="mt-7 w-full max-w-xs">
          <Button type="submit" variant="secondary" size="lg" className="w-full"><LogOut />{copy.signOut}</Button>
        </form>
      </main>
    </div>
  );
}
