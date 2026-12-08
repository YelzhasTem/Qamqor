// The content of a check-in QR code. One code per approved application
// (project_applications.checkin_code). The QR encodes a link to /checkin/{code}
// that the phone's own camera opens; the in-app scanner reads the code out of
// it and never opens or fetches the scanned URL.

/** Shape of a code: 24 or more URL-safe characters (see new_checkin_code()). */
export const CHECKIN_CODE_PATTERN = /^[A-Za-z0-9_-]{24,}$/;

/** Absolute URL encoded in the QR code: {NEXT_PUBLIC_APP_URL}/checkin/{checkin_code}. */
export function checkinUrl(code: string) {
  const base = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  return `${base}/checkin/${encodeURIComponent(code)}`;
}

/**
 * The check-in code inside scanned QR text, or null: a URL of any origin whose
 * path is /checkin/{code}, or a bare code. Anything else is ignored.
 */
export function extractCheckinCode(text: string | null | undefined): string | null {
  const value = (text ?? "").trim();
  if (!value || value.length > 2048) return null;
  if (CHECKIN_CODE_PATTERN.test(value)) return value;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const match = /^\/checkin\/([^/]+)\/?$/.exec(url.pathname);
  if (!match) return null;
  let code: string;
  try {
    code = decodeURIComponent(match[1]);
  } catch {
    return null;
  }
  return CHECKIN_CODE_PATTERN.test(code) ? code : null;
}
