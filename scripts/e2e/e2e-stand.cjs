// Browser checks of Part 5 (the demo stand), in two modes.
//
//   STAND_EXPECT=off (default, part of npm run test:e2e): the app is built
//     WITHOUT NEXT_PUBLIC_STAND_MODE and without the contact and operator
//     variables. Nothing of stand mode shows; /for-organizations shows the
//     "contacts soon" line; /privacy keeps its placeholders.
//   STAND_EXPECT=on (npm run test:e2e:stand): the app is built with
//     NEXT_PUBLIC_STAND_MODE=demo and the values in STAND_BUILD_ENV below.
//     The demo bar on every page but /qr and the scanner, at 360 and 1280 px,
//     never over the tab bar and at most two lines; the sign-up and privacy
//     notices; robots meta, header and robots.txt; the contact button; the
//     operator values on /privacy.
// Both: /for-organizations in three languages at 360, 390 and 1280 px, its
// links from the header, footer and landing, no horizontal scroll, no console
// errors. Changes no data. Needs the demo data and a server on port 3000.
const { chromium, BASE, login, newContext, collectErrors, noHorizontalScroll } = require('./lib.cjs');

const MODE = process.env.STAND_EXPECT === 'on' ? 'on' : 'off';
// The values the "on" build uses (CI and docs/LOCAL.md build with exactly these).
const STAND_BUILD_ENV = {
  NEXT_PUBLIC_STAND_MODE: 'demo',
  NEXT_PUBLIC_ORG_CONTACT_URL: 'mailto:pilot@example.org',
  NEXT_PUBLIC_OPERATOR_NAME: 'ТОО «Демо-оператор»',
  NEXT_PUBLIC_OPERATOR_CONTACT: 'privacy@example.org',
  NEXT_PUBLIC_DATA_LOCATION: 'Германия, Supabase (Франкфурт)',
};
if (require.main === module && process.argv[2] === '--print-env') {
  // Shell-quoted, for: set -a; eval "$(node scripts/e2e/e2e-stand.cjs --print-env)"; set +a
  for (const [key, value] of Object.entries(STAND_BUILD_ENV)) console.log(`${key}='${value.replace(/'/g, "'\\''")}'`);
  process.exit(0);
}

const VOLUNTEER = 'volunteer04@demo.qamqor.test';
const HEAD = 'head.help@demo.qamqor.test';
const ADMIN = 'admin@demo.qamqor.test';
const BAR_TEXT = { ru: 'Демо-стенд. Люди и организации выдуманы. Не вводите настоящие данные.', kk: 'Демо-стенд. Адамдар мен ұйымдар ойдан шығарылған.', en: 'Demo stand. The people and organizations are made up.' };

let passed = 0;
const failed = [];
function check(label, ok, detail = '') {
  if (ok) { passed += 1; console.log(`ok   ${label}`); }
  else { failed.push(label); console.log(`FAIL ${label} ${detail}`); }
}
const errors = [];

async function session(browser, { width = 390, height = 844, locale = 'ru', who } = {}) {
  const ctx = await newContext(browser, { width, height, locale });
  const page = await ctx.newPage();
  collectErrors(page, errors);
  if (who) await login(page, who);
  return page;
}
async function go(page, path) {
  const response = await page.goto(BASE + path, { waitUntil: 'networkidle' });
  return response;
}
const bar = (page) => page.locator('[data-stand-bar]');
async function robotsMeta(page) {
  return page.evaluate(() => [...document.querySelectorAll('meta[name="robots"]')].map((m) => m.content).join(' | '));
}

