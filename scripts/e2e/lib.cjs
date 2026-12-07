// Playwright is a devDependency (npm ci installs it). Browsers come from
// `npx playwright install chromium` or PLAYWRIGHT_BROWSERS_PATH.
const { chromium } = require('playwright');
const BASE = 'http://localhost:3000';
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
