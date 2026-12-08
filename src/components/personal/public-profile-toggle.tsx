"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/components/i18n/language-provider";
import { SwitchRow } from "@/components/personal/switch-row";
import { Button } from "@/components/ui/button";
import { setPublicProfileAction } from "@/lib/actions/profile";
import { errorText } from "@/lib/errors";

/** The volunteer's public profile switch, with the link and a copy button while it is on. */
export function PublicProfileToggle({ userId, initial }: { userId: string; initial: boolean }) {
  const router = useRouter();
  const { t } = useLanguage();
  const copy = t.personal.publicProfile;
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  const href = `/volunteers/${userId}`;

  async function change(next: boolean) {
    setBusy(true);
    const result = await setPublicProfileAction(next);
    setBusy(false);
    if (!result.success) {
      toast.error(errorText(result.error, t));
      return;
    }
    setOn(next);
    toast.success(next ? copy.turnedOn : copy.turnedOff);
    router.refresh();
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(new URL(href, window.location.origin).toString());
      toast.success(copy.copied);
    } catch {
      toast.error(copy.copyFailed);
    }
  }

  return (
    <div className="rounded-card border border-hairline bg-surface p-4">
      <SwitchRow id="public-profile" label={copy.label} hint={copy.hint} checked={on} onChange={(next) => void change(next)} disabled={busy} />
      {on ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild variant="secondary">
            <Link href={href}>{copy.open}<ExternalLink /></Link>
          </Button>
          <Button type="button" variant="secondary" onClick={() => void copyLink()}><Copy />{copy.copy}</Button>
        </div>
      ) : null}
    </div>
  );
}
