// Part 4b flows: roles by project. An organization coordinator assigns a
// volunteer to a project by name; a project coordinator handles applications,
// check-in, attendance and hours of that project only, edits six fields and
// stays an ordinary volunteer everywhere else; nobody decides on their own
// application; the old role name is gone from every screen.
// Runs after e2e.cjs and e2e-part4.cjs (npm run test:e2e) against a server on
// localhost:3000 and the demo data of npm run demo:reset. It also passes on
// its own right after demo:reset. Run demo:reset again afterwards.
const os = require('os');
const { chromium, BASE, login, newContext, collectErrors, noHorizontalScroll } = require('./lib.cjs');
const { writeQrVideo } = require('./fake-camera.cjs');
const { db, userId, userClient } = require('./db.cjs');

const HEAD = 'head.help@demo.qamqor.test'; // organization coordinator of «Демо · Помощь людям»
const PC = 'coordinator.help@demo.qamqor.test'; // project coordinator of today's fair and the past food drive
const V01 = 'volunteer01@demo.qamqor.test'; // second coordinator of the fair, who also takes part in it
const LAURA = 'volunteer48@demo.qamqor.test'; // a volunteer member who gets assigned here
const V01_NAME = 'Айгерим Сейткали';
const LAURA_NAME = 'Лаура Жақсыбекова';
const OWN_NOTE = 'Это ваша заявка. Её решает другой координатор.';

