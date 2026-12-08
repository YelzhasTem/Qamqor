import { legalValue } from "@/config/public-settings";

/**
 * Legal settings of the privacy policy and the consent gate.
 *
 * Bump policyVersion whenever the text of /privacy changes in a way people
 * must agree to again: every signed-in user whose stored consent_version
 * differs is sent to /consent once. Values in square brackets are placeholders
 * the owner has not given yet; the page shows them as they are. The owner sets
 * the real ones without code, in NEXT_PUBLIC_OPERATOR_NAME,
 * NEXT_PUBLIC_OPERATOR_CONTACT and NEXT_PUBLIC_DATA_LOCATION (one value for
 * every language).
 */
export const legal = {
  /**
   * The version people agree to, stored with each consent: the date of the
   * policy text and, when the text changes again on the same day, a revision
   * after a dot. "2026-12-07.2" is the text for roles by project (Part 4b).
   */
  policyVersion: "2026-12-07.2",
  /** The date of the policy text, YYYY-MM-DD, shown on /privacy. */
  policyDate: "2026-12-07",
  // Placeholders per language until the environment gives the real values.
  operatorName: legalValue(process.env.NEXT_PUBLIC_OPERATOR_NAME, { ru: "[название оператора]", kk: "[оператордың атауы]", en: "[operator name]" }),
  operatorContact: legalValue(process.env.NEXT_PUBLIC_OPERATOR_CONTACT, { ru: "[e-mail или телефон оператора]", kk: "[оператордың поштасы немесе телефоны]", en: "[operator e-mail or phone]" }),
  dataLocation: legalValue(process.env.NEXT_PUBLIC_DATA_LOCATION, { ru: "[страна и провайдер хранения]", kk: "[сақтау елі мен провайдері]", en: "[country and hosting provider]" }),
  /** The text has not been read by a lawyer: /privacy shows a draft banner. Stays false in code. */
  reviewedByLawyer: false,
} as const;
