"use client";

import { forwardRef } from "react";
import { useLanguage } from "@/components/i18n/language-provider";

/**
 * «Я согласен(на) на обработку персональных данных и принимаю политику
 * конфиденциальности», where the last words open /privacy in a new tab.
 * A real checkbox with a 44px target and an error line linked to it.
 */
export const ConsentCheckbox = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { id: string; error?: string }>(
  function ConsentCheckbox({ id, error, ...props }, ref) {
    const { t } = useLanguage();
    const copy = t.personal.consent;
    return (
      <div className="grid gap-2">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center -my-2.5 -ml-2.5">
            <input
              ref={ref}
              id={id}
              type="checkbox"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              className="size-5 cursor-pointer rounded border-control accent-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              {...props}
            />
          </span>
          <label htmlFor={id} className="text-[15px] leading-6">
            {copy.checkboxBefore}
            <a href="/privacy" target="_blank" rel="noopener" className="font-semibold underline underline-offset-4">
              {copy.checkboxLink}
              <span className="sr-only"> {copy.newTab}</span>
            </a>
          </label>
        </div>
        {error ? <p id={`${id}-error`} className="text-sm leading-5 text-negative-foreground">{error}</p> : null}
      </div>
    );
  },
);
