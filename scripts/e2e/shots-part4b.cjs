// Part 4b screenshots: roles by project. The organization coordinator's list,
// block «Координаторы проекта», assign and remove sheets; the admin's team
// block; the project coordinator's feed card, «Координирую», project page,
// applications, hours and the limited form with its warnings; a coordinator's
// own application; the pages whose wording changed. Run npm run demo:reset
// first; nothing here changes data (forms are filled but never saved).
//   node scripts/e2e/shots-part4b.cjs -> docs/screenshots/part-4b/<locale>-<width>/NN-name.png
// ONLY=ru-390,kk-390 limits the variants.
const fs = require('fs');
const { chromium, BASE, login, newContext, collectErrors, noHorizontalScroll } = require('./lib.cjs');
const { db } = require('./db.cjs');
const OUT = require('path').resolve(__dirname, '../..') + '/docs/screenshots/part-4b';
const HEAD = 'head.help@demo.qamqor.test'; // organization coordinator
const PC = 'coordinator.help@demo.qamqor.test'; // project coordinator of the fair and the food drive
const V01 = 'volunteer01@demo.qamqor.test'; // coordinates the fair and takes part in it
const V04 = 'volunteer04@demo.qamqor.test';
const V40 = 'volunteer40@demo.qamqor.test'; // has not agreed to the policy yet
const ADMIN = 'admin@demo.qamqor.test';