const results = [];
function check(name, ok, extra = '') { results.push({ name, ok }); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? '  ' + extra : ''}`); }

const allErrors = [];
async function session(browser, email, opts = {}) {
  const ctx = await newContext(browser, opts); const page = await ctx.newPage(); const errors = []; collectErrors(page, errors);
  await login(page, email); allErrors.push({ email, errors }); return { ctx, page, errors };
}
const mainText = (page) => page.locator('main').innerText();
const bodyText = (page) => page.locator('body').innerText();
const toast = (page, text) => page.locator('[data-sonner-toast]', { hasText: text }).first().waitFor({ timeout: 15000 }).then(() => true, () => false);
const open = (page, path) => page.goto(BASE + path, { waitUntil: 'networkidle' });
const tabs = (page) => page.locator('nav[aria-label="Основное меню"]').filter({ visible: true }).first().getByRole('link').count();
const listCard = (page, id) => page.locator(`a[href="/coordinator/projects/${id}"]`).filter({ visible: true }).first();
const coordinatorCard = (page) => page.getByRole('region', { name: 'Вы координатор проекта' });
// The feed streams in after sign-in, so the card is awaited; '' when it never comes.
const cardText = async (page, name = 'Вы координатор проекта') => {
  const card = page.getByRole('region', { name });
  return (await card.waitFor({ timeout: 15000 }).then(() => true, () => false)) ? card.innerText() : '';
};
// What the database answers to a signed-in person: the stable code, or "ok".
const refusal = async (promise) => { const { error } = await promise; return error ? error.message : 'ok'; };

(async () => {
  const browser = await chromium.launch();
  const { data: projects } = await db.from('projects').select('id,title,organization_id');
  const project = (title) => projects.find((p) => p.title === title);
  const readingId = project('Чтение книг в доме престарелых').id;
  const fairId = project('Ярмарка вещей для семей с детьми').id;
  const foodId = project('Сбор продуктовых наборов для пожилых').id;
  const dogsId = project('Выгул собак из приюта').id;
  const helpOrgId = project('Ярмарка вещей для семей с детьми').organization_id;
  const [headId, pcId, v01Id, lauraId] = await Promise.all([HEAD, PC, V01, LAURA].map(userId));
  const nameOf = async (id) => (await db.from('profiles').select('full_name').eq('id', id).single()).data.full_name;
  const application = async (projectId, volunteerId) => (await db.from('project_applications').select('id,status,checkin_code,checked_in_by').eq('project_id', projectId).eq('volunteer_id', volunteerId).maybeSingle()).data;
  const taken = async (projectId) => (await db.from('project_applications').select('id', { count: 'exact', head: true }).eq('project_id', projectId).in('status', ['approved', 'attended', 'completed'])).count;

  // 1. The organization coordinator assigns a volunteer by name.
  const h = await session(browser, HEAD);
  await open(h.page, '/coordinator/projects');
  check('the projects list says «Без координатора» where nobody is assigned', (await listCard(h.page, readingId).innerText()).includes('Без координатора'));
  const fairLine = await listCard(h.page, fairId).innerText();
  check('the projects list names the coordinators of today\'s event', fairLine.includes('Координаторы:') && fairLine.includes(V01_NAME), fairLine.replace(/\s+/g, ' ').slice(-90));
  await open(h.page, `/coordinator/projects/${readingId}`);
  const block = h.page.locator('section[aria-labelledby="project-coordinators-title"]');
  check('the block «Координаторы проекта» starts empty', (await block.innerText()).includes('Координаторы проекта') && (await block.innerText()).includes('Координаторов пока нет. Проект ведёте вы.'));
  await block.getByRole('button', { name: 'Назначить координатора' }).click();
  const found = h.page.locator('#assign-coordinator-results');
  // volunteer02 belongs to another organization only.
  await h.page.fill('#assign-coordinator-search', 'Нурлан Абенов');
  check('a volunteer of another organization is not offered', await h.page.getByRole('dialog').getByText('Никого не нашли').waitFor({ timeout: 15000 }).then(() => true, () => false));
  await h.page.fill('#assign-coordinator-search', 'Лаура');
  const option = found.getByRole('button', { name: `Назначить координатором: ${LAURA_NAME}` });
  await option.waitFor({ timeout: 15000 });
  const foundText = await found.innerText();
  check('search by name finds the volunteer, with no phone or e-mail', foundText.includes(LAURA_NAME) && !/@|\+7/.test(foundText));
  const optionBox = await option.boundingBox();
  check('a found person is a button at least 44 px tall', !!optionBox && optionBox.height >= 44, `${Math.round(optionBox?.height ?? 0)}`);
  await option.click();
  check('assigning says «Назначен координатор: …»', await toast(h.page, `Назначен координатор: ${LAURA_NAME}`));
  check('the sheet marks her «Уже координатор» and she cannot be tapped again',
    await found.getByText('Уже координатор').first().waitFor({ timeout: 15000 }).then(() => true, () => false) && (await option.count()) === 0);
  await h.page.keyboard.press('Escape');
  await block.getByRole('button', { name: `Убрать координатора: ${LAURA_NAME}` }).waitFor({ timeout: 15000 });
  const { data: assignment } = await db.from('project_coordinators').select('assigned_by').eq('project_id', readingId).eq('user_id', lauraId).maybeSingle();
  check('the block lists her and the database records who assigned', (await block.innerText()).includes(LAURA_NAME) && assignment?.assigned_by === headId);
  await open(h.page, '/coordinator/projects');
  check('the projects list shows «Координаторы: …» for that project', (await listCard(h.page, readingId).innerText()).includes(`Координаторы: ${LAURA_NAME}`));

  // 2. That volunteer signs in: the feed card, «Координирую», the profile row
  // and the same five volunteer tabs.
  const l = await session(browser, LAURA);
  check('the new coordinator lands on the volunteer feed', new URL(l.page.url()).pathname === '/dashboard', l.page.url());
  check('the feed shows the card «Вы координатор проекта» with the project', (await cardText(l.page)).includes('Чтение книг в доме престарелых'));
  check('the five volunteer tabs are still there', (await tabs(l.page)) === 5, String(await tabs(l.page)));
  await Promise.all([l.page.waitForURL('**/coordinating'), coordinatorCard(l.page).getByRole('link', { name: 'Открыть' }).click()]);
  await l.page.getByRole('heading', { name: 'Мои проекты' }).waitFor({ timeout: 15000 });
  let text = await mainText(l.page);
  check('/coordinating lists the project under «Мои проекты»', text.includes('Координирую') && text.includes('Мои проекты') && text.includes('Чтение книг в доме престарелых'));
  check('/coordinating keeps the five tabs', (await tabs(l.page)) === 5);
  await open(l.page, '/profile');
  const profileRow = l.page.getByRole('region', { name: 'Координирую' });
  check('the profile has the row «Координирую» with the count', (await profileRow.count()) === 1 && (await profileRow.innerText()).includes('1 проект'));
  await open(l.page, `/coordinator/projects/${readingId}`);
  text = await mainText(l.page);
  check('the project page opens inside the volunteer app with the four actions',
    (await tabs(l.page)) === 5 && text.includes('Это вы')
    && (await Promise.all([/^Заявки/, /^Редактировать$/, /^Сканировать QR$/, /^Страница проекта$/].map((name) => l.page.locator('main').getByRole('link', { name }).filter({ visible: true }).count()))).every((n) => n === 1));
  check('a project coordinator cannot assign or remove coordinators', (await l.page.getByRole('button', { name: /Назначить координатора|Убрать координатора/ }).count()) === 0
    && (await refusal((await userClient(LAURA)).rpc('assign_project_coordinator', { target_project: readingId, target_user: v01Id }))) === 'not_allowed');

  // 3. A coordinator's own application: volunteer01 coordinates today's fair
  // and takes part in it. She cancels and applies again, so the application
  // waits for a decision.
  const v = await session(browser, V01);
  check('volunteer01 sees the card for today\'s fair', (await cardText(v.page)).includes('Ярмарка вещей'));
  await open(v.page, `/projects/${fairId}`);
  text = await bodyText(v.page);
  check('the public page says «Вы координатор этого проекта» with «Управлять»', text.includes('Вы координатор этого проекта')
    && (await v.page.getByRole('link', { name: 'Управлять', exact: true }).getAttribute('href')) === `/coordinator/projects/${fairId}`);
  await v.page.getByRole('button', { name: 'Отменить', exact: true }).click();
  await v.page.getByRole('dialog').getByRole('button', { name: /Отменить/ }).first().click();
  await v.page.getByRole('button', { name: 'Записаться' }).waitFor({ timeout: 15000 });
  await v.page.getByRole('button', { name: 'Записаться' }).click();
  await v.page.getByText('На рассмотрении').first().waitFor({ timeout: 15000 });
  let own = await application(fairId, v01Id);
  await open(v.page, `/coordinator/applications?project=${fairId}`);
  text = await mainText(v.page);
  check('her own application is listed without a checkbox, with the note',
    own.status === 'pending' && text.includes(V01_NAME) && text.includes(OWN_NOTE) && (await v.page.getByLabel(`Выбрать: ${V01_NAME}`, { exact: true }).count()) === 0
    && (await v.page.getByRole('checkbox', { name: /^Выбрать: / }).filter({ visible: true }).count()) > 0);
  const asV01 = await userClient(V01);
  check('the database refuses approving her own application', (await refusal(asV01.rpc('set_application_status', { application_ids: [own.id], new_status: 'approved' }))) === 'own_application');

  // 4. The project coordinator of today's event: «Координирую», applications,
  // phones only after approval.
  const p = await session(browser, PC);
  const pcCard = await cardText(p.page);
  check('the project coordinator lands on the volunteer feed with the card', new URL(p.page.url()).pathname === '/dashboard' && pcCard.includes('Ярмарка вещей') && /Новых заявок: \d+/.test(pcCard), pcCard.replace(/\s+/g, ' ').slice(0, 120));
  await open(p.page, '/coordinating');
  text = await mainText(p.page);
  check('/coordinating shows today\'s event, the scanner and the hours to confirm',
    text.includes('Ярмарка вещей') && text.includes('Сбор продуктовых наборов') && (await p.page.locator('main').getByRole('link', { name: /Сканировать QR/ }).count()) >= 1 && !text.includes('Чтение книг'));
  const asPc = await userClient(PC);
  const phonesBefore = (await asPc.rpc('project_phones', { target_project: fairId })).data.map((row) => row.id);
  await open(p.page, `/coordinator/applications?project=${fairId}`);
  text = await mainText(p.page);
  check('new applications show names and no phone', text.includes(V01_NAME) && (await p.page.locator('main a[href^="tel:"]').count()) === 0 && !/\+7 ?7\d\d/.test(text) && !phonesBefore.includes(v01Id));
  const { data: waitingFair } = await db.from('project_applications').select('volunteer_id').eq('project_id', fairId).eq('status', 'pending').neq('volunteer_id', v01Id).order('applied_at').limit(1);
  const otherName = await nameOf(waitingFair[0].volunteer_id);
  const takenBefore = await taken(fairId);
  for (const name of [V01_NAME, otherName]) await p.page.getByLabel(`Выбрать: ${name}`, { exact: true }).filter({ visible: true }).check();
  await p.page.getByRole('region', { name: 'Действия с выбранными заявками' }).getByRole('button', { name: 'Одобрить' }).click();
  check('bulk approve of two by the project coordinator', await toast(p.page, 'Одобрено: 2') && (await taken(fairId)) === takenBefore + 2, `${V01_NAME}, ${otherName}`);
  const phonesAfter = (await asPc.rpc('project_phones', { target_project: fairId })).data.map((row) => row.id);
  await open(p.page, `/coordinator/projects/${fairId}`);
  check('after approval the participant has a call button', phonesAfter.includes(v01Id) && (await p.page.getByRole('link', { name: `Позвонить: ${V01_NAME}` }).filter({ visible: true }).count()) === 1);
  const { data: pendingIds } = await db.from('project_applications').select('volunteer_id').eq('project_id', fairId).eq('status', 'pending');
  check('the database gives no phone of a pending applicant', pendingIds.length > 0 && pendingIds.every((row) => !phonesAfter.includes(row.volunteer_id)), `${pendingIds.length} pending`);

  // 5. volunteer01, now approved: her own row has no buttons anywhere and the
  // database refuses a self check-in.
  own = await application(fairId, v01Id);
  await open(v.page, `/coordinator/projects/${fairId}`);
  text = await mainText(v.page);
  check('in «Участники» her own row has the note and no mark or call button', own.status === 'approved' && text.includes(OWN_NOTE)
    && (await v.page.getByRole('button', { name: `Отметить: ${V01_NAME}` }).count()) === 0 && (await v.page.getByRole('link', { name: `Позвонить: ${V01_NAME}` }).count()) === 0
    && (await v.page.getByRole('button', { name: /^Отметить: / }).filter({ visible: true }).count()) > 0);
  check('the database refuses her own check-in, by hand and by code',
    (await refusal(asV01.rpc('set_application_status', { application_ids: [own.id], new_status: 'attended' }))) === 'own_application'
    && (await refusal(asV01.rpc('check_in', { code: own.checkin_code }))) === 'own_application');

  // 6. Check-in by the project coordinator: the scanner with a fake camera,
  // a code of another project, and marks by hand.
  const { data: toScan } = await db.from('project_applications').select('id,volunteer_id,checkin_code').eq('project_id', fairId).eq('status', 'approved').neq('volunteer_id', v01Id).order('applied_at').limit(1);
  const scanName = await nameOf(toScan[0].volunteer_id);
  const video = writeQrVideo(`${BASE}/checkin/${toScan[0].checkin_code}`, os.tmpdir() + '/qamqor-e2e-4b-qr.y4m');
  const camBrowser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${video}`] });
  const camCtx = await newContext(camBrowser); await camCtx.grantPermissions(['camera'], { origin: BASE });
  const cam = await camCtx.newPage(); const camErrors = []; collectErrors(cam, camErrors);
  await login(cam, PC);
  await open(cam, '/coordinator/scan');
  const scanned = await cam.locator('#scan-result').getByText(/Отмечен\(а\) в \d\d:\d\d/).waitFor({ timeout: 30000 }).then(() => true, () => false);
  const scannedRow = await application(fairId, toScan[0].volunteer_id);
  check('the project coordinator checks a volunteer in with the scanner', scanned && (await cam.locator('#scan-result').innerText()).includes(scanName) && scannedRow.status === 'attended' && scannedRow.checked_in_by === pcId, scanName);
  check('the scanner works without console errors', camErrors.filter((e) => !e.includes('navigator.vibrate')).length === 0, camErrors.join(' | ').slice(0, 200));
  await camBrowser.close();

  const { data: readingCodes } = await db.from('project_applications').select('checkin_code,volunteer_id').eq('project_id', readingId).eq('status', 'approved').limit(1);
  await open(p.page, '/checkin/no-such-code-000');
  const unknownPage = await mainText(p.page);
  await open(p.page, `/checkin/${readingCodes[0].checkin_code}`);
  const foreignPage = await mainText(p.page);
  check('a code of a project they do not coordinate looks like an unknown code', foreignPage === unknownPage && foreignPage.includes('Этот код сканирует координатор')
    && !foreignPage.includes(await nameOf(readingCodes[0].volunteer_id)) && (await refusal(asPc.rpc('check_in', { code: readingCodes[0].checkin_code }))) !== 'ok');

  await open(p.page, `/coordinator/projects/${fairId}`);
  await p.page.getByRole('button', { name: `Отметить: ${V01_NAME}` }).click();
  const marked = await toast(p.page, `Отмечен(а): ${V01_NAME}`);
  own = await application(fairId, v01Id);
  check('the other coordinator marks her by hand', marked && own.status === 'attended' && own.checked_in_by === pcId);
  await p.page.getByRole('button', { name: `Снять отметку: ${V01_NAME}` }).click();
  await p.page.getByRole('dialog').getByRole('button', { name: 'Снять отметку' }).click();
  const unmarked = await toast(p.page, `Отметка снята: ${V01_NAME}`);
  check('the mark is taken off by hand', unmarked && (await application(fairId, v01Id)).status === 'approved');
  await p.page.getByRole('button', { name: `Отметить: ${V01_NAME}` }).click();
  await p.page.getByRole('button', { name: `Снять отметку: ${V01_NAME}` }).waitFor({ timeout: 15000 });
  check('and put back', (await application(fairId, v01Id)).status === 'attended');

  // 7. Hours. Nobody confirms their own; the project coordinator confirms the
  // others and has no way to correct confirmed hours.
  await open(v.page, `/coordinator/projects/${fairId}?tab=hours`);
  text = await mainText(v.page);
  check('her own hours have no buttons and the database refuses them', text.includes(V01_NAME)
    && (await v.page.getByRole('button', { name: `Не подтверждать часы: ${V01_NAME}` }).count()) === 0
    && (await v.page.getByRole('button', { name: /^Не подтверждать часы: / }).filter({ visible: true }).count()) > 0
    && (await refusal(asV01.rpc('set_hours', { application_ids: [own.id], decision: 'confirm' }))) === 'own_application');
  const { count: attendedFair } = await db.from('project_applications').select('id', { count: 'exact', head: true }).eq('project_id', fairId).eq('status', 'attended');
  await open(p.page, `/coordinator/projects/${fairId}?tab=hours`);
  await p.page.getByRole('button', { name: `Подтвердить всем · ${attendedFair}` }).click();
  await p.page.getByRole('dialog').getByRole('button', { name: 'Подтвердить' }).click();
  const confirmedFair = await toast(p.page, `Часы подтверждены: ${attendedFair}`);
  const { data: ownHours } = await db.from('volunteer_hours').select('status,confirmed_by').eq('project_id', fairId).eq('volunteer_id', v01Id).maybeSingle();
  check('the other coordinator confirms her hours', confirmedFair && (await application(fairId, v01Id)).status === 'completed' && ownHours?.status === 'confirmed' && ownHours?.confirmed_by === pcId, `${attendedFair} confirmed`);

  const { count: waitingFood } = await db.from('project_applications').select('id', { count: 'exact', head: true }).eq('project_id', foodId).eq('status', 'attended');
  const certificatesBefore = (await db.from('certificates').select('id', { count: 'exact', head: true })).count;
  await open(p.page, `/coordinator/projects/${foodId}?tab=hours`);
  await p.page.getByRole('button', { name: `Подтвердить всем · ${waitingFood}` }).click();
  await p.page.getByRole('dialog').getByRole('button', { name: 'Подтвердить' }).click();
  const confirmedFood = await toast(p.page, `Часы подтверждены: ${waitingFood}`);
  const certificatesAfter = (await db.from('certificates').select('id', { count: 'exact', head: true })).count;
  check('on the past project the project coordinator confirms the waiting hours', confirmedFood && waitingFood > 0 && certificatesAfter === certificatesBefore + waitingFood, `${waitingFood} confirmed, certificates ${certificatesBefore} -> ${certificatesAfter}`);
  await p.page.waitForLoadState('networkidle');
  const { data: done } = await db.from('project_applications').select('id').eq('project_id', foodId).eq('status', 'completed').limit(1);
  check('a project coordinator has no «Исправить» and the database refuses a correction',
    (await p.page.getByRole('button', { name: /^Исправить часы:/ }).count()) === 0 && (await mainText(p.page)).includes('Исправить подтверждённые часы может только координатор организации.')
    && (await refusal(asPc.rpc('correct_hours', { application_id: done[0].id, new_hours: 1, reason: 'Проверка прав доступа' }))) === 'not_head');

  // 8. Everything else of the organization is closed to the same person.
  for (const path of [`/coordinator/projects/${readingId}`, `/coordinator/projects/${readingId}/edit`, `/coordinator/applications?project=${readingId}`]) {
    await open(p.page, path);
    text = await mainText(p.page);
    check(`project coordinator gets «Страница не найдена» on ${path.replace(/[0-9a-f-]{36}/, ':other')}`, text.includes('Страница не найдена') && !text.includes('Чтение книг')
      && (await p.page.locator('main').getByRole('link', { name: 'К моим проектам' }).getAttribute('href')) === '/coordinating');
  }
  for (const path of ['/cabinet', '/coordinator/projects', '/coordinator/projects/new', '/coordinator/volunteers', `/coordinator/volunteers/${v01Id}`, '/coordinator/organization', '/coordinator/more']) {
    await open(p.page, path);
    check(`project coordinator is sent from ${path.replace(/[0-9a-f-]{36}/, ':id')} to /coordinating`, new URL(p.page.url()).pathname === '/coordinating', p.page.url());
  }
  const { data: foreignRows } = await asPc.from('project_applications').select('id').eq('project_id', readingId);
  check('the database shows them no applications or people of another project',
    (foreignRows ?? []).length === 0 && (await refusal(asPc.rpc('project_people', { target_project: readingId }))) === 'not_staff'
    && (await refusal(asPc.rpc('set_org_staff', { target_org: helpOrgId, user_email: LAURA, new_role: 'head' }))) === 'not_allowed');

  // 9. Editing: six fields, the rest read-only; the time warning and the
  // places minimum.
  await open(p.page, `/coordinator/projects/${fairId}/edit`);
  const title = p.page.locator('#project-title');
  check('the form says what the organization coordinator changes, and the title is read-only',
    (await p.page.locator('#project-form-limited').innerText()).includes('меняет координатор организации') && (await title.getAttribute('readonly')) !== null && !(await title.isEditable())
    && (await p.page.locator('#project-status').count()) === 0 && (await p.page.locator('#project-whatsapp').getAttribute('readonly')) !== null && (await p.page.locator('input[type=file]').count()) === 0);
  const takenNow = await taken(fairId);
  check('the places field states the minimum', (await p.page.locator('#project-capacity-minimum').innerText()) === `Уже занято мест: ${takenNow}. Меньше поставить нельзя.`, `${takenNow}`);
  const description = `Демонстрационный проект. Описание обновил координатор проекта ${Date.now()}.`;
  await p.page.fill('#project-description', description);
  check('no time warning before the time changes', (await p.page.locator('#project-time-warning').count()) === 0);
  const endBefore = await p.page.inputValue('#project-end');
  const endAfter = endBefore.replace(/T(\d\d):(\d\d)/, (_, hh, mm) => (mm === '30' ? `T${hh}:45` : `T${hh}:30`));
  await p.page.fill('#project-end', endAfter);
  check('changing the time warns that nobody is notified', (await p.page.locator('#project-time-warning').innerText()).includes('Одобренные волонтёры не получат уведомление о новом времени. Напишите об этом в чат проекта.'), `${endBefore} -> ${endAfter}`);
  await p.page.fill('#project-capacity', String(takenNow - 1));
  await p.page.locator('form button[type=submit]').click();
  const refused = await p.page.locator('#project-capacity-error').waitFor({ timeout: 10000 }).then(() => true, () => false);
  check('fewer places than taken are refused in the form', refused && (await p.page.locator('#project-capacity-error').innerText()).includes(`Уже занято мест: ${takenNow}. Меньше поставить нельзя.`));
  await p.page.fill('#project-capacity', String(takenNow + 4));
  await Promise.all([p.page.waitForURL(new RegExp(`/coordinator/projects/${fairId}$`), { timeout: 20000 }), p.page.locator('form button[type=submit]').click()]);
  const { data: saved } = await db.from('projects').select('title,description,end_date,required_volunteers,status').eq('id', fairId).single();
  const almatyEnd = new Date(new Date(saved.end_date).getTime() + 5 * 3600 * 1000).toISOString().slice(0, 16);
  check('description, time and places are saved; the title and the status stay', saved.description === description && almatyEnd === endAfter && saved.required_volunteers === takenNow + 4
    && saved.title === 'Ярмарка вещей для семей с детьми' && saved.status === 'published', `${almatyEnd}, ${saved.required_volunteers} places`);
  check('the database refuses other fields and fewer places than taken',
    (await refusal(asPc.from('projects').update({ title: 'Другое название' }).eq('id', fairId).select('id'))) === 'field_not_allowed'
    && (await refusal(asPc.from('projects').update({ status: 'cancelled' }).eq('id', fairId).select('id'))) === 'field_not_allowed'
    && (await refusal(asPc.from('projects').update({ required_volunteers: takenNow - 1 }).eq('id', fairId).select('id'))) === 'capacity_below_taken');

  // The organization coordinator sees the same warning and the same minimum
  // in the full form.
  await open(h.page, `/coordinator/projects/${fairId}/edit`);
  const startBefore = await h.page.inputValue('#project-start');
  await h.page.fill('#project-start', startBefore.replace(/T(\d\d):(\d\d)/, (_, hh, mm) => (mm === '15' ? `T${hh}:00` : `T${hh}:15`)));
  check('the organization coordinator gets the full form with the same warning and minimum',
    (await h.page.locator('#project-form-limited').count()) === 0 && (await h.page.locator('#project-title').isEditable())
    && (await h.page.locator('#project-time-warning').count()) === 1 && (await h.page.locator('#project-capacity-minimum').innerText()).includes(`Уже занято мест: ${takenNow}.`));

  // 10. The same person in another organization is an ordinary volunteer.
  await open(v.page, `/projects/${dogsId}`);
  await v.page.getByRole('button', { name: 'Записаться' }).click();
  await v.page.getByText('На рассмотрении').first().waitFor({ timeout: 15000 });
  check('on another organization\'s project there is no coordinator line', !(await bodyText(v.page)).includes('Вы координатор этого проекта'));
  const animals = await session(browser, 'head.animals@demo.qamqor.test', { width: 1280, height: 900 });
  await open(animals.page, `/coordinator/applications?project=${dogsId}`);
  await animals.page.getByLabel(`Выбрать: ${V01_NAME}`, { exact: true }).filter({ visible: true }).check();
  await animals.page.getByRole('region', { name: 'Действия с выбранными заявками' }).getByRole('button', { name: 'Одобрить' }).click();
  await toast(animals.page, 'Одобрено: 1');
  await animals.ctx.close();
  const dogsApplication = await application(dogsId, v01Id);
  await open(v.page, `/qr?application=${dogsApplication.id}`);
  const qr = v.page.locator('svg[data-checkin-url]');
  check('she applies there as a volunteer, is approved and shows the QR', dogsApplication.status === 'approved' && (await qr.count()) === 1 && (await qr.getAttribute('data-checkin-url')) === `${BASE}/checkin/${dogsApplication.checkin_code}`
    && (await bodyText(v.page)).includes('Выгул собак'));
  await open(v.page, `/coordinator/projects/${dogsId}`);
  check('and cannot open that project\'s staff page', (await mainText(v.page)).includes('Страница не найдена') && !(await mainText(v.page)).includes('Выгул собак'));
  await open(v.page, '/dashboard');
  check('her five tabs and the card for her own project stay', (await cardText(v.page)).includes('Ярмарка вещей') && (await tabs(v.page)) === 5);

  // 11. The organization coordinator removes the project coordinator: the card
  // and «Координирую» are gone at the next page load.
  await open(l.page, '/dashboard');
  check('before removal the card is still there', (await cardText(l.page)).includes('Чтение книг'));
  await open(h.page, `/coordinator/projects/${readingId}`);
  await h.page.getByRole('button', { name: `Убрать координатора: ${LAURA_NAME}` }).click();
  check('removal asks first', (await h.page.getByRole('dialog').innerText()).includes('Убрать координатора?') && (await h.page.getByRole('dialog').innerText()).includes(LAURA_NAME));
  await h.page.getByRole('dialog').getByRole('button', { name: 'Убрать', exact: true }).click();
  check('removing says «Координатор убран: …»', await toast(h.page, `Координатор убран: ${LAURA_NAME}`));
  await l.page.reload({ waitUntil: 'networkidle' });
  await l.page.getByRole('radio', { name: 'Все проекты' }).waitFor({ timeout: 15000 });
  check('at the next page load the card is gone', (await coordinatorCard(l.page).count()) === 0 && (await tabs(l.page)) === 5);
  await open(l.page, '/coordinating');
  check('/coordinating sends her back to the feed', new URL(l.page.url()).pathname === '/dashboard', l.page.url());
  await open(l.page, `/coordinator/projects/${readingId}`);
  check('the project page is not found for her any more', (await mainText(l.page)).includes('Страница не найдена'));
  await open(l.page, '/profile');
  check('the profile row is gone too', (await l.page.getByRole('region', { name: 'Координирую' }).count()) === 0);
  await l.ctx.close();

  // 12. The role names. «Руководитель» is gone in all three languages.
  const admin = await session(browser, 'admin@demo.qamqor.test', { width: 1280, height: 900 });
  await open(admin.page, `/admin/organizations/${helpOrgId}`);
  text = await mainText(admin.page);
  check('the admin team block names «Координатор организации» and has no role choice', text.includes('Координатор организации') && text.includes('Назначить координатора организации') && (await admin.page.getByRole('radio', { name: /Координатор/ }).count()) === 0);
  await admin.ctx.close();
  const old = { ru: /руководител/i, kk: /басшы/i, en: /\bheads?\b/i };
  const roleName = { ru: 'Координатор организации', kk: 'Ұйым үйлестірушісі', en: 'Organization coordinator' };
  for (const locale of ['ru', 'kk', 'en']) {
    const seen = [];
    // The demo addresses (head.help@…) are not role names, so addresses are left out.
    const visit = async (s, paths) => { for (const path of paths) { await open(s.page, path); if (old[locale].test((await bodyText(s.page)).replace(/\S+@\S+/g, ''))) seen.push(path.replace(/[0-9a-f-]{36}/, ':id')); } };
    const a = await session(browser, 'admin@demo.qamqor.test', { locale, width: 1280, height: 900 });
    await visit(a, ['/admin/organizations', `/admin/organizations/${helpOrgId}`, '/admin/users']);
    await a.ctx.close();
    const s = await session(browser, HEAD, { locale });
    await visit(s, ['/cabinet', '/coordinator/more', '/profile', `/coordinator/projects/${foodId}?tab=hours`, '/coordinator/organization']);
    const organizationText = await mainText(s.page);
    await s.ctx.close();
    const anyone = await session(browser, 'volunteer05@demo.qamqor.test', { locale });
    await visit(anyone, ['/profile', '/privacy']);
    await anyone.ctx.close();
    check(`${locale}: no screen uses the old role name`, seen.length === 0, seen.join(', '));
    check(`${locale}: the team page names the role «${roleName[locale]}»`, organizationText.includes(roleName[locale]));
  }

  // 13. Kazakh and English on the new and changed screens.
  const copy = {
    kk: { card: 'Сіз жоба үйлестірушісісіз', title: 'Үйлестіремін', mine: 'Менің жобаларым', block: 'Жоба үйлестірушілері', limited: 'ұйым үйлестірушісі өзгертеді', line: 'Сіз осы жобаның үйлестірушісісіз', list: 'Үйлестірушілер:', back: 'Менің жобаларыма' },
    en: { card: 'You coordinate a project', title: 'Coordinating', mine: 'My projects', block: 'Project coordinators', limited: 'changed by an organization coordinator', line: 'You coordinate this project', list: 'Coordinators:', back: 'To my projects' },
  };
  for (const locale of ['kk', 'en']) {
    const c = copy[locale];
    const s = await session(browser, PC, { locale });
    const card = (await cardText(s.page, c.card)) ? 1 : 0;
    await open(s.page, '/coordinating');
    const coordinating = await mainText(s.page);
    await open(s.page, '/profile');
    const profile = await mainText(s.page);
    await open(s.page, `/coordinator/projects/${fairId}`);
    const page = await mainText(s.page);
    await open(s.page, `/coordinator/projects/${fairId}/edit`);
    const form = await s.page.locator('#project-form-limited').innerText();
    await open(s.page, `/projects/${fairId}`);
    const publicPage = await bodyText(s.page);
    await open(s.page, `/coordinator/projects/${readingId}`);
    const notFound = await mainText(s.page);
    const parts = { card: card === 1, coordinating: coordinating.includes(c.title) && coordinating.includes(c.mine), profile: profile.includes(c.title), block: page.includes(c.block), form: form.includes(c.limited),
      publicPage: publicPage.includes(c.line), notFound: notFound.includes(c.back), noRussian: ![coordinating, profile, page, form, notFound].some((value) => /Координирую|Координаторы проекта|Мои проекты|К моим проектам/.test(value)) };
    check(`${locale}: the project coordinator's screens are translated`, Object.values(parts).every(Boolean), Object.entries(parts).filter(([, ok]) => !ok).map(([key]) => key).join(', '));
    await s.ctx.close();
    const o = await session(browser, HEAD, { locale });
    await open(o.page, '/coordinator/projects');
    const list = await listCard(o.page, fairId).innerText();
    await open(o.page, `/coordinator/projects/${readingId}`);
    const empty = await o.page.locator('section[aria-labelledby="project-coordinators-title"]').innerText();
    check(`${locale}: the organization coordinator's list and block are translated`, list.includes(c.list) && empty.includes(c.block) && !/Координатор/.test(list + empty));
    await o.ctx.close();
  }

  // 14. No horizontal scroll at 360 px on the new and changed screens.
  {
    const wide = [];
    const walk = async (s, paths) => { for (const path of paths) { await open(s.page, path); if (!(await noHorizontalScroll(s.page))) wide.push(path.replace(/[0-9a-f-]{36}/, ':id')); } };
    const narrowPc = await session(browser, PC, { width: 360, height: 780 });
    await walk(narrowPc, ['/dashboard', '/coordinating', '/profile', `/coordinator/projects/${fairId}`, `/coordinator/projects/${fairId}?tab=hours`, `/coordinator/applications?project=${fairId}`,
      `/coordinator/applications?project=${fairId}&filter=approved`, `/coordinator/projects/${fairId}/edit`, `/projects/${fairId}`, `/coordinator/projects/${readingId}`, '/coordinator/scan']);
    await narrowPc.ctx.close();
    const narrowV01 = await session(browser, V01, { width: 360, height: 780 });
    await walk(narrowV01, [`/coordinator/projects/${fairId}`, `/coordinator/applications?project=${fairId}&filter=approved`]);
    await narrowV01.ctx.close();
    const narrowHead = await session(browser, HEAD, { width: 360, height: 780 });
    await walk(narrowHead, ['/coordinator/projects', `/coordinator/projects/${fairId}`, '/coordinator/organization', `/coordinator/projects/${fairId}/edit`]);
    await open(narrowHead.page, `/coordinator/projects/${readingId}`);
    await narrowHead.page.getByRole('button', { name: 'Назначить координатора' }).click();
    await narrowHead.page.locator('#assign-coordinator-results').waitFor({ timeout: 15000 });
    if (!(await noHorizontalScroll(narrowHead.page))) wide.push('assign sheet');
    await narrowHead.ctx.close();
    const narrowAdmin = await session(browser, 'admin@demo.qamqor.test', { width: 360, height: 780 });
    await walk(narrowAdmin, [`/admin/organizations/${helpOrgId}`, '/admin/users']);
    await narrowAdmin.ctx.close();
    check('no horizontal scroll at 360 px on the Part 4b screens', wide.length === 0, wide.join(', '));
  }

  await h.ctx.close(); await v.ctx.close(); await p.ctx.close();
  const noisy = allErrors.filter((entry) => entry.errors.length);
  check('no console errors in any session', noisy.length === 0, noisy.map((entry) => `${entry.email.split('@')[0]}: ${entry.errors[0]}`).join(' | ').slice(0, 300));

  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} Part 4b checks passed`);
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
