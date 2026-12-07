"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useLanguage } from "@/components/i18n/language-provider";
import { ConfirmSheet } from "@/components/shared/confirm-sheet";
import { Button } from "@/components/ui/button";
import { deleteMyAccountAction } from "@/lib/actions/profile";
import { errorText } from "@/lib/errors";

/** «Удалить аккаунт» at the very bottom of the volunteer profile, behind a Sheet. */
export function DeleteAccount() {
  const router = useRouter();
  const { t } = useLanguage();
  const copy = t.personal.deleteAccount;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    const result = await deleteMyAccountAction();
    if (!result.success) {
      setBusy(false);
      setOpen(false);
      toast.error(errorText(result.error, t));
      return;
    }
    toast.success(copy.done);
    router.replace("/");
    router.refresh();
  }

  return (
    <>
      <Button type="button" variant="link" className="min-h-11 text-negative-foreground decoration-negative-foreground/40" onClick={() => setOpen(true)} aria-haspopup="dialog">
        {copy.button}
      </Button>
      <ConfirmSheet
        open={open}
        onOpenChange={setOpen}
        title={copy.title}
        text={copy.text}
        confirmLabel={copy.confirm}
        cancelLabel={copy.keep}
        onConfirm={() => void run()}
        pending={busy}
      />
    </>
  );
}