(async () => {
  const browser = await chromium.launch();
  console.log(`Stand mode expected: ${MODE}`);
  try {
    // 1. The bar on the main screens, at 360 and 1280 px. ----------------------
    const screens = [
      ['landing', null, '/'],
      ['sign-in', null, '/auth/login'],
      ['feed', VOLUNTEER, '/dashboard'],
      ['staff cabinet', HEAD, '/cabinet'],
      ['admin', ADMIN, '/admin'],
    ];
    for (const width of [360, 1280]) {
      const sessions = {};
      for (const [name, who, path] of screens) {
        const key = who || 'anon';
        sessions[key] ??= await session(browser, { width, height: 800, who });
        const page = sessions[key];
        await go(page, path);
        if (MODE === 'off') {
          check(`${width}px ${name}: no demo bar`, (await bar(page).count()) === 0);
          continue;
        }
        const box = await bar(page).boundingBox();
        check(`${width}px ${name}: the demo bar is at the top`, box && box.y === 0 && (await bar(page).innerText()).includes('Демо-стенд'));
        if (width === 360) check(`${width}px ${name}: the bar takes at most two lines`, box && box.height <= 2 * 18 + 16 + 2, `${box && box.height}`);
        check(`${width}px ${name}: no horizontal scroll`, await noHorizontalScroll(page));
        const tabBar = page.locator('nav.fixed.bottom-0:visible, div.fixed.bottom-0:visible').first();
        if (await tabBar.count()) {
          const tb = await tabBar.boundingBox();
          check(`${width}px ${name}: the bar does not cover the bottom bar`, tb && box && box.y + box.height <= tb.y, `${JSON.stringify(tb)}`);
        }
        const rail = page.locator('aside:visible').first();
        if (width === 1280 && (await rail.count())) {
          const rb = await rail.boundingBox();
          check(`${width}px ${name}: the side rail starts below the bar`, rb && Math.abs(rb.y - box.height) <= 1, `${rb && rb.y} vs ${box.height}`);
          await page.mouse.wheel(0, 600); await page.waitForTimeout(400);
          const scrolled = await rail.boundingBox();
          const pageScrolled = await page.evaluate(() => window.scrollY);
          check(`${width}px ${name}: the side rail follows the bar as it scrolls away`, scrolled && Math.abs(scrolled.y - Math.max(0, box.height - pageScrolled)) <= 1, `${scrolled && scrolled.y} scrollY ${pageScrolled}`);
        }
      }
      for (const page of Object.values(sessions)) await page.context().close();
    }

    // 2. Pages without the bar, other languages, notices. ----------------------
    {
      const head = await session(browser, { who: HEAD });
      await go(head, '/coordinator/scan');
      check('the scanner never shows the bar', (await bar(head).count()) === 0);
      await head.context().close();
      const volunteer = await session(browser, { who: VOLUNTEER });
      await go(volunteer, '/qr');
      check('/qr never shows the bar', (await bar(volunteer).count()) === 0);
      await go(volunteer, '/hours');
      check(MODE === 'on' ? '/hours shows the bar' : '/hours shows no bar', (await bar(volunteer).count()) === (MODE === 'on' ? 1 : 0));
      await volunteer.context().close();
    }
    for (const locale of ['kk', 'en']) {
      const page = await session(browser, { width: 360, locale });
      await go(page, '/');
      if (MODE === 'on') {
        const box = await bar(page).boundingBox();
        check(`${locale} 360px: the bar is translated and takes at most two lines`, (await bar(page).innerText()).includes(BAR_TEXT[locale]) && box.height <= 2 * 18 + 16 + 2, `${box.height}`);
      } else check(`${locale}: no demo bar`, (await bar(page).count()) === 0);
      await page.context().close();
    }
    {
      const page = await session(browser, { width: 360 });
      await go(page, '/auth/register');
      const notice = page.locator('[data-stand-notice]');
      if (MODE === 'on') {
        const n = await notice.boundingBox();
        const button = await page.locator('button[type=submit]').boundingBox();
        check('sign-up: the demo notice sits above the button', (await notice.innerText()).includes('Это демо-стенд: укажите выдуманные имя и телефон. Стенд регулярно очищается.') && n.y + n.height <= button.y);
      } else check('sign-up: no demo notice', (await notice.count()) === 0);
      await go(page, '/privacy');
      const text = await page.locator('article').innerText();
      if (MODE === 'on') {
        const banner = await page.locator('article p[role=note]').first().boundingBox();
        const line = await page.locator('[data-stand-notice]').boundingBox();
        check('/privacy: the demo line sits under the draft banner', text.includes('Это демонстрационный стенд. Все аккаунты и данные на нём выдуманные и регулярно удаляются.') && line.y > banner.y);
        check('/privacy: the operator values come from the environment', text.includes(STAND_BUILD_ENV.NEXT_PUBLIC_OPERATOR_NAME) && text.includes(STAND_BUILD_ENV.NEXT_PUBLIC_OPERATOR_CONTACT) && text.includes(STAND_BUILD_ENV.NEXT_PUBLIC_DATA_LOCATION) && !text.includes('[название оператора]'));
      } else {
        check('/privacy: no demo line', (await page.locator('[data-stand-notice]').count()) === 0 && !text.includes('демонстрационный стенд'));
        check('/privacy: the operator placeholders stay', text.includes('[название оператора]') && text.includes('[страна и провайдер хранения]'));
      }
      await page.context().close();
    }

    // 3. Search engines. --------------------------------------------------------
    {
      const page = await session(browser);
      const paths = ['/', '/auth/login', '/privacy', '/for-organizations'];
      for (const path of paths) {
        const response = await go(page, path);
        const meta = await robotsMeta(page);
        const header = response.headers()['x-robots-tag'] || '';
        if (MODE === 'on') check(`${path}: robots meta and header say noindex, nofollow`, meta.includes('noindex') && meta.includes('nofollow') && header.includes('noindex'), `${meta} / ${header}`);
        else check(`${path}: no noindex`, !meta.includes('noindex') && !header, `${meta} / ${header}`);
      }
      const robots = await page.request.get(BASE + '/robots.txt');
      if (MODE === 'on') check('robots.txt disallows everything', robots.status() === 200 && /User-agent: \*\s+Disallow: \/\s*$/.test(await robots.text()));
      else check('robots.txt answers 404 without stand mode', robots.status() === 404);
      await page.context().close();
      const volunteer = await session(browser, { who: VOLUNTEER });
      await go(volunteer, '/dashboard');
      const meta = await robotsMeta(volunteer);
      check(MODE === 'on' ? 'the feed has the robots meta tag' : 'the feed has no noindex', MODE === 'on' ? meta.includes('noindex') : !meta.includes('noindex'), meta);
      await volunteer.context().close();
    }

    // 4. /for-organizations. -----------------------------------------------------
    const headings = { ru: 'Qamqor для организаций', kk: 'Qamqor ұйымдарға арналған', en: 'Qamqor for organizations' };
    const discuss = { ru: 'Обсудить пилот', kk: 'Пилотты талқылау', en: 'Discuss a pilot' };
    const soon = { ru: 'Контакты появятся здесь в ближайшее время.', kk: 'Байланыс деректері жақын арада осында пайда болады.', en: 'Contact details will appear here soon.' };
    for (const locale of ['ru', 'kk', 'en']) {
      for (const width of [360, 390, 1280]) {
        const page = await session(browser, { width, locale });
        const response = await go(page, '/for-organizations');
        const h1 = await page.locator('h1').innerText();
        check(`/for-organizations ${locale} ${width}px: loads with its heading`, response.ok() && h1 === headings[locale], h1);
        check(`/for-organizations ${locale} ${width}px: no horizontal scroll`, await noHorizontalScroll(page));
        const links = page.getByRole('link', { name: discuss[locale] });
        if (MODE === 'on') {
          const hrefs = await links.evaluateAll((list) => list.map((a) => a.getAttribute('href')));
          const tall = await links.first().boundingBox();
          check(`/for-organizations ${locale} ${width}px: «${discuss[locale]}» leads to the contact`, hrefs.length >= 1 && hrefs.every((h) => h === STAND_BUILD_ENV.NEXT_PUBLIC_ORG_CONTACT_URL) && tall.height >= 44);
        } else {
          check(`/for-organizations ${locale} ${width}px: no contact, so the line instead of the button`, (await links.count()) === 0 && (await page.locator('[data-contact-missing]').first().innerText()) === soon[locale]);
        }
        if (width === 390) {
          for (const img of await page.locator('main img:visible').all()) { await img.scrollIntoViewIfNeeded(); }
          await page.waitForLoadState('networkidle');
          const shots = await page.locator('main img:visible').evaluateAll((list) => list.map((img) => img.naturalWidth > 0 && img.complete));
          check(`/for-organizations ${locale}: the screenshots load`, shots.length >= 2 && shots.every(Boolean), JSON.stringify(shots));
        }
        await page.context().close();
      }
    }
    {
      const page = await session(browser, { width: 1280 });
      await go(page, '/');
      check('landing: «Подключить организацию» leads to /for-organizations', (await page.getByRole('link', { name: 'Подключить организацию' }).getAttribute('href')) === '/for-organizations');
      check('header: «Организациям» leads to /for-organizations', (await page.locator('header').getByRole('link', { name: 'Организациям' }).getAttribute('href')) === '/for-organizations');
      check('footer: «Организациям» leads to /for-organizations', (await page.locator('footer').getByRole('link', { name: 'Организациям' }).getAttribute('href')) === '/for-organizations');
      await page.locator('footer').getByRole('link', { name: 'Организациям' }).click();
      await page.waitForURL('**/for-organizations');
      check('the footer link opens the page', (await page.locator('h1').innerText()) === headings.ru);
      await page.getByRole('link', { name: 'Политика конфиденциальности' }).first().click();
      await page.waitForURL('**/privacy');
      check('«О данных» links to /privacy', page.url().endsWith('/privacy'));
      await page.context().close();
    }

    check('no console errors in any session', errors.length === 0, errors.slice(0, 3).join(' | '));
  } finally {
    await browser.close();
  }
  console.log(`\n${passed}/${passed + failed.length} Part 5 checks passed (stand mode ${MODE})`);
  if (failed.length) process.exit(1);
})().catch((error) => { console.error(error); process.exit(1); });

module.exports = { STAND_BUILD_ENV };
