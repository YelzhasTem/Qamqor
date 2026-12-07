/**
 * Legal settings of the privacy policy and the consent gate.
 *
 * Bump policyVersion whenever the text of /privacy changes in a way people
 * must agree to again: every signed-in user whose stored consent_version
 * differs is sent to /consent once. Values in square brackets are placeholders
 * the owner has not given yet; the page shows them as they are.
 */
export const legal = {
  /** The date of the policy text, YYYY-MM-DD. Stored with each consent. */
  policyVersion: "2026-12-07",
  // Per language until the owner gives the real values (then one string each).
  operatorName: { ru: "[название оператора]", kk: "[оператордың атауы]", en: "[operator name]" },
  operatorContact: { ru: "[e-mail или телефон оператора]", kk: "[оператордың поштасы немесе телефоны]", en: "[operator e-mail or phone]" },
  dataLocation: { ru: "[страна и провайдер хранения]", kk: "[сақтау елі мен провайдері]", en: "[country and hosting provider]" },
  /** The text has not been read by a lawyer: /privacy shows a draft banner. */
  reviewedByLawyer: false,
} as const;
