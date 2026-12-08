// Playwright is a devDependency (npm ci installs it). Browsers come from
// `npx playwright install chromium` or PLAYWRIGHT_BROWSERS_PATH.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const { exitUnlessLocal } = require('../lib/local-only.cjs');
const BASE = 'http://localhost:3000';
// The browser checks sign up, apply, approve and check in through the app, so
// the app under test must talk to the local stack: refuse when the address in
// the environment or in the env files the app reads is anything else.
(function refuseHostedApp() {
  const root = path.resolve(__dirname, '../..');
  const urls = [process.env.NEXT_PUBLIC_SUPABASE_URL];
  for (const file of ['.env.production.local', '.env.local', '.env.production', '.env']) {
    const full = path.join(root, file);
    if (!fs.existsSync(full)) continue;
    const match = fs.readFileSync(full, 'utf8').match(/^NEXT_PUBLIC_SUPABASE_URL=\s*"?([^"\n]*)"?\s*$/m);
    if (match) urls.push(match[1]);
  }
  for (const url of urls.filter(Boolean)) exitUnlessLocal(url);
  exitUnlessLocal(BASE);
})();
const { demoPassword } = require('../lib/demo-password.cjs');
// The shared local demo password, read from docs/DEMO.md or DEMO_PASSWORD.
const PASSWORD = demoPassword();
async function newContext(browser, { width = 390, height = 844, locale = 'ru', tz = 'Europe/Berlin' } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, timezoneId: tz });
  await ctx.addCookies([{ name: 'qamqor-language', value: locale, url: BASE }]);
  return ctx;
}
async function login(page, email) {
  await page.goto(BASE + '/auth/login', { waitUntil: 'networkidle' });
  await page.fill('input[type=email]', email);
  await page.fill('input[type=password]', PASSWORD);
  await Promise.all([page.waitForURL(u => !u.pathname.startsWith('/auth/login'), { timeout: 30000 }), page.click('button[type=submit]')]);
  await page.waitForLoadState('networkidle');
}
function collectErrors(page, list) {
  page.on('console', m => { if (m.type() === 'error') list.push(m.text()); });
  page.on('pageerror', e => list.push(String(e)));
}
async function noHorizontalScroll(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
}
module.exports = { chromium, BASE, login, newContext, collectErrors, noHorizontalScroll };
