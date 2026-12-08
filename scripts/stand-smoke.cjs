// npm run stand:smoke: read-only browser checks of the demo stand.
//
//   STAND_APP_URL=https://<the site> STAND_DEMO_PASSWORD=... npm run stand:smoke
//
// The stand workflow runs it (action smoke, and at the end of
// reset-and-seed). It opens pages and signs in, and changes nothing: no
// sign-up, no application, no button that writes. Checks:
// 1. the landing loads and shows the demo bar;
// 2. a demo volunteer signs in and the feed lists projects;
// 3. an organization coordinator signs in and «Сегодня» loads;
// 4. a project coordinator signs in and «Координирую» loads;
// 5. /privacy loads.
// Rehearsed against the local app in stand mode with the local demo password.
// Never prints the password; the address is printed only as "the stand".
const { chromium } = require('playwright');

const BASE = (process.env.STAND_APP_URL || '').trim().replace(/\/+$/, '');
const PASSWORD = process.env.STAND_DEMO_PASSWORD || '';
if (!/^https?:\/\/[^/\s]+$/.test(BASE) || !PASSWORD) {
  console.error('stand:smoke needs STAND_APP_URL (the site address, like https://example.vercel.app) and STAND_DEMO_PASSWORD.');
  process.exit(1);
}
const DOMAIN = 'demo.qamqor.test';
const redact = (text) => String(text).split(PASSWORD).join('***');

let passed = 0;
const failures = [];
async function check(label, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`ok   ${label}`);
  } catch (error) {
    failures.push(label);
    console.log(`FAIL ${label}: ${redact(error instanceof Error ? error.message : error).split('\n')[0]}`);
  }
}
function expect(condition, message) {
  if (!condition) throw new Error(message);
}

async function newPage(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU' });
  await context.addCookies([{ name: 'qamqor-language', value: 'ru', url: BASE }]);
  return context.newPage();
}
async function signIn(page, email) {
  await page.goto(`${BASE}/auth/login`, { waitUntil: 'domcontentloaded' });
  await page.fill('input[type=email]', email);
  await page.fill('input[type=password]', PASSWORD);
  await Promise.all([
    page.waitForURL((url) => !url.pathname.startsWith('/auth/login'), { timeout: 30000 }),
    page.click('button[type=submit]'),
  ]);
  await page.waitForLoadState('networkidle');
  expect(!page.url().includes('/consent'), 'the account was sent to /consent: was the stand seeded with the current policy version?');
}
async function mainText(page) {
  return page.locator('main').first().innerText();
}

(async () => {
  const browser = await chromium.launch();
  try {
    await check('the landing loads and shows the demo bar', async () => {
      const page = await newPage(browser);
      const response = await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
      expect(response && response.ok(), `the landing answered ${response && response.status()}`);
      const bar = page.locator('[data-stand-bar]');
      expect((await bar.count()) === 1, 'no demo bar: is NEXT_PUBLIC_STAND_MODE=demo set on Vercel, and was the site deployed after?');
      expect((await bar.innerText()).includes('Демо-стенд'), 'the demo bar has an unexpected text');
      const robots = await page.locator('meta[name="robots"]').first().getAttribute('content');
      expect(robots && robots.includes('noindex'), 'no robots noindex meta tag');
      await page.context().close();
    });

    await check('a demo volunteer signs in and the feed lists projects', async () => {
      const page = await newPage(browser);
      await signIn(page, `volunteer02@${DOMAIN}`);
      await page.goto(`${BASE}/dashboard?tab=all`, { waitUntil: 'networkidle' });
      const cards = page.locator('main a[href^="/projects/"]');
      await cards.first().waitFor({ timeout: 20000 });
      expect((await cards.count()) >= 3, `the feed lists ${await cards.count()} projects`);
      await page.context().close();
    });

    await check('an organization coordinator signs in and «Сегодня» loads', async () => {
      const page = await newPage(browser);
      await signIn(page, `head.help@${DOMAIN}`);
      await page.goto(`${BASE}/cabinet`, { waitUntil: 'networkidle' });
      await page.getByRole('heading', { level: 1 }).first().waitFor({ timeout: 20000 });
      const heading = await page.getByRole('heading', { level: 1 }).first().innerText();
      expect(heading.startsWith('Сегодня'), `the cabinet heading is «${heading}»`);
      await page.context().close();
    });

    await check('a project coordinator signs in and «Координирую» loads', async () => {
      const page = await newPage(browser);
      await signIn(page, `coordinator.help@${DOMAIN}`);
      await page.goto(`${BASE}/coordinating`, { waitUntil: 'networkidle' });
      const text = await mainText(page);
      expect(text.includes('Координирую'), 'no «Координирую» on /coordinating');
      expect(text.includes('Ярмарка вещей для семей с детьми'), 'the project of coordinator.help is missing');
      await page.context().close();
    });

    await check('/privacy loads', async () => {
      const page = await newPage(browser);
      const response = await page.goto(`${BASE}/privacy`, { waitUntil: 'networkidle' });
      expect(response && response.ok(), `/privacy answered ${response && response.status()}`);
      expect((await page.getByRole('heading', { level: 1 }).first().innerText()).length > 0, 'no heading on /privacy');
      expect((await page.locator('[data-stand-notice]').count()) === 1, 'no demo line on /privacy');
      await page.context().close();
    });
  } finally {
    await browser.close();
  }
  if (failures.length) {
    console.log(`\n${failures.length} of ${passed + failures.length} stand smoke checks failed.`);
    process.exit(1);
  }
  console.log(`\n${passed}/${passed} stand smoke checks passed.`);
})().catch((error) => {
  console.error(`stand:smoke crashed: ${redact(error instanceof Error ? error.message : error)}`);
  process.exit(1);
});
