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
  operatorName: "[название оператора]",
  operatorContact: "[e-mail или телефон оператора]",
  dataLocation: "[страна и провайдер, где хранятся данные]",
  /** The text has not been read by a lawyer: /privacy shows a draft banner. */
  reviewedByLawyer: false,
} as const;
