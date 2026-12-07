"use client";

import { cn } from "@/lib/utils";

/** A labelled on/off switch: a real button with role="switch", at least 44px tall. */
export function SwitchRow({
  id,
  label,
  hint,
  checked,
  onChange,
  disabled = false,
}: {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start gap-4">
      <span className="min-w-0 flex-1">
        <span id={`${id}-label`} className="block font-bold">{label}</span>
        {hint ? <span id={`${id}-hint`} className="mt-1 block text-sm leading-5 text-ink-secondary">{hint}</span> : null}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={hint ? `${id}-hint` : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className="flex min-h-11 shrink-0 items-center rounded-full outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-100"
      >
        <span
          aria-hidden="true"
          className={cn(
            "relative inline-flex h-7 w-12 items-center rounded-full border transition-colors",
            checked ? "border-ink bg-ink" : "border-control bg-inset",
          )}
        >
          <span className={cn("absolute size-5 rounded-full bg-surface shadow transition-transform", checked ? "translate-x-6" : "translate-x-1")} />
        </span>
      </button>
    </div>
  );
}
