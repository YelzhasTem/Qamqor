// Part 3 screenshots of the staff app (same prerequisites as e2e.cjs). Run
// npm run demo:reset first. Only the scanner shot changes data (it checks one person in).
//   node scripts/e2e/shots-part3.cjs -> docs/screenshots/part-3/<locale>-<width>/NN-name.png
const fs = require('fs');
const os = require('os');
const { chromium, BASE, login, newContext, collectErrors, noHorizontalScroll } = require('./lib.cjs');
const { db } = require('./db.cjs');
const { writeQrVideo } = require('./fake-camera.cjs');
const OUT = require('path').resolve(__dirname, '../..') + '/docs/screenshots/part-3';
const HELP = 'head.help@demo.qamqor.test'; // the organization coordinator since Part 4b

(async () => {
  const { data: projects } = await db.from('projects').select('id,title');
  const id = (title) => projects.find((p) => p.title === title).id;
  const fair = id('Ярмарка вещей для семей с детьми'), food = id('Сбор продуктовых наборов для пожилых');
  const { data: approved } = await db.from('project_applications').select('id,volunteer_id,checkin_code').eq('project_id', fair).eq('status', 'approved').order('applied_at').limit(2);
  const { data: owner } = await db.auth.admin.getUserById(approved[1].volunteer_id);
  const { data: someone } = await db.from('organization_members').select('user_id').eq('role', 'volunteer').eq('organization_id', (await db.from('organizations').select('id').eq('slug', 'demo-help').single()).data.id).limit(1).single();
  const sheet = async (p) => { await p.getByRole('dialog').waitFor(); await p.waitForTimeout(400); };

  const screens = [
    ['01-today', HELP, '/cabinet'],
    ['02-applications', HELP, `/coordinator/applications?project=${fair}`],
    ['03-applications-over-capacity', HELP, `/coordinator/applications?project=${fair}`, async (p) => { await p.getByRole('button', { name: /Выбрать все|Барлығын таңдау|Select all/ }).click(); await p.waitForTimeout(400); }],
    ['04-scanner-no-camera', HELP, '/coordinator/scan', async (p) => { await p.waitForTimeout(1500); }],
    ['06-checkin-link-staff', HELP, `/checkin/${approved[1].checkin_code}`],
    ['07-checkin-link-volunteer', owner.user.email, `/checkin/${approved[1].checkin_code}`],
    ['08-project-participants', HELP, `/coordinator/projects/${fair}`],
    ['09-project-actions-sheet', HELP, `/coordinator/projects/${fair}`, async (p) => { await p.getByRole('button', { name: /Действия с проектом|Жобамен әрекеттер|Project actions/ }).click(); await sheet(p); }],
    ['10-project-hours', HELP, `/coordinator/projects/${food}?tab=hours`],
    ['11-confirm-hours-sheet', HELP, `/coordinator/projects/${food}?tab=hours`, async (p) => { await p.getByRole('button', { name: /Подтвердить всем|Барлығына растау|Confirm for everyone/ }).click(); await sheet(p); }],
    ['12-projects', HELP, '/coordinator/projects'],
    ['13-project-form', HELP, '/coordinator/projects/new'],
    ['14-project-form-errors', HELP, '/coordinator/projects/new', async (p) => { await p.locator('form:has(#project-title) button[type=submit]').click(); await p.waitForTimeout(500); }],
    ['15-volunteers', HELP, '/coordinator/volunteers'],
    ['16-volunteer', HELP, `/coordinator/volunteers/${someone.user_id}`],
    ['17-organization', HELP, '/coordinator/organization'],
    ['18-more', HELP, '/coordinator/more'],
    ['19-public-project-staff-bar', HELP, `/projects/${fair}`],
    ['20-admin-role-notice', 'admin@demo.qamqor.test', '/admin/users'],
  ];
  const variants = [['ru', 390], ['ru', 1280], ['kk', 390], ['en', 390]].filter(([l, w]) => !process.env.ONLY || process.env.ONLY.split(',').includes(`${l}-${w}`));
  const browser = await chromium.launch();
  const video = writeQrVideo(`${BASE}/checkin/${approved[0].checkin_code}`, os.tmpdir() + '/qamqor-shots-qr.y4m');
  const camBrowser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${video}`] });
  const problems = [];
  for (const [locale, width] of variants) {
    const dir = `${OUT}/${locale}-${width}`; fs.mkdirSync(dir, { recursive: true });
    const size = { width, height: width > 700 ? 900 : 844, locale };
    const contexts = new Map();
    for (const [name, who, path, act] of screens) {
      if (!contexts.has(who)) {
        const ctx = await newContext(browser, size);
        const page = await ctx.newPage(); const errors = []; collectErrors(page, errors);
        await login(page, who);
        contexts.set(who, { ctx, page, errors });
      }
      const { page, errors } = contexts.get(who);
      await page.goto(BASE + path, { waitUntil: 'networkidle' });
      await page.addStyleTag({ content: 'nextjs-portal{display:none!important}' });
      await page.waitForTimeout(500);
      if (act) await act(page);
      await page.screenshot({ path: `${dir}/${name}.png`, fullPage: !act && !name.startsWith('04') && !name.startsWith('19') });
      if (!(await noHorizontalScroll(page))) problems.push(`${locale}-${width} ${name}: horizontal scroll`);
      if (errors.length) { problems.push(`${locale}-${width} ${name}: ${errors.join(' | ').slice(0, 200)}`); errors.length = 0; }
    }
    for (const { ctx } of contexts.values()) await ctx.close();

    // The scanner's result sheet, with a fake camera filming a QR. The first
    // variant really checks that person in; later ones show «Уже отмечен(а)».
    const camCtx = await newContext(camBrowser, size); await camCtx.grantPermissions(['camera'], { origin: BASE });
    const cam = await camCtx.newPage();
    await login(cam, HELP);
    await cam.goto(BASE + '/coordinator/scan', { waitUntil: 'networkidle' });
    await cam.addStyleTag({ content: 'nextjs-portal{display:none!important}' });
    await cam.locator('#scan-result button').waitFor({ timeout: 30000 });
    await cam.screenshot({ path: `${dir}/05-scanner-result.png` });
    await camCtx.close();
    console.log('done', locale, width);
  }
  await browser.close(); await camBrowser.close();
  console.log(problems.length ? `Problems:\n${problems.join('\n')}` : 'No horizontal scroll and no console errors.');
})().catch((e) => { console.error(e); process.exit(1); });
