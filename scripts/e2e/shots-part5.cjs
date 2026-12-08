// Part 5 screenshots. Run npm run demo:reset first; nothing here changes data.
//
//   PHASE=product node scripts/e2e/shots-part5.cjs
//     The product screenshots shown in phone frames on /for-organizations:
//     docs/screenshots/part-5/product/<locale>/{today,applications,hours}.png
//     (390 px wide at 2x; the demo bar, if any, is hidden).
//   PHASE=stand node scripts/e2e/shots-part5.cjs   (app built with NEXT_PUBLIC_STAND_MODE=demo)
//     The demo bar on the landing, sign-in, feed, staff cabinet and admin
//     screens at 360 and 1280 px, the sign-up notice, the privacy line and
//     /for-organizations in three languages at 390 and 1280 px:
//     docs/screenshots/part-5/stand/*.png
//   PHASE=font node scripts/e2e/shots-part5.cjs
//     A Kazakh heading in the brand font next to a system-font fallback, and
//     proof that no request goes to Google Fonts: docs/screenshots/part-5/font-kk-heading.png
//   PHASE=off node scripts/e2e/shots-part5.cjs   (app built without it)
//     The same landing and privacy page without stand mode, and
//     /for-organizations with and without a contact address:
//     docs/screenshots/part-5/off/*.png
const fs = require('fs');
const path = require('path');
const { chromium, BASE, login, newContext } = require('./lib.cjs');
const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(ROOT, 'docs/screenshots/part-5');
const PHASE = process.env.PHASE || 'product';
const HEAD = 'head.help@demo.qamqor.test';
const VOLUNTEER = 'volunteer04@demo.qamqor.test';
const ADMIN = 'admin@demo.qamqor.test';
const hideDev = 'nextjs-portal{display:none!important}';

async function page(browser, { width, height = 844, locale = 'ru', scale = 1, who }) {
  const ctx = await newContext(browser, { width, height, locale, tz: 'Asia/Almaty' });
  await ctx.close();
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, timezoneId: 'Asia/Almaty' });
  await context.addCookies([{ name: 'qamqor-language', value: locale, url: BASE }]);
  const p = await context.newPage();
  if (who) await login(p, who);
  return p;
}
async function shot(p, route, file, { css = '', fullPage = false } = {}) {
  await p.goto(BASE + route, { waitUntil: 'networkidle' });
  await p.addStyleTag({ content: hideDev + css });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (fullPage) {
    // A viewport as tall as the page, so fixed bars stay at the bottom.
    const height = await p.evaluate(() => document.documentElement.scrollHeight);
    await p.setViewportSize({ width: p.viewportSize().width, height });
    await p.waitForTimeout(200);
  }
  await p.screenshot({ path: file });
  console.log('wrote', path.relative(ROOT, file));
}

(async () => {
  const browser = await chromium.launch();
  try {
    if (PHASE === 'product') {
      const hideBar = '[data-stand-bar]{display:none!important}';
      for (const locale of ['ru', 'kk', 'en']) {
        const dir = path.join(OUT, 'product', locale);
        let p = await page(browser, { width: 390, locale, scale: 2, who: HEAD });
        await shot(p, '/cabinet', path.join(dir, 'today.png'), { css: hideBar });
        await shot(p, '/coordinator/applications', path.join(dir, 'applications.png'), { css: hideBar });
        await p.context().close();
        p = await page(browser, { width: 390, locale, scale: 2, who: VOLUNTEER });
        await shot(p, '/hours', path.join(dir, 'hours.png'), { css: hideBar });
        await p.context().close();
      }
    }
    if (PHASE === 'font') {
      const p = await page(browser, { width: 390, height: 700, locale: 'kk', scale: 2 });
      const google = [];
      p.on('request', (request) => { if (/fonts\.(googleapis|gstatic)\.com/.test(request.url())) google.push(request.url()); });
      await p.goto(BASE + '/', { waitUntil: 'networkidle' });
      const info = await p.evaluate(async () => {
        await document.fonts.ready;
        const h = document.querySelector('h1');
        const style = getComputedStyle(h);
        const family = style.fontFamily.split(',')[0].trim();
        const used = document.fonts.check(`${style.fontWeight} 32px ${family}`, 'әғқңұүһөі');
        const loaded = [...document.fonts].some((face) => face.family.replace(/"/g, '') === family.replace(/"/g, '') && face.status === 'loaded' && face.weight === style.fontWeight);
        h.textContent = `${h.textContent} · әғқңұүһөі`;
        const fallback = h.cloneNode(true);
        fallback.textContent = `system-ui fallback: ${h.textContent}`;
        Object.assign(fallback.style, { fontFamily: 'system-ui, Arial, sans-serif', fontSize: '20px', marginTop: '12px' });
        h.after(fallback);
        return { used, loaded };
      });
      console.log(`brand font loaded for the heading: ${info.loaded}; Kazakh letters covered: ${info.used}; requests to Google Fonts: ${google.length}`);
      await p.screenshot({ path: path.join(OUT, 'font-kk-heading.png') });
      await p.context().close();
    }
    if (PHASE === 'stand' || PHASE === 'off') {
      const dir = path.join(OUT, PHASE);
      const screens = PHASE === 'stand'
        ? [['landing', null, '/'], ['sign-in', null, '/auth/login'], ['feed', VOLUNTEER, '/dashboard'], ['cabinet', HEAD, '/cabinet'], ['admin', ADMIN, '/admin']]
        : [['landing', null, '/'], ['feed', VOLUNTEER, '/dashboard']];
      for (const width of [360, 1280]) {
        for (const [name, who, route] of screens) {
          const p = await page(browser, { width, height: width === 360 ? 760 : 800, who });
          await shot(p, route, path.join(dir, `bar-${name}-${width}.png`));
          await p.context().close();
        }
      }
      if (PHASE === 'stand') {
        for (const locale of ['kk', 'en']) {
          const p = await page(browser, { width: 360, height: 760, locale });
          await shot(p, '/', path.join(dir, `bar-landing-${locale}-360.png`));
          await p.context().close();
        }
      }
      let p = await page(browser, { width: 360, height: 760 });
      await shot(p, '/auth/register', path.join(dir, 'sign-up-360.png'), { fullPage: true });
      await p.context().close();
      p = await page(browser, { width: 360, height: 760 });
      await shot(p, '/privacy', path.join(dir, 'privacy-360.png'));
      await p.context().close();
      for (const locale of PHASE === 'stand' ? ['ru', 'kk', 'en'] : ['ru']) {
        for (const width of [390, 1280]) {
          p = await page(browser, { width, height: 844, locale });
          await shot(p, '/for-organizations', path.join(dir, `for-organizations-${locale}-${width}.png`), { fullPage: true });
          await p.context().close();
        }
      }
    }
  } finally {
    await browser.close();
  }
})();
