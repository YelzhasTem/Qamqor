// Volunteer flows (Part 2) and organization coordinator flows (Part 3; the
// staff account is head.help since Part 4b) against a server on
// localhost:3000 (npm run dev, or npm run build && npm run start) after
// npm run demo:reset. Run with npm run test:e2e, which runs e2e-part4.cjs and
// e2e-part4b.cjs next.
const { chromium, BASE, login, newContext, collectErrors, noHorizontalScroll } = require('./lib.cjs');
const { writeQrVideo } = require('./fake-camera.cjs');
const { db, userId } = require('./db.cjs');

const results = [];
function check(name, ok, extra = '') { results.push({ name, ok }); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? '  ' + extra : ''}`); }
let readingId;

async function session(browser, email, opts = {}) {
  const ctx = await newContext(browser, opts); const page = await ctx.newPage(); const errors = []; collectErrors(page, errors);
  await login(page, email); return { ctx, page, errors };
}
async function placesText(page) { return (await page.locator('main').innerText()).match(/Свободно \d+ из \d+/)?.[0]; }
async function free(page) { return Number((await placesText(page)).match(/\d+/)[0]); }
async function bar(page) { return page.locator('div.fixed.bottom-0').last().innerText(); }
async function freeSettled(page, expected) { for (let i = 0; i < 20; i++) { const n = await free(page); if (n === expected) return n; await page.waitForTimeout(500); } return free(page); }
async function decodeQr(page) {
  const svg = page.locator('svg[data-checkin-url]'); const png = await svg.screenshot();
  await page.addScriptTag({ path: require('path').resolve(__dirname, '../..') + '/node_modules/jsqr/dist/jsQR.js' });
  const decoded = await page.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height); return window.jsQR(d.data, d.width, d.height)?.data ?? null;
  }, png.toString('base64'));
  return { decoded, attr: await svg.getAttribute('data-checkin-url') };
}
// Staff approve in «Заявки»: tick the people, then the bulk «Одобрить».
async function staffApprove(browser, projectId, names, opts = { width: 1280, height: 900 }) {
  const { ctx, page } = await session(browser, 'head.help@demo.qamqor.test', opts);
  await page.goto(`${BASE}/coordinator/applications?project=${projectId}`, { waitUntil: 'networkidle' });
  for (const name of names) await page.getByLabel(`Выбрать: ${name}`, { exact: true }).filter({ visible: true }).check();
  await page.getByRole('region', { name: 'Действия с выбранными заявками' }).getByRole('button', { name: 'Одобрить' }).click();
  await page.getByText(`Одобрено: ${names.length}`).first().waitFor({ timeout: 15000 });
  await page.waitForLoadState('networkidle');
  await ctx.close();
}
// Staff mark one participant by hand on the project page.
async function staffMark(browser, projectId, name) {
  const { ctx, page } = await session(browser, 'head.help@demo.qamqor.test', { width: 1280, height: 900 });
  await page.goto(`${BASE}/coordinator/projects/${projectId}`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: `Отметить: ${name}` }).click();
  await page.getByText(`Отмечен(а): ${name}`).first().waitFor({ timeout: 15000 });
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  const { data: projects } = await db.from('projects').select('id,title');
  readingId = projects.find((p) => p.title === 'Чтение книг в доме престарелых').id;
  const fairId = projects.find((p) => p.title === 'Ярмарка вещей для семей с детьми').id;
  const foodId = projects.find((p) => p.title === 'Сбор продуктовых наборов для пожилых').id;

  // 1. Volunteer with one organization: feed tabs, apply, pending everywhere.
  // (volunteer04: volunteer01 coordinates today's event and already takes part in it.)
  const v1 = await session(browser, 'volunteer04@demo.qamqor.test');
  await v1.page.goto(BASE + '/dashboard', { waitUntil: 'networkidle' });
  let text = await v1.page.locator('main').innerText();
  check('feed mine shows only Помощь людям projects', text.includes('Чтение книг') && !text.includes('Выгул собак') && !text.includes('Посадка деревьев'));
  await v1.page.getByRole('radio', { name: 'Все проекты' }).click(); await v1.page.waitForURL(/tab=all/); await v1.page.waitForLoadState('networkidle');
  text = await v1.page.locator('main').innerText();
  check('feed all shows other organizations', text.includes('Выгул собак') && text.includes('Посадка деревьев'));
  check('feed has no draft or completed projects', !text.includes('Фотосессия для котов') && !text.includes('Сбор продуктовых'));
  await v1.page.goto(`${BASE}/projects/${readingId}`, { waitUntil: 'networkidle' });
  const freeBefore = await free(v1.page);
  await v1.page.getByRole('button', { name: 'Записаться' }).click();
  await v1.page.getByText('На рассмотрении').first().waitFor({ timeout: 10000 });
  await v1.page.waitForLoadState('networkidle');
  check('apply shows pending badge in the bar', (await bar(v1.page)).includes('На рассмотрении'));
  check('pending application takes no place', (await free(v1.page)) === freeBefore, `${freeBefore}`);
  await v1.page.goto(BASE + '/dashboard', { waitUntil: 'networkidle' });
  check('feed card shows pending', (await v1.page.locator('a', { hasText: 'Чтение книг' }).first().innerText()).includes('На рассмотрении'));
  await v1.page.goto(BASE + '/applications', { waitUntil: 'networkidle' });
  check('/applications lists it as pending', (await v1.page.locator('main').innerText()).match(/Чтение книг[\s\S]*На рассмотрении|На рассмотрении[\s\S]*Чтение книг/) !== null);

  // Cancel the pending application, then apply again.
  await v1.page.goto(`${BASE}/projects/${readingId}`, { waitUntil: 'networkidle' });
  await v1.page.getByRole('button', { name: 'Отменить заявку' }).click();
  await v1.page.getByRole('dialog').getByRole('button', { name: /Отменить/ }).first().click();
  await v1.page.getByRole('button', { name: 'Записаться' }).waitFor({ timeout: 10000 });
  check('cancel pending returns the apply button', true);
  const { count: v1Rows } = await db.from('project_applications').select('id', { count: 'exact', head: true }).eq('project_id', readingId).eq('volunteer_id', await userId('volunteer04@demo.qamqor.test'));
  check('cancelled pending row is deleted', v1Rows === 0);
  await v1.page.getByRole('button', { name: 'Записаться' }).click();
  await v1.page.getByText('На рассмотрении').first().waitFor({ timeout: 10000 });

  // 2. Coordinator approves in «Заявки»; next-event card and QR.
  await staffApprove(browser, readingId, ['Ерлан Касымов']);
  await v1.page.goto(`${BASE}/projects/${readingId}`, { waitUntil: 'networkidle' });
  check('approved takes a place', (await free(v1.page)) === freeBefore - 1, `${freeBefore} -> ${await free(v1.page)}`);
  check('bar shows approved and Мой QR', (await bar(v1.page)).includes('Одобрена') && (await bar(v1.page)).includes('Мой QR'));
  await v1.page.goto(BASE + '/dashboard', { waitUntil: 'networkidle' });
  text = await v1.page.locator('main').innerText();
  check('next-event card shows the approved event', (await v1.page.getByRole('region', { name: 'Ближайшее событие' }).innerText()).includes('Чтение книг'));
  await v1.page.getByRole('link', { name: /Мой QR/ }).first().click(); await v1.page.waitForURL(/\/qr/); await v1.page.waitForLoadState('networkidle');
  const qr = await decodeQr(v1.page);
  const { data: appRow } = await db.from('project_applications').select('id,checkin_code,status').eq('project_id', readingId).eq('volunteer_id', await userId('volunteer04@demo.qamqor.test')).single();
  check('QR decodes to the check-in URL of this application', qr.decoded === qr.attr && qr.decoded === `http://localhost:3000/checkin/${appRow.checkin_code}`, qr.decoded);

  // 3. Mark attended: /qr updates without a reload. Check-in opens on the
  // event day, so this uses today's «Ярмарка вещей».
  await v1.page.goto(`${BASE}/projects/${fairId}`, { waitUntil: 'networkidle' });
  await v1.page.getByRole('button', { name: 'Записаться' }).click(); await v1.page.getByText('На рассмотрении').first().waitFor({ timeout: 10000 });
  await staffApprove(browser, fairId, ['Ерлан Касымов']);
  const { data: fairApp } = await db.from('project_applications').select('id').eq('project_id', fairId).eq('volunteer_id', await userId('volunteer04@demo.qamqor.test')).single();
  await v1.page.goto(`${BASE}/qr?application=${fairApp.id}`, { waitUntil: 'networkidle' });
  await staffMark(browser, fairId, 'Ерлан Касымов');
  const t0 = Date.now();
  await v1.page.getByText('Вы отмечены').waitFor({ timeout: 25000 });
  check('/qr shows Вы отмечены without reload', true, `${Math.round((Date.now() - t0) / 1000)}s`);
  await v1.ctx.close();

  // 4. Cancel an approved application: the place is freed.
  const v7 = await session(browser, 'volunteer07@demo.qamqor.test');
  await v7.page.goto(`${BASE}/projects/${readingId}`, { waitUntil: 'networkidle' });
  const f0 = await free(v7.page);
  await v7.page.getByRole('button', { name: 'Записаться' }).click(); await v7.page.getByText('На рассмотрении').first().waitFor();
  await staffApprove(browser, readingId, ['Жанар Омарова']);
  await v7.page.reload({ waitUntil: 'networkidle' });
  const f1 = await free(v7.page);
  await v7.page.getByRole('button', { name: 'Отменить', exact: true }).click();
  await v7.page.getByRole('dialog').getByRole('button', { name: /Отменить/ }).first().click();
  await v7.page.getByRole('button', { name: 'Записаться' }).waitFor({ timeout: 10000 }); await v7.page.waitForLoadState('networkidle');
  const f2 = await freeSettled(v7.page, f0);
  check('cancel approved frees the place', f1 === f0 - 1 && f2 === f0, `${f0} -> ${f1} -> ${f2}`);
  await v7.ctx.close();

  // 5. Volunteer without organizations.
  const v36 = await session(browser, 'volunteer36@demo.qamqor.test');
  check('volunteer36 lands on the organization picker', v36.page.url().includes('/organizations'));
  await v36.page.getByRole('button', { name: 'Продолжить' }).click(); await v36.page.waitForURL(/dashboard/); await v36.page.waitForLoadState('networkidle');
  check('empty feed explains there are no memberships', await v36.page.getByText('Вы пока не вступили ни в одну организацию').waitFor({ timeout: 15000 }).then(() => true, () => false));
  await v36.page.goto(BASE + '/dashboard?tab=all', { waitUntil: 'networkidle' });
  check('all tab lists projects', (await v36.page.locator('main').innerText()).includes('Выгул собак'));
  const dogs = projects.find((p) => p.title === 'Выгул собак из приюта').id;
  await v36.page.goto(`${BASE}/projects/${dogs}`, { waitUntil: 'networkidle' });
  check('bar warns about joining the organization', (await bar(v36.page)).includes('Демо · Животные'));
  await v36.page.getByRole('button', { name: 'Записаться' }).click(); await v36.page.getByText('На рассмотрении').first().waitFor();
  const v36Id = await userId('volunteer36@demo.qamqor.test');
  const { data: mem } = await db.from('organization_members').select('role,organizations(name)').eq('user_id', v36Id);
  check('applying created the membership', mem.length === 1 && mem[0].organizations.name === 'Демо · Животные' && mem[0].role === 'volunteer');
  await v36.page.goto(BASE + '/dashboard', { waitUntil: 'networkidle' });
  check('mine feed now shows that organization', (await v36.page.locator('main').innerText()).includes('Выгул собак'));

  // 6. Leave with a count.
  await v36.page.goto(BASE + '/profile', { waitUntil: 'networkidle' });
  await v36.page.getByRole('button', { name: 'Выйти из организации «Демо · Животные»' }).click();
  const dialogText = await v36.page.getByRole('dialog').innerText();
  check('leave sheet states the count', dialogText.includes('Будет отменена 1 заявка'), dialogText.replace(/\s+/g, ' ').slice(0, 160));
  await v36.page.getByRole('dialog').getByRole('button', { name: 'Выйти', exact: true }).click();
  // The toast, not the sheet: the sheet's own «Будет отменена 1 заявка…» matches the same words before the leave has happened.
  await v36.page.locator('[data-sonner-toast]', { hasText: 'Отменена 1 заявка' }).first().waitFor({ timeout: 15000 });
  const { count: left } = await db.from('project_applications').select('id', { count: 'exact', head: true }).eq('volunteer_id', v36Id);
  const { count: memLeft } = await db.from('organization_members').select('user_id', { count: 'exact', head: true }).eq('user_id', v36Id);
  check('leave removed the application and the membership', left === 0 && memLeft === 0);
  await v36.ctx.close();

  // 7. Hours totals and certificate PDF.
  const v10 = await session(browser, 'volunteer10@demo.qamqor.test');
  const v10Id = await userId('volunteer10@demo.qamqor.test');
  const { data: hrs } = await db.from('volunteer_hours').select('hours,status').eq('volunteer_id', v10Id);
  const confirmed = hrs.filter((h) => h.status === 'confirmed').reduce((s, h) => s + Number(h.hours), 0);
  await v10.page.goto(BASE + '/hours', { waitUntil: 'networkidle' });
  text = await v10.page.locator('main').innerText();
  check('/hours total matches confirmed hours in the DB', new RegExp(`(^|\\D)${String(confirmed).replace('.', '[.,]')}(\\D|$)`).test(text), `db=${confirmed}`);
  const certLink = v10.page.getByRole('link', { name: /PDF|Скачать|сертификат/i }).first();
  if (await certLink.count()) {
    const href = await certLink.getAttribute('href');
    const res = await v10.page.request.get(new URL(href, BASE).toString());
    const body = await res.body();
    
    check('certificate PDF downloads', res.ok() && body.slice(0, 5).toString() === '%PDF-', `${body.length} bytes`);
  } else check('certificate link present', false);
  await v10.ctx.close();

  // 8. Coordinator and admin screens.
  const c = await session(browser, 'head.eco@demo.qamqor.test', { width: 1280, height: 900 });
  const { data: ecoProjects } = await db.from('projects').select('id').eq('organization_id', (await db.from('organizations').select('id').eq('name', 'Демо · Экология').single()).data.id);
  for (const path of ['/dashboard', '/cabinet', '/coordinator/applications', '/coordinator/projects', '/coordinator/projects/new', `/coordinator/projects/${ecoProjects[0].id}`, `/coordinator/projects/${ecoProjects[0].id}/applications`, `/coordinator/projects/${ecoProjects[0].id}/edit`, '/coordinator/volunteers', '/coordinator/organization', '/coordinator/more', '/profile']) {
    const r = await c.page.goto(BASE + path, { waitUntil: 'networkidle' });
    check(`organization coordinator ${path} loads`, r.ok() && !(await c.page.locator('body').innerText()).includes('Application error'));
  }
  check('organization coordinator screens without console errors', c.errors.length === 0, c.errors.join(' | ').slice(0, 300));
  await c.ctx.close();
  const a = await session(browser, 'admin@demo.qamqor.test', { width: 1280, height: 900 });
  for (const path of ['/dashboard', '/admin/organizations', '/admin/organizations/new', '/admin/users', '/profile']) {
    const r = await a.page.goto(BASE + path, { waitUntil: 'networkidle' });
    check(`admin ${path} loads`, r.status() < 400, String(r.status()));
  }
  check('admin screens without console errors', a.errors.length === 0, a.errors.join(' | ').slice(0, 300));
  await a.ctx.close();

  // 10. Staff app (Part 3).
  const help = 'head.help@demo.qamqor.test';
  const helpId = await userId(help);
  const nameOf = async (volunteerId) => (await db.from('profiles').select('full_name').eq('id', volunteerId).single()).data.full_name;
  const fairCounts = async () => {
    const { data } = await db.from('project_applications').select('status').eq('project_id', fairId);
    const c = { pending: 0, approved: 0, attended: 0, completed: 0, rejected: 0 }; data.forEach((r) => { c[r.status] += 1; }); return c;
  };

  // 10a. «Сегодня» shows today's event with the real progress.
  let fc = await fairCounts();
  const s1 = await session(browser, help);
  await s1.page.goto(BASE + '/cabinet', { waitUntil: 'networkidle' });
  text = await s1.page.locator('main').innerText();
  check('today shows the event and its progress', text.includes('Ярмарка вещей') && text.includes(`${fc.attended + fc.completed} из ${fc.approved + fc.attended + fc.completed}`), `${fc.attended} / ${fc.approved + fc.attended}`);

  // 10b. «Заявки»: selecting more people than free places blocks the bulk approve.
  await s1.page.goto(`${BASE}/coordinator/applications?project=${fairId}`, { waitUntil: 'networkidle' });
  const freeFair = 30 - (fc.approved + fc.attended + fc.completed);
  await s1.page.getByRole('button', { name: 'Выбрать все' }).click();
  const bulk = s1.page.getByRole('region', { name: 'Действия с выбранными заявками' });
  check('over-capacity selection is announced and blocked', (await bulk.innerText()).includes(`свободно ${freeFair}`) && await bulk.getByRole('button', { name: 'Одобрить' }).isDisabled(), `${fc.pending} selected, ${freeFair} free`);
  await s1.page.getByRole('button', { name: 'Снять выбор' }).click();
  const { data: pendingFair } = await db.from('project_applications').select('volunteer_id').eq('project_id', fairId).eq('status', 'pending').order('applied_at').limit(2);
  const pendingNames = await Promise.all(pendingFair.map((r) => nameOf(r.volunteer_id)));
  await staffApprove(browser, fairId, pendingNames, { width: 390, height: 844 });
  const fc2 = await fairCounts();
  check('bulk approve of two on a phone', fc2.approved === fc.approved + 2 && fc2.pending === fc.pending - 2, pendingNames.join(', '));
  fc = fc2;

  // 10c. Scanner with a fake camera filming a volunteer's QR.
  const { data: approvedFair } = await db.from('project_applications').select('id,volunteer_id,checkin_code').eq('project_id', fairId).eq('status', 'approved').order('applied_at').limit(2);
  const [scanApp, linkApp] = approvedFair;
  const scanName = await nameOf(scanApp.volunteer_id);
  const video = writeQrVideo(`${BASE}/checkin/${scanApp.checkin_code}`, require('os').tmpdir() + '/qamqor-e2e-qr.y4m');
  const camBrowser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${video}`] });
  const camCtx = await newContext(camBrowser); await camCtx.grantPermissions(['camera'], { origin: BASE });
  const cam = await camCtx.newPage(); const camErrors = []; collectErrors(cam, camErrors);
  await login(cam, help);
  await cam.goto(BASE + '/coordinator/scan', { waitUntil: 'networkidle' });
  const result = cam.locator('#scan-result');
  const scanned = await result.getByText(/Отмечен\(а\) в \d\d:\d\d/).waitFor({ timeout: 30000 }).then(() => true, () => false);
  const { data: scannedRow } = await db.from('project_applications').select('status,checked_in_by').eq('id', scanApp.id).single();
  check('scanner checks the volunteer in', scanned && (await result.innerText()).includes(scanName) && scannedRow.status === 'attended' && scannedRow.checked_in_by === helpId, scanName);
  const again = await result.getByText(/Уже отмечен\(а\) в/).waitFor({ timeout: 20000 }).then(() => true, () => false);
  check('scanning the same code again says already checked in', again);
  check('scanner without console errors', camErrors.filter((e) => !e.includes('navigator.vibrate')).length === 0, camErrors.join(' | ').slice(0, 200));
  await camBrowser.close();

  // 10d. The /checkin link: calm page for the volunteer and for other organizations, one button for staff.
  const linkName = await nameOf(linkApp.volunteer_id);
  const linkUrl = `${BASE}/checkin/${linkApp.checkin_code}`;
  const { data: linkVolunteer } = await db.from('profiles').select('id').eq('id', linkApp.volunteer_id).single();
  const { data: authUser } = await db.auth.admin.getUserById(linkVolunteer.id);
  for (const email of [authUser.user.email, 'head.eco@demo.qamqor.test']) {
    const o = await session(browser, email);
    await o.page.goto(linkUrl, { waitUntil: 'networkidle' });
    const body = await o.page.locator('main').innerText();
    check(`/checkin as ${email.split('@')[0]} shows the calm page`, body.includes('Этот код сканирует координатор') && !body.includes(linkName));
    await o.ctx.close();
  }
  await s1.page.goto(linkUrl, { waitUntil: 'networkidle' });
  check('/checkin as staff previews the volunteer', (await s1.page.locator('main').innerText()).includes(linkName));
  await s1.page.getByRole('button', { name: 'Отметить присутствие' }).click();
  await s1.page.getByText(/Отмечен\(а\) в/).first().waitFor({ timeout: 15000 });
  const { data: linkRow } = await db.from('project_applications').select('status').eq('id', linkApp.id).single();
  check('/checkin marks the volunteer', linkRow.status === 'attended');

  // 10e. Project page: undo a mark, then mark by hand.
  await s1.page.goto(`${BASE}/coordinator/projects/${fairId}`, { waitUntil: 'networkidle' });
  await s1.page.getByRole('button', { name: `Снять отметку: ${linkName}` }).click();
  await s1.page.getByRole('dialog').getByRole('button', { name: 'Снять отметку' }).click();
  await s1.page.getByText(`Отметка снята: ${linkName}`).first().waitFor({ timeout: 15000 });
  const { data: undone } = await db.from('project_applications').select('status').eq('id', linkApp.id).single();
  const { count: undoneHours } = await db.from('volunteer_hours').select('id', { count: 'exact', head: true }).eq('project_id', fairId).eq('volunteer_id', linkApp.volunteer_id);
  check('undo returns the application to approved and drops its pending hours', undone.status === 'approved' && undoneHours === 0);
  await s1.page.getByRole('button', { name: `Отметить: ${linkName}` }).click();
  await s1.page.getByText(`Отмечен(а): ${linkName}`).first().waitFor({ timeout: 15000 });
  const { data: remarked } = await db.from('project_applications').select('status').eq('id', linkApp.id).single();
  check('manual mark on the project page', remarked.status === 'attended');

  // 10f. Hours of the past project: the organization coordinator declines one
  // person's hours and then confirms that person. The other two keep waiting
  // for the project coordinator, who confirms them in e2e-part4b.cjs.
  const certsBefore = (await db.from('certificates').select('id', { count: 'exact', head: true })).count;
  const { data: waitingRows } = await db.from('project_applications').select('id,volunteer_id').eq('project_id', foodId).eq('status', 'attended').order('applied_at');
  const waiting = waitingRows.length;
  const oneName = await nameOf(waitingRows[0].volunteer_id);
  await s1.page.goto(`${BASE}/coordinator/projects/${foodId}?tab=hours`, { waitUntil: 'networkidle' });
  check('the hours tab offers «Подтвердить всем» for everyone waiting', (await s1.page.getByRole('button', { name: `Подтвердить всем · ${waiting}` }).count()) === 1, `${waiting}`);
  await s1.page.getByRole('button', { name: `Не подтверждать часы: ${oneName}` }).click();
  await s1.page.getByText(`Часы не подтверждены: ${oneName}`).first().waitFor({ timeout: 15000 });
  await s1.page.waitForLoadState('networkidle');
  const { data: declined } = await db.from('volunteer_hours').select('status').eq('project_id', foodId).eq('volunteer_id', waitingRows[0].volunteer_id).single();
  await s1.page.getByRole('button', { name: `Подтвердить часы: ${oneName}` }).click();
  await s1.page.getByText('Часы подтверждены: 1').first().waitFor({ timeout: 15000 });
  const { count: stillAttended } = await db.from('project_applications').select('id', { count: 'exact', head: true }).eq('project_id', foodId).eq('status', 'attended');
  const { data: confirmedRow } = await db.from('project_applications').select('status').eq('id', waitingRows[0].id).single();
  const certsAfter = (await db.from('certificates').select('id', { count: 'exact', head: true })).count;
  check('declining and then confirming one person completes the application and issues a certificate',
    waiting === 3 && declined.status === 'rejected' && confirmedRow.status === 'completed' && stillAttended === waiting - 1 && certsAfter === certsBefore + 1,
    `${oneName}: ${declined.status} -> ${confirmedRow.status}, certificates ${certsBefore} -> ${certsAfter}`);

  // 10g. A project created in the form belongs to the organization and reaches its members.
  const formTitle = `Е2Е субботник ${Date.now()}`;
  await s1.page.goto(BASE + '/coordinator/projects/new', { waitUntil: 'networkidle' });
  check('form shows the organization read-only', (await s1.page.locator('main').innerText()).includes('Организация: Демо · Помощь людям'));
  await s1.page.fill('#project-title', formTitle);
  await s1.page.fill('#project-description', 'Убираем двор вместе с жителями района и сажаем цветы.');
  await s1.page.selectOption('#project-category', 'Экология');
  await s1.page.selectOption('#project-city', 'Алматы');
  await s1.page.fill('#project-address', 'ул. Демо, 1 (вымышленный адрес)');
  await s1.page.fill('#project-start', '2030-05-12T10:00'); await s1.page.fill('#project-end', '2030-05-12T14:00');
  await s1.page.fill('#project-whatsapp', 'https://chat.whatsapp.com/DemoE2E');
  await s1.page.selectOption('#project-status', 'published');
  await Promise.all([s1.page.waitForURL(/\/coordinator\/projects\/[0-9a-f-]{36}$/), s1.page.getByRole('button', { name: 'Создать проект' }).click()]);
  const { data: created } = await db.from('projects').select('status,organization_id,organizations(name)').eq('title', formTitle).single();
  check('created project belongs to the organization and is published', created.status === 'published' && created.organizations.name === 'Демо · Помощь людям');
  for (const [email, expected] of [['volunteer01@demo.qamqor.test', 1], ['volunteer02@demo.qamqor.test', 0]]) {
    const m = await session(browser, email);
    await m.page.goto(BASE + '/dashboard', { waitUntil: 'networkidle' });
    check(`${email.split('@')[0]} ${expected ? 'sees' : 'does not see'} it in «Мои организации»`, (await m.page.getByText(formTitle).count()) === expected);
    await m.ctx.close();
  }

  // 10h. Other organizations' staff cannot open this organization's staff pages.
  const eco = await session(browser, 'head.eco@demo.qamqor.test');
  const v01Id = await userId('volunteer01@demo.qamqor.test');
  for (const path of [`/coordinator/projects/${fairId}`, `/coordinator/projects/${fairId}/edit`, `/coordinator/volunteers/${v01Id}`]) {
    // The (app) loading boundary streams the page, so the status stays 200; the not-found page is what counts.
    await eco.page.goto(BASE + path, { waitUntil: 'networkidle' });
    const body = await eco.page.locator('main').innerText();
    check(`head.eco gets «Страница не найдена» on ${path.replace(/[0-9a-f-]{36}/, ':id')}`, body.includes('Страница не найдена') && !body.includes('Ярмарка') && !body.includes('Айгерим'));
  }
  await eco.page.goto(`${BASE}/projects/${fairId}`, { waitUntil: 'networkidle' });
  check('public page has no manage bar for other organizations', (await eco.page.getByRole('link', { name: 'Управлять проектом' }).count()) === 0);
  await eco.ctx.close();
  await s1.page.goto(`${BASE}/projects/${fairId}`, { waitUntil: 'networkidle' });
  check('public page shows «Управлять проектом» to staff', (await s1.page.getByRole('link', { name: 'Управлять проектом' }).count()) === 1);

  // 10i. Volunteers: search and detail.
  await s1.page.goto(`${BASE}/coordinator/volunteers?q=${encodeURIComponent('Айгерим')}`, { waitUntil: 'networkidle' });
  text = await s1.page.locator('main').innerText();
  check('volunteer search finds one person', text.includes('Волонтёры · 1') && text.includes('Айгерим Сейткали'));
  await s1.page.getByRole('link', { name: /Айгерим Сейткали/ }).first().click(); await s1.page.waitForURL(/volunteers\/[0-9a-f-]{36}/); await s1.page.waitForLoadState('networkidle');
  text = await s1.page.locator('main').innerText();
  // Part 4: an approved or attended participant's phone is shown; the e-mail never is.
  check('volunteer page shows history and the phone, never the e-mail', text.includes('Заявки в проекты организации') && text.includes('Ярмарка вещей') && text.includes('Телефон') && /\+7 ?700/.test(text) && !/@demo\.qamqor\.test/.test(text));
  check('staff screens without console errors', s1.errors.length === 0, s1.errors.join(' | ').slice(0, 300));
  await s1.ctx.close();

  // 10j. No horizontal scroll at 360 px on the staff screens.
  const narrow = await session(browser, help, { width: 360, height: 780 });
  const wide = [];
  for (const path of ['/cabinet', `/coordinator/applications?project=${fairId}`, '/coordinator/projects', `/coordinator/projects/${fairId}`, `/coordinator/projects/${foodId}?tab=hours`, '/coordinator/projects/new', '/coordinator/volunteers', '/coordinator/organization', '/coordinator/more', '/profile']) {
    await narrow.page.goto(BASE + path, { waitUntil: 'networkidle' });
    if (!(await noHorizontalScroll(narrow.page))) wide.push(path);
  }
  check('no horizontal scroll at 360 px', wide.length === 0, wide.join(', '));
  await narrow.ctx.close();

  // 9. Same Almaty time on every screen in all three languages (Посадка деревьев: 10:00–14:00 Almaty).
  const trees = projects.find((p) => p.title === 'Посадка деревьев в парке Демо').id;
  for (const locale of ['ru', 'kk', 'en']) {
    const v = await session(browser, 'volunteer02@demo.qamqor.test', { locale, tz: 'America/Los_Angeles' });
    await v.page.goto(`${BASE}/projects/${trees}`, { waitUntil: 'networkidle' });
    const p = await v.page.locator('main').innerText();
    await v.page.goto(BASE + '/dashboard?tab=all', { waitUntil: 'networkidle' });
    const f = await v.page.locator('a', { hasText: 'Посадка деревьев' }).first().innerText();
    await v.page.goto(BASE + '/applications', { waitUntil: 'networkidle' });
    const ap = await v.page.locator('main').innerText();
    check(`${locale}: project page 10:00–14:00, feed card 10:00`, p.includes('10:00–14:00') && f.includes('10:00'), `${p.match(/.*10:00.*/)?.[0]} / ${f.replace(/\n/g, ' ').slice(0, 90)}`);
    check(`${locale}: /applications shows Almaty times`, !/\b(21|20|23):00\b/.test(ap));
    check(`${locale}: no console errors`, v.errors.length === 0, v.errors.join(' | ').slice(0, 200));
    await v.ctx.close();
  }

  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