(async () => {
  const { data: projects } = await db.from('projects').select('id,title');
  const id = (title) => projects.find((p) => p.title === title).id;
  const fair = id('Ярмарка вещей для семей с детьми'), food = id('Сбор продуктовых наборов для пожилых'), reading = id('Чтение книг в доме престарелых');
  const helpOrg = (await db.from('organizations').select('id').eq('slug', 'demo-help').single()).data.id;
  const { count: taken } = await db.from('project_applications').select('id', { count: 'exact', head: true }).eq('project_id', fair).in('status', ['approved', 'attended', 'completed']);
  const block = (p) => p.locator('section[aria-labelledby="project-coordinators-title"]');
  const sheet = async (p) => { await p.getByRole('dialog').waitFor(); await p.waitForTimeout(400); };
  const assignSheet = async (p, query) => {
    await block(p).locator('button[aria-haspopup="dialog"]').click(); await sheet(p);
    if (query) await p.fill('#assign-coordinator-search', query);
    await p.waitForTimeout(1200);
  };
  // A later time: the warning that nobody is notified. The whole form is shot.
  const laterEnd = async (p) => {
    const end = await p.inputValue('#project-end');
    await p.fill('#project-end', end.replace(/T(\d\d):(\d\d)/, (_, hh) => `T${hh}:30`));
    await p.locator('#project-time-warning').waitFor();
    return { fullPage: true };
  };
  const fewerPlaces = async (p) => {
    await p.fill('#project-capacity', String(taken - 1));
    await p.locator('form button[type=submit]').click();
    await p.locator('#project-capacity-error').waitFor();
    await p.locator('#project-capacity').scrollIntoViewIfNeeded();
    await p.waitForTimeout(300);
  };

  const screens = [
    // The organization coordinator.
    ['01-projects-list-coordinators', HEAD, '/coordinator/projects'],
    ['02-project-coordinators-block', HEAD, `/coordinator/projects/${fair}`],
    ['03-project-without-coordinator', HEAD, `/coordinator/projects/${reading}`],
    ['04-assign-sheet', HEAD, `/coordinator/projects/${reading}`, (p) => assignSheet(p, 'Ла')],
    ['05-assign-sheet-already', HEAD, `/coordinator/projects/${fair}`, (p) => assignSheet(p, 'Айгерим')],
    ['06-assign-sheet-nobody', HEAD, `/coordinator/projects/${reading}`, (p) => assignSheet(p, 'Нурлан Абенов')],
    ['07-remove-coordinator-sheet', HEAD, `/coordinator/projects/${fair}`, async (p) => { await block(p).locator('li button').first().click(); await sheet(p); }],
    ['08-organization-team', HEAD, '/coordinator/organization'],
    ['09-form-organization-time-warning', HEAD, `/coordinator/projects/${fair}/edit`, laterEnd],
    ['10-hours-organization-coordinator', HEAD, `/coordinator/projects/${food}?tab=hours`],
    ['11-more-organization-coordinator', HEAD, '/coordinator/more'],
    // The platform admin.
    ['12-admin-organization-team', ADMIN, `/admin/organizations/${helpOrg}`],
    ['13-admin-users', ADMIN, '/admin/users'],
    // The project coordinator.
    ['14-feed-coordinator-card', PC, '/dashboard'],
    ['15-coordinating', PC, '/coordinating'],
    ['16-profile-coordinating-row', PC, '/profile'],
    ['17-project-page', PC, `/coordinator/projects/${fair}`],
    ['18-applications', PC, `/coordinator/applications?project=${fair}`],
    ['19-applications-approved', PC, `/coordinator/applications?project=${fair}&filter=approved`],
    ['20-hours-project-coordinator', PC, `/coordinator/projects/${food}?tab=hours`],
    ['21-form-limited', PC, `/coordinator/projects/${fair}/edit`],
    ['22-form-limited-time-warning', PC, `/coordinator/projects/${fair}/edit`, laterEnd],
    ['23-form-limited-places-minimum', PC, `/coordinator/projects/${fair}/edit`, fewerPlaces],
    ['24-public-page-coordinator-line', PC, `/projects/${fair}`],
    ['25-other-project-not-found', PC, `/coordinator/projects/${reading}`],
    // A coordinator's own application.
    ['26-own-row-participants', V01, `/coordinator/projects/${fair}`],
    ['27-own-row-applications', V01, `/coordinator/applications?project=${fair}&filter=approved`],
    ['28-own-feed', V01, '/dashboard'],
    // Wording that changed with the roles.
    ['29-privacy', null, '/privacy'],
    ['30-consent', V40, '/consent?next=%2Forganizations'],
    ['31-apply-phone-notice', V04, `/projects/${reading}`],
    ['32-profile-phone-hint', V04, '/profile'],
  ];
  const variants = [['ru', 390], ['ru', 1280], ['kk', 390], ['en', 390]].filter(([l, w]) => !process.env.ONLY || process.env.ONLY.split(',').includes(`${l}-${w}`));
  const browser = await chromium.launch();
  const problems = [];
  for (const [locale, width] of variants) {
    const dir = `${OUT}/${locale}-${width}`; fs.mkdirSync(dir, { recursive: true });
    const size = { width, height: width > 700 ? 900 : 844, locale };
    const contexts = new Map();
    for (const [name, who, path, act] of screens) {
      const key = who ?? 'anonymous';
      if (!contexts.has(key)) {
        const ctx = await newContext(browser, size);
        const page = await ctx.newPage(); const errors = []; collectErrors(page, errors);
        if (who) await login(page, who);
        contexts.set(key, { ctx, page, errors });
      }
      const { page, errors } = contexts.get(key);
      await page.goto(BASE + path, { waitUntil: 'networkidle' });
      await page.addStyleTag({ content: 'nextjs-portal{display:none!important}' });
      await page.waitForTimeout(500);
      const shot = act ? await act(page) : { fullPage: true };
      // A whole page is shot in a viewport as tall as the page, so the fixed
      // tab bar sits at the bottom instead of across the middle.
      const tall = shot?.fullPage ? await page.evaluate(() => document.documentElement.scrollHeight) : 0;
      if (tall > size.height) { await page.setViewportSize({ width, height: tall }); await page.waitForTimeout(250); }
      await page.screenshot({ path: `${dir}/${name}.png` });
      if (tall > size.height) await page.setViewportSize({ width, height: size.height });
      if (!(await noHorizontalScroll(page))) problems.push(`${locale}-${width} ${name}: horizontal scroll`);
      if (errors.length) { problems.push(`${locale}-${width} ${name}: ${errors.join(' | ').slice(0, 200)}`); errors.length = 0; }
    }
    for (const { ctx } of contexts.values()) await ctx.close();
    console.log('done', locale, width);
  }
  await browser.close();
  console.log(problems.length ? `Problems:\n${problems.join('\n')}` : 'No horizontal scroll and no console errors.');
  process.exit(problems.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
