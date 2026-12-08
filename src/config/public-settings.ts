/**
 * Settings the owner changes in the hosting environment instead of in code.
 * All are public (NEXT_PUBLIC_*), so they are inlined at build time: change
 * them on Vercel and deploy again. Every variable is listed in .env.example.
 */

/**
 * A contact address for organizations, or "" when the value is empty or not
 * allowed. Only https:, mailto: and tel: addresses are accepted, so a typo or
 * a javascript: link never reaches a button.
 */
export function contactUrl(value: string | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed) return "";
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return "";
  }
  if (parsed.protocol === "https:") return parsed.hostname ? parsed.href : "";
  if (parsed.protocol === "mailto:") return /^[^@\s]+@[^@\s]+\.[^@\s]+/.test(decodeURIComponent(parsed.pathname)) ? trimmed : "";
  if (parsed.protocol === "tel:") return /^\+?[\d\s()-]{5,}$/.test(decodeURIComponent(parsed.pathname)) ? trimmed : "";
  return "";
}

/** True when a non-empty contact value was given but refused by contactUrl. */
export function isRefusedContactUrl(value: string | undefined): boolean {
  return Boolean(value?.trim()) && !contactUrl(value);
}

/**
 * A legal value from the environment, the same in every language, or the
 * per-language placeholders while the owner has not set it.
 */
export function legalValue<T extends { ru: string; kk: string; en: string }>(value: string | undefined, placeholders: T): { ru: string; kk: string; en: string } {
  const trimmed = value?.trim();
  return trimmed ? { ru: trimmed, kk: trimmed, en: trimmed } : placeholders;
}
