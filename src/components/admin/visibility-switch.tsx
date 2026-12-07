"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useLanguage } from "@/components/i18n/language-provider";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { ConfirmSheet } from "@/components/shared/confirm-sheet";
import { setOrganizationStatusAction } from "@/lib/actions/admin";
import { errorText } from "@/lib/errors";

/** «Активна» / «Скрыта». Hiding asks first in a Sheet; showing again does not. */
export function VisibilitySwitch({ id, status }: { id: string; status: "active" | "hidden" }) {
  const router = useRouter();
  const { t } = useLanguage();
  const copy = t.admin.visibility;
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  async function apply(next: "active" | "hidden") {
    setBusy(true);
    const result = await setOrganizationStatusAction(id, next);
    setBusy(false);
    setConfirm(false);
    if (!result.success) {
      toast.error(errorText(result.error, t));
      return;
    }
    toast.success(next === "hidden" ? copy.hidden : copy.shown);
    router.refresh();
  }

  return (
    <div>
      <SegmentedControl
        label={copy.title}
        value={status}
        options={[{ value: "active", label: t.admin.status.active }, { value: "hidden", label: t.admin.status.hidden }]}
        onChange={(value) => {
          if (value === status || busy) return;
          if (value === "hidden") setConfirm(true);
          else void apply("active");
        }}
      />
      <p className="mt-2 text-sm leading-5 text-ink-secondary">{copy.hint}</p>
      <ConfirmSheet
        open={confirm}
        onOpenChange={setConfirm}
        title={copy.hideTitle}
        text={copy.hideText}
        confirmLabel={copy.hide}
        cancelLabel={copy.keep}
        onConfirm={() => void apply("hidden")}
        pending={busy}
      />
    </div>
  );
}
