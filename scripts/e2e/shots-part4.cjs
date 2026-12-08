// Part 4 screenshots: consent, privacy, public profile, phone, deleting an
// account, admin screens, the head's team and correcting hours. Run
// npm run demo:reset first; nothing here changes data.
//   node scripts/e2e/shots-part4.cjs -> docs/screenshots/part-4/<locale>-<width>/NN-name.png
// ONLY=ru-390,kk-390 limits the variants.
const fs = require('fs');
const { chromium, BASE, login, newContext, collectErrors, noHorizontalScroll } = require('./lib.cjs');
const { db, userId } = require('./db.cjs');
const OUT = require('path').resolve(__dirname, '../..') + '/docs/screenshots/part-4';
const HELP = 'head.help@demo.qamqor.test'; // the organization coordinator since Part 4b
const HEAD = 'head.help@demo.qamqor.test';
const ADMIN = 'admin@demo.qamqor.test';
const V2 = 'volunteer02@demo.qamqor.test';
const V40 = 'volunteer40@demo.qamqor.test';

(async () => {
  const { data: projects } = await db.from('projects').select('id,title');
  const id = (title) => projects.find((p) => p.title === title).id;
  const fair = id('Ярмарка вещей для семей с детьми'), food = id('Сбор продуктовых наборов для пожилых');
  const helpOrg = (await db.from('organizations').select('id').eq('slug', 'demo-help').single()).data.id;
  const { data: approved } = await db.from('project_applications').select('volunteer_id').eq('project_id', fair).eq('status', 'approved').limit(1).single();
  const v2 = await userId(V2);
  const sheet = async (p) => { await p.getByRole('dialog').waitFor(); await p.waitForTimeout(400); };

  const screens = [
    ['01-consent', V40, '/consent?next=%2Forganizations'],
    ['02-register-consent-error', null, '/auth/register', async (p) => { await p.locator('#consent').scrollIntoViewIfNeeded(); await p.locator('button[type=submit]').click(); await p.waitForTimeout(600); }],
    ['03-privacy', null, '/privacy'],
    ['04-profile', V2, '/profile'],
    ['05-public-profile-hidden', V2, `/volunteers/${v2}`],
    ['06-delete-account-sheet', V2, '/profile', async (p) => { await p.getByRole('button', { name: /Удалить аккаунт|Аккаунтты жою|Delete account/ }).click(); await sheet(p); }],
    ['07-participants-phone', HELP, `/coordinator/projects/${fair}`],
    ['08-volunteer-phone', HELP, `/coordinator/volunteers/${approved.volunteer_id}`],
    ['09-staff-profile-note', HELP, '/profile'],
    ['10-admin-organizations', ADMIN, '/admin/organizations'],
    ['11-admin-organization-new', ADMIN, '/admin/organizations/new'],
    ['12-admin-organization', ADMIN, `/admin/organizations/${helpOrg}`],
    ['13-admin-hide-sheet', ADMIN, `/admin/organizations/${helpOrg}`, async (p) => { await p.locator('[role=radiogroup] [role=radio]').nth(1).click(); await sheet(p); }],
    ['14-admin-users', ADMIN, '/admin/users'],
    ['15-head-organization', HEAD, '/coordinator/organization'],
    ['16-hours-head', HEAD, `/coordinator/projects/${food}?tab=hours`],
    ['17-correct-hours-sheet', HEAD, `/coordinator/projects/${food}?tab=hours`, async (p) => { await p.locator('button[aria-label]').filter({ hasText: /Исправить|Түзету|Correct/ }).first().click(); await sheet(p); }],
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
      if (act) await act(page);
      await page.screenshot({ path: `${dir}/${name}.png`, fullPage: !act });
      if (!(await noHorizontalScroll(page))) problems.push(`${locale}-${width} ${name}: horizontal scroll`);
      if (errors.length) { problems.push(`${locale}-${width} ${name}: ${errors.join(' | ').slice(0, 200)}`); errors.length = 0; }
    }
    for (const { ctx } of contexts.values()) await ctx.close();
    console.log('done', locale, width);
  }
  await browser.close();
  console.log(problems.length ? `Problems:\n${problems.join('\n')}` : 'No horizontal scroll and no console errors.');
})().catch((e) => { console.error(e); process.exit(1); });
