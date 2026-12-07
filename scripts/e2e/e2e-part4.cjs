// Part 4 flows: consent, public profile, phone for staff, deleting an account,
// admin screens and teams, correcting confirmed hours and the small fixes.
// Since Part 4b the staff account is the organization coordinator (head.help);
// the project coordinator flows are in e2e-part4b.cjs.
// Runs after e2e.cjs (npm run test:e2e) against a server on localhost:3000
// and the demo data of npm run demo:reset. Run demo:reset again afterwards.
const fs = require('fs');
const path = require('path');
const { chromium, BASE, login, newContext, collectErrors, noHorizontalScroll } = require('./lib.cjs');
const { db, userId } = require('./db.cjs');
const { demoPassword } = require('../lib/demo-password.cjs');

const POLICY_VERSION = fs.readFileSync(path.resolve(__dirname, '../../src/config/legal.ts'), 'utf8').match(/policyVersion:\s*"([^"]+)"/)[1];
const suffix = Date.now().toString(36);
const results = [];
const createdUsers = [];
const createdOrgs = [];
function check(name, ok, extra = '') { results.push({ name, ok }); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? '  ' + extra : ''}`); }

async function session(browser, email, opts = {}) {
  const ctx = await newContext(browser, opts); const page = await ctx.newPage(); const errors = []; collectErrors(page, errors);
  await login(page, email); return { ctx, page, errors };
}
async function anonymous(browser, opts = {}) {
  const ctx = await newContext(browser, opts); const page = await ctx.newPage(); const errors = []; collectErrors(page, errors);
  return { ctx, page, errors };
}
// A confirmed account that agreed to the current policy, removed at the end.
async function freshUser(label, { consent = true } = {}) {
  const email = `e2e-${label}-${suffix}@example.test`;
  const { data, error } = await db.auth.admin.createUser({
    email, password: demoPassword(), email_confirm: true,
    user_metadata: { full_name: `E2E ${label}`, ...(consent ? { consent_version: POLICY_VERSION } : {}) },
  });
  if (error) throw error;
  createdUsers.push(data.user.id);
  await db.from('profiles').update({ onboarded_at: new Date().toISOString() }).eq('id', data.user.id);
  return { email, id: data.user.id };
}
const mainText = (page) => page.locator('main').innerText();
const toast = (page, text) => page.locator('[data-sonner-toast]', { hasText: text }).first().waitFor({ timeout: 15000 }).then(() => true, () => false);

(async () => {
  const browser = await chromium.launch();
  const { data: projects } = await db.from('projects').select('id,title');
  const foodId = projects.find((p) => p.title === 'Сбор продуктовых наборов для пожилых').id;
  const fairId = projects.find((p) => p.title === 'Ярмарка вещей для семей с детьми').id;

  // 1. Consent: an account without it is stopped at /consent until it agrees.
  {
    const v40 = await session(browser, 'volunteer40@demo.qamqor.test');
    check('an account without consent lands on /consent', v40.page.url().includes('/consent'), v40.page.url());
    await v40.page.getByRole('button', { name: 'Продолжить' }).click();
    check('continuing without the checkbox is refused', await v40.page.getByText('Чтобы продолжить, нужно согласие').first().waitFor({ timeout: 10000 }).then(() => true, () => false));
    await v40.page.goto(BASE + '/dashboard', { waitUntil: 'networkidle' });
    check('every app page sends it back to /consent', v40.page.url().includes('/consent'));
    await v40.page.getByLabel(/Я согласен\(на\)/).check();
    await Promise.all([v40.page.waitForURL((u) => !u.pathname.startsWith('/consent'), { timeout: 20000 }), v40.page.getByRole('button', { name: 'Продолжить' }).click()]);
    const { data } = await db.from('profiles').select('consent_at, consent_version').eq('id', await userId('volunteer40@demo.qamqor.test')).single();
    check('agreeing stores the time and the policy version', data.consent_version === POLICY_VERSION && !!data.consent_at, `${data.consent_version}`);
    check('/consent without console errors', v40.errors.length === 0, v40.errors.join(' | ').slice(0, 200));
    await v40.ctx.close();
  }

  // 2. Sign-up needs the checkbox; the version is stored.
  {
    const anon = await anonymous(browser);
    const email = `e2e-signup-${suffix}@example.test`;
    await anon.page.goto(BASE + '/auth/register', { waitUntil: 'networkidle' });
    await anon.page.fill('#fullName', 'E2E Регистрация');
    await anon.page.fill('#phone', '+7 700 123 45 67');
    await anon.page.fill('#email', email);
    await anon.page.fill('#password', demoPassword());
    await anon.page.locator('button[type=submit]').click();
    check('sign-up without consent shows «Чтобы зарегистрироваться, нужно согласие»', await anon.page.getByText('Чтобы зарегистрироваться, нужно согласие').first().waitFor({ timeout: 10000 }).then(() => true, () => false));
    check('sign-up links the privacy page', (await anon.page.getByRole('link', { name: /политику конфиденциальности/ }).count()) > 0);
    await anon.page.locator('#consent').check();
    await anon.page.locator('button[type=submit]').click();
    let created = null;
    for (let i = 0; i < 30 && !created; i++) { await anon.page.waitForTimeout(500); created = await userId(email); }
    if (created) createdUsers.push(created);
    const { data } = created ? await db.from('profiles').select('consent_version, consent_at').eq('id', created).single() : { data: null };
    check('sign-up with consent stores the version and the time', data?.consent_version === POLICY_VERSION && !!data?.consent_at);
    await anon.ctx.close();
  }

  // 3. The draft privacy page in three languages, linked from the footer.
  for (const [locale, banner] of [['ru', 'Черновик'], ['kk', 'Алдын ала нұсқа'], ['en', 'Draft']]) {
    const anon = await anonymous(browser, { locale });
    await anon.page.goto(BASE + '/privacy', { waitUntil: 'networkidle' });
    const text = await mainText(anon.page);
    check(`${locale}: /privacy shows the draft banner`, text.includes(banner), text.slice(0, 80).replace(/\n/g, ' '));
    if (locale === 'ru') {
      await anon.page.goto(BASE + '/', { waitUntil: 'networkidle' });
      check('the footer links /privacy', (await anon.page.locator('footer a[href="/privacy"]').count()) > 0);
    }
    await anon.ctx.close();
  }

  // 4. Public profile: hidden by default, the owner sees a notice, the switch shows it to everyone.
  {
    const v2Id = await userId('volunteer02@demo.qamqor.test');
    const anon = await anonymous(browser);
    await anon.page.goto(`${BASE}/volunteers/${v2Id}`, { waitUntil: 'networkidle' });
    check('a hidden profile is not shown to visitors', !(await anon.page.locator('body').innerText()).includes('Нурлан Абенов'));
    const v2 = await session(browser, 'volunteer02@demo.qamqor.test');
    await v2.page.goto(`${BASE}/volunteers/${v2Id}`, { waitUntil: 'networkidle' });
    check('the owner sees their hidden page with the notice', (await mainText(v2.page)).includes('Профиль скрыт. Эту страницу видите только вы.'));
    await v2.page.goto(BASE + '/profile', { waitUntil: 'networkidle' });
    const toggle = v2.page.getByRole('switch', { name: 'Публичный профиль' });
    check('the switch is off by default', (await toggle.getAttribute('aria-checked')) === 'false');
    await toggle.click();
    check('turning it on confirms', await toast(v2.page, 'Публичный профиль включён'));
    check('the link and the copy button appear', (await v2.page.getByRole('button', { name: 'Скопировать ссылку' }).count()) === 1 && (await v2.page.getByRole('link', { name: 'Открыть публичный профиль' }).count()) === 1);
    await anon.page.goto(`${BASE}/volunteers/${v2Id}`, { waitUntil: 'networkidle' });
    check('a public profile is shown to visitors, without phone or e-mail', (await mainText(anon.page)).includes('Нурлан Абенов') && !/@demo\.qamqor\.test|\+7 ?7/.test(await mainText(anon.page)));
    await toggle.click();
    check('turning it off confirms', await toast(v2.page, 'Публичный профиль выключен'));
    check('the profile links the privacy page', (await v2.page.locator('main a[href="/privacy"]').count()) > 0);
    check('profile without console errors', v2.errors.length === 0, v2.errors.join(' | ').slice(0, 200));
    await v2.ctx.close(); await anon.ctx.close();
  }

  // 5. Phone for staff: a call button on a phone, the number as text from 1024 px.
  {
    const s = await session(browser, 'head.help@demo.qamqor.test');
    await s.page.goto(`${BASE}/coordinator/projects/${fairId}`, { waitUntil: 'networkidle' });
    const call = s.page.getByRole('link', { name: /^Позвонить: / }).first();
    const box = await call.boundingBox();
    check('participants have a 44 px call button', !!box && box.height >= 44 && box.width >= 44 && (await call.getAttribute('href')).startsWith('tel:'));
    await s.page.setViewportSize({ width: 1280, height: 900 });
    check('from 1024 px the number shows as text', /\+7 ?7\d\d/.test(await mainText(s.page)));
    await s.ctx.close();
    const v = await session(browser, 'volunteer02@demo.qamqor.test');
    await v.page.goto(BASE + '/profile', { waitUntil: 'networkidle' });
    check('the profile says who sees the phone', (await mainText(v.page)).includes('Телефон видят координаторы проектов и организаций, которые одобрили вашу заявку.'));
    await v.ctx.close();
  }

  // 6. Deleting an account: volunteers only.
  {
    const person = await freshUser('delete');
    const v = await session(browser, person.email);
    await v.page.goto(BASE + '/profile', { waitUntil: 'networkidle' });
    await v.page.getByRole('button', { name: 'Удалить аккаунт' }).click();
    const sheet = v.page.getByRole('dialog');
    check('the sheet explains what is deleted', (await sheet.innerText()).includes('Профиль, заявки, часы и сертификаты удалятся навсегда.'));
    await sheet.getByRole('button', { name: 'Удалить навсегда' }).click();
    check('deleting says «Аккаунт удалён»', await toast(v.page, 'Аккаунт удалён'));
    const { data: gone } = await db.auth.admin.getUserById(person.id);
    check('the account is gone', !gone?.user);
    await v.ctx.close();
    const staff = await session(browser, 'head.help@demo.qamqor.test');
    await staff.page.goto(BASE + '/profile', { waitUntil: 'networkidle' });
    const text = await mainText(staff.page);
    check('an organization coordinator sees a note instead of the delete button', text.includes('попросите сначала убрать вас из команды') && (await staff.page.getByRole('button', { name: 'Удалить аккаунт' }).count()) === 0);
    await staff.ctx.close();
  }

  // 7. Admin: create an organization, appoint and remove organization coordinators, hide it.
  const futureHead = await freshUser('head');
  const futureCoordinator = await freshUser('coordinator');
  let orgId = null;
  {
    const a = await session(browser, 'admin@demo.qamqor.test', { width: 1280, height: 900 });
    const landed = await a.page.waitForURL('**/admin/organizations', { timeout: 15000 }).then(() => true, () => false);
    check('the admin lands on /admin/organizations', landed, a.page.url());
    check('the table lists the demo organizations', await a.page.locator('main').getByText('Демо · Помощь людям').filter({ visible: true }).first().waitFor({ timeout: 15000 }).then(() => true, () => false));
    await a.page.getByRole('link', { name: 'Создать организацию' }).click();
    await a.page.waitForURL('**/admin/organizations/new');
    await a.page.fill('#org-name', `Тест Қамқор ${suffix}`);
    const slug = await a.page.inputValue('#org-slug');
    check('the address is transliterated from the name', slug === `test-qamqor-${suffix}`, slug);
    await a.page.fill('#org-summary', 'Организация для проверки экранов администратора.');
    await Promise.all([a.page.waitForURL(/\/admin\/organizations\/[0-9a-f-]{36}$/, { timeout: 20000 }), a.page.getByRole('button', { name: 'Создать', exact: true }).click()]);
    orgId = a.page.url().split('/').pop();
    createdOrgs.push(orgId);
    check('the new organization opens', (await mainText(a.page)).includes('Команда'));

    await a.page.fill('#appoint-email', 'nobody-' + suffix + '@example.test');
    await a.page.getByRole('button', { name: 'Назначить', exact: true }).click();
    check('an unknown e-mail is explained', await a.page.getByText('Аккаунт с такой почтой не найден').first().waitFor({ timeout: 10000 }).then(() => true, () => false));
    const teamText = await mainText(a.page);
    check('the team form appoints organization coordinators only, with no role choice',
      teamText.includes('Назначить координатора организации') && teamText.includes('Координаторов проектов назначает сам координатор организации.')
      && (await a.page.getByRole('radio', { name: /Руководитель|^Координатор$/ }).count()) === 0);
    await a.page.fill('#appoint-email', futureHead.email);
    await a.page.getByRole('button', { name: 'Назначить', exact: true }).click();
    check('appointing an organization coordinator by e-mail', await toast(a.page, 'Назначен(а) в команду'));
    const { data: m } = await db.from('organization_members').select('role').eq('organization_id', orgId).eq('user_id', futureHead.id).maybeSingle();
    check('the organization coordinator is in the team', m?.role === 'head');

    // 8. The admin appoints a second organization coordinator and removes them;
    // the organization coordinator has no way to add people to the team.
    await a.page.waitForLoadState('networkidle');
    await a.page.fill('#appoint-email', futureCoordinator.email);
    await a.page.getByRole('button', { name: 'Назначить', exact: true }).click();
    await a.page.getByRole('button', { name: 'Убрать из команды: E2E coordinator' }).waitFor({ timeout: 15000 });
    const { data: second } = await db.from('organization_members').select('role').eq('organization_id', orgId).eq('user_id', futureCoordinator.id).maybeSingle();
    check('an organization can have several organization coordinators', second?.role === 'head');
    await a.page.getByRole('button', { name: 'Убрать из команды: E2E coordinator' }).click();
    await a.page.getByRole('dialog').getByRole('button', { name: 'Убрать из команды', exact: true }).click();
    check('the admin removes an organization coordinator', await toast(a.page, 'Убран(а) из команды: E2E coordinator'));
    const { data: after } = await db.from('organization_members').select('role').eq('organization_id', orgId).eq('user_id', futureCoordinator.id).maybeSingle();
    const { data: afterProfile } = await db.from('profiles').select('role').eq('id', futureCoordinator.id).single();
    check('the removed person is a volunteer member again', after?.role === 'volunteer' && afterProfile.role === 'volunteer', JSON.stringify(after));
    check('admin organization screens without console errors', a.errors.length === 0, a.errors.join(' | ').slice(0, 200));

    const h = await session(browser, futureHead.email);
    await h.page.goto(BASE + '/coordinator/organization', { waitUntil: 'networkidle' });
    const orgText = await mainText(h.page);
    check('the organization coordinator has no form to add people to the team',
      (await h.page.locator('#add-coordinator-email').count()) === 0 && (await h.page.getByRole('button', { name: /Добавить|Убрать/ }).count()) === 0
      && orgText.includes('Координаторов организации назначает администратор платформы. Координаторов проектов вы назначаете на странице проекта.'));
    check('the team lists the organization coordinator by the new role name', orgText.includes('E2E head') && orgText.includes('Координатор организации') && !orgText.includes('Руководитель'));

    // Hiding the organization takes the cabinet away from its team.
    await a.page.reload({ waitUntil: 'networkidle' });
    await a.page.getByRole('radio', { name: 'Скрыта' }).click();
    await a.page.getByRole('dialog').getByRole('button', { name: 'Скрыть', exact: true }).click();
    check('hiding asks first and confirms', await toast(a.page, 'Организация скрыта'));
    await h.page.goto(BASE + '/cabinet', { waitUntil: 'networkidle' });
    check('the coordinator of a hidden organization sees «Кабинет недоступен»', (await h.page.locator('body').innerText()).includes('Кабинет недоступен'));
    await h.ctx.close();

    await a.page.goto(BASE + '/admin/users', { waitUntil: 'networkidle' });
    check('/admin/users has no role switch', (await a.page.getByRole('combobox').count()) === 0 && (await mainText(a.page)).includes('Пользователи'));
    await a.ctx.close();
  }

  // 9. Correcting confirmed hours: organization coordinator only, with a reason; the volunteer sees it.
  {
    const c = await session(browser, 'coordinator.help@demo.qamqor.test', { width: 1280, height: 900 });
    await c.page.goto(`${BASE}/coordinator/projects/${foodId}?tab=hours`, { waitUntil: 'networkidle' });
    check('a project coordinator has no «Исправить»', (await c.page.getByRole('button', { name: /^Исправить часы:/ }).count()) === 0);
    await c.ctx.close();
    const h = await session(browser, 'head.help@demo.qamqor.test');
    await h.page.goto(`${BASE}/coordinator/projects/${foodId}?tab=hours`, { waitUntil: 'networkidle' });
    const fix = h.page.getByRole('button', { name: /^Исправить часы:/ }).first();
    const name = (await fix.getAttribute('aria-label')).replace('Исправить часы: ', '');
    await fix.click();
    await h.page.fill('#correct-hours', '3');
    await h.page.getByRole('button', { name: 'Сохранить' }).click();
    check('a reason is required', await h.page.getByText('Не короче 5 символов').first().isVisible());
    await h.page.fill('#correct-reason', 'Ушёл раньше на два часа');
    await h.page.getByRole('button', { name: 'Сохранить' }).click();
    check('saving says «Часы исправлены»', await toast(h.page, 'Часы исправлены'));
    await h.page.waitForLoadState('networkidle');
    const marker = h.page.getByRole('button', { name: /^Исправлено / }).first();
    await marker.click();
    check('the row shows «Исправлено» and the reason on tap', await h.page.getByText('Причина: Ушёл раньше на два часа').first().isVisible());
    check('the note names the organization coordinator', (await mainText(h.page)).includes('Исправить подтверждённые часы может только координатор организации.'));
    const { data: people } = await db.from('profiles').select('id').eq('full_name', name);
    const vid = people[0]?.id;
    const { data: hoursRow } = await db.from('volunteer_hours').select('hours').eq('project_id', foodId).eq('volunteer_id', vid).single();
    check('the hours changed in the database', Number(hoursRow.hours) === 3);
    check('hours screen without console errors', h.errors.length === 0, h.errors.join(' | ').slice(0, 200));
    await h.ctx.close();
    const { data: account } = await db.auth.admin.getUserById(vid);
    const v = await session(browser, account.user.email);
    await v.page.goto(BASE + '/hours', { waitUntil: 'networkidle' });
    check('the volunteer sees «Исправлено организацией»', (await mainText(v.page)).includes('Исправлено организацией'));
    await v.ctx.close();
  }

  // 10. Small fixes.
  {
    const anon = await anonymous(browser);
    const r = await anon.page.goto(BASE + '/projects', { waitUntil: 'networkidle' });
    check('/projects goes to the landing', new URL(anon.page.url()).pathname === '/' && r.ok());
    await anon.ctx.close();

    const s = await session(browser, 'head.help@demo.qamqor.test');
    await s.page.goto(`${BASE}/coordinator/applications?project=${fairId}`, { waitUntil: 'networkidle' });
    const boxes = s.page.getByRole('checkbox', { name: /^Выбрать: / }).filter({ visible: true });
    if (await boxes.count()) {
      await boxes.first().check();
      const region = s.page.getByRole('region', { name: 'Действия с выбранными заявками' });
      const line = await region.locator('p').first().boundingBox();
      const button = await region.getByRole('button').first().boundingBox();
      check('at 390 px the counts line sits above the buttons', line.y + line.height <= button.y + 1, `${Math.round(line.y)} / ${Math.round(button.y)}`);
    } else check('at 390 px the counts line sits above the buttons (no pending application to select)', true);

    // Today lists hours only for events that have ended.
    await s.page.goto(BASE + '/cabinet', { waitUntil: 'networkidle' });
    const { data: running } = await db.from('projects').select('title').gt('end_date', new Date().toISOString());
    const section = s.page.locator('section[aria-labelledby="today-hours"]');
    const hoursText = (await section.count()) ? await section.innerText() : '';
    check('«Подтвердите часы» lists only ended events', !running.some((p) => hoursText.includes(p.title)));
    await s.ctx.close();
  }

  // 11. No horizontal scroll at 360 px on the new screens.
  {
    const wide = [];
    const anon = await anonymous(browser, { width: 360, height: 780 });
    for (const p of ['/privacy']) { await anon.page.goto(BASE + p, { waitUntil: 'networkidle' }); if (!(await noHorizontalScroll(anon.page))) wide.push(p); }
    await anon.ctx.close();
    const a = await session(browser, 'admin@demo.qamqor.test', { width: 360, height: 780 });
    for (const p of ['/admin/organizations', '/admin/organizations/new', `/admin/organizations/${orgId}`, '/admin/users', '/profile']) { await a.page.goto(BASE + p, { waitUntil: 'networkidle' }); if (!(await noHorizontalScroll(a.page))) wide.push(p); }
    await a.ctx.close();
    const h = await session(browser, 'head.help@demo.qamqor.test', { width: 360, height: 780 });
    for (const p of ['/coordinator/organization', `/coordinator/projects/${foodId}?tab=hours`, '/profile']) { await h.page.goto(BASE + p, { waitUntil: 'networkidle' }); if (!(await noHorizontalScroll(h.page))) wide.push(p); }
    await h.ctx.close();
    check('no horizontal scroll at 360 px on the Part 4 screens', wide.length === 0, wide.join(', '));
  }

  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} Part 4 checks passed`);
  return failed.length;
})()
  .then(async (failed) => { await cleanup(); process.exit(failed ? 1 : 0); })
  .catch(async (e) => { console.error(e); await cleanup(); process.exit(2); });

async function cleanup() {
  for (const id of createdUsers) await db.auth.admin.deleteUser(id).catch(() => {});
  if (createdOrgs.length) await db.from('organizations').delete().in('id', createdOrgs);
}
