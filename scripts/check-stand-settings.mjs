// Unit checks of the settings the owner changes without code (section 3 of
// the stand brief): the contact address filter and the legal values. Run with
//   node --import ./scripts/lib/register-ts-paths.mjs scripts/check-stand-settings.mjs
// (part of npm run test:stand). Touches no database.
import assert from "node:assert/strict";

const { contactUrl, isRefusedContactUrl, legalValue } = await import("@/config/public-settings");

let count = 0;
function ok(label, fn) {
  fn();
  count += 1;
  console.log(`  ok  ${label}`);
}

ok("an https address is kept", () => assert.equal(contactUrl("https://example.org/pilot"), "https://example.org/pilot"));
ok("spaces around the value are ignored", () => assert.equal(contactUrl("  https://example.org/  "), "https://example.org/"));
ok("a mailto address is kept", () => assert.equal(contactUrl("mailto:pilot@example.org"), "mailto:pilot@example.org"));
ok("a mailto address with a subject is kept", () => assert.equal(contactUrl("mailto:pilot@example.org?subject=Pilot"), "mailto:pilot@example.org?subject=Pilot"));
ok("a tel address is kept", () => assert.equal(contactUrl("tel:+77001234567"), "tel:+77001234567"));
ok("empty and unset give no contact", () => {
  assert.equal(contactUrl(undefined), "");
  assert.equal(contactUrl(""), "");
  assert.equal(contactUrl("   "), "");
  assert.equal(isRefusedContactUrl(undefined), false);
});
for (const refused of ["http://example.org", "javascript:alert(1)", "ftp://example.org", "example.org", "mailto:", "mailto:nobody", "tel:abc", "data:text/html,hi", "//example.org"]) {
  ok(`refused: ${refused}`, () => {
    assert.equal(contactUrl(refused), "");
    assert.equal(isRefusedContactUrl(refused), true);
  });
}
const placeholders = { ru: "[ru]", kk: "[kk]", en: "[en]" };
ok("a legal value from the environment is used in every language", () => assert.deepEqual(legalValue(" ТОО «Пример» ", placeholders), { ru: "ТОО «Пример»", kk: "ТОО «Пример»", en: "ТОО «Пример»" }));
ok("an empty legal value keeps the placeholders", () => {
  assert.deepEqual(legalValue(undefined, placeholders), placeholders);
  assert.deepEqual(legalValue("  ", placeholders), placeholders);
});

console.log(`Stand settings checks passed (${count}).`);
