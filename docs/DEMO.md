# Demo accounts (local stack only)

> **Warning.** These accounts and the shared password exist only on your local Supabase stack after `npm run demo:reset`. The password is committed to this repository on purpose and is therefore public. `npm run demo:reset` and `demo:seed` refuse any address other than `127.0.0.1` or `localhost`.
>
> **The demo stand** has the same accounts (same e-mails, names, organizations and projects) with a different password that only the owner knows: the GitHub secret `STAND_DEMO_PASSWORD`, at least 16 characters. They are created there only by `npm run stand:seed` from the stand workflow, which refuses this local password. See [STAND.md](STAND.md).

**Shared password for every demo account:** `qamqor-demo-local`

**Consent.** Every demo account has agreed to the current privacy policy except `volunteer40`, who is sent to `/consent` on the first sign-in. Every profile is hidden (no public profile) until its owner turns it on in `/profile`.

Every e-mail uses the reserved test domain `demo.qamqor.test`; no message can leave your machine. Phone numbers are fake and start at `+7 700 000 00 01`. All names, organizations, projects and addresses are invented.

## Platform admin

| E-mail | Name |
| --- | --- |
| `admin@demo.qamqor.test` | Сауле Демо-Администратор |

## Roles

There are three roles, and they are decided by the database, not by the account's e-mail.

| Role | In the app | In the database | Who appoints | What they do |
| --- | --- | --- | --- | --- |
| Volunteer | «Волонтёр» | `profiles.role = volunteer`, member of organizations with role `volunteer` | signs up | Joins organizations, applies to projects, shows the QR, collects hours. |
| Project coordinator | «Координатор проекта» | a volunteer with a row in `project_coordinators` for one project | an organization coordinator, by name, from the organization's volunteers | In that project only: applications, check-in, attendance, hours, and six fields of the project (description, requirements, start, end, address, places). Everywhere else an ordinary volunteer. |
| Organization coordinator | «Координатор организации» | `profiles.role = coordinator` and role `head` in `organization_members` (at most one organization) | the platform admin, by e-mail | Everything in every project of the organization: creates, publishes, completes, cancels and deletes projects, assigns project coordinators, sees the organization's volunteers, corrects confirmed hours. |

The platform admin (`profiles.role = admin`) creates and hides organizations and appoints organization coordinators; the admin does not see applications, attendance or hours.

## Organizations and their coordinators

The three `head.*` accounts are organization coordinators. The three `coordinator.*` accounts kept their e-mails and names from earlier parts; they are now volunteer accounts, members of their organization and project coordinators of the projects named below. `volunteer01` is a second coordinator of today's event and also takes part in it.

| Organization | Organization coordinator | Project coordinator | Coordinates |
| --- | --- | --- | --- |
| Демо · Помощь людям | `head.help@demo.qamqor.test` (Бауыржан Әлиев) | `coordinator.help@demo.qamqor.test` (Айжан Токтарова) | «Ярмарка вещей для семей с детьми» (today) and «Сбор продуктовых наборов для пожилых» (past, hours waiting) |
| Демо · Помощь людям | | `volunteer01@demo.qamqor.test` (Айгерим Сейткали) | «Ярмарка вещей для семей с детьми», where she also has an approved application |
| Демо · Экология | `head.eco@demo.qamqor.test` (Жанна Мусина) | `coordinator.eco@demo.qamqor.test` (Ринат Хамитов) | «Посадка деревьев в парке Демо» |
| Демо · Животные | `head.animals@demo.qamqor.test` (Серік Байтұрсынов) | `coordinator.animals@demo.qamqor.test` (Лейла Ахмедова) | «Выгул собак из приюта» |

One upcoming project of each organization has no project coordinator, so its organization coordinators run it: «Чтение книг в доме престарелых», «Пункт раздельного сбора на фестивале» and «День открытых дверей в приюте».

## Volunteers

Volunteers 01–21 belong to one organization, 22–35 to two or three, and 36–40 to none. Those five have not finished onboarding, so signing in sends them to the organization picker. Volunteers 41–60 belong to «Помощь людям» only, so that organization has 37 volunteer members: 36 numbered volunteers and `coordinator.help`.

| E-mail | Name | Organizations |
| --- | --- | --- |
| `volunteer01@demo.qamqor.test` | Айгерим Сейткали | Помощь людям |
| `volunteer02@demo.qamqor.test` | Нурлан Абенов | Экология |
| `volunteer03@demo.qamqor.test` | Дана Жумабекова | Животные |
| `volunteer04@demo.qamqor.test` | Ерлан Касымов | Помощь людям |
| `volunteer05@demo.qamqor.test` | Алия Нургалиева | Экология |
| `volunteer06@demo.qamqor.test` | Арман Тулегенов | Животные |
| `volunteer07@demo.qamqor.test` | Жанар Омарова | Помощь людям |
| `volunteer08@demo.qamqor.test` | Данияр Бекмуханов | Экология |
| `volunteer09@demo.qamqor.test` | Мадина Сарсенова | Животные |
| `volunteer10@demo.qamqor.test` | Тимур Ахметов | Помощь людям |
| `volunteer11@demo.qamqor.test` | Асель Калиева | Экология |
| `volunteer12@demo.qamqor.test` | Ержан Мухамедиев | Животные |
| `volunteer13@demo.qamqor.test` | Камила Искакова | Помощь людям |
| `volunteer14@demo.qamqor.test` | Руслан Жаксылыков | Экология |
| `volunteer15@demo.qamqor.test` | Айдана Ермекова | Животные |
| `volunteer16@demo.qamqor.test` | Санжар Утепов | Помощь людям |
| `volunteer17@demo.qamqor.test` | Томирис Бакытжанова | Экология |
| `volunteer18@demo.qamqor.test` | Алихан Сагинтаев | Животные |
| `volunteer19@demo.qamqor.test` | Динара Есенова | Помощь людям |
| `volunteer20@demo.qamqor.test` | Бекзат Нурмаганбетов | Экология |
| `volunteer21@demo.qamqor.test` | Анель Кенжебаева | Животные |
| `volunteer22@demo.qamqor.test` | Ильяс Байжанов | Экология, Животные |
| `volunteer23@demo.qamqor.test` | Жансая Турсынова | Животные, Помощь людям |
| `volunteer24@demo.qamqor.test` | Мирас Оспанов | Помощь людям, Экология, Животные |
| `volunteer25@demo.qamqor.test` | Сабина Ахметжанова | Экология, Животные |
| `volunteer26@demo.qamqor.test` | Олжас Иманбаев | Животные, Помощь людям |
| `volunteer27@demo.qamqor.test` | Алина Ким | Помощь людям, Экология, Животные |
| `volunteer28@demo.qamqor.test` | Максим Цой | Экология, Животные |
| `volunteer29@demo.qamqor.test` | Екатерина Иванова | Животные, Помощь людям |
| `volunteer30@demo.qamqor.test` | Артём Пак | Помощь людям, Экология, Животные |
| `volunteer31@demo.qamqor.test` | Аружан Шарипова | Экология, Животные |
| `volunteer32@demo.qamqor.test` | Нуржан Ибраев | Животные, Помощь людям |
| `volunteer33@demo.qamqor.test` | Малика Абдрахманова | Помощь людям, Экология, Животные |
| `volunteer34@demo.qamqor.test` | Ақжол Серікбаев | Экология, Животные |
| `volunteer35@demo.qamqor.test` | Әлия Құдайбергенова | Животные, Помощь людям |
| `volunteer36@demo.qamqor.test` | Ұлжан Өтегенова | — (не прошёл выбор организаций) |
| `volunteer37@demo.qamqor.test` | Ғалым Жүсіпов | — (не прошёл выбор организаций) |
| `volunteer38@demo.qamqor.test` | Іңкәр Нұрланқызы | — (не прошёл выбор организаций) |
| `volunteer39@demo.qamqor.test` | Дмитрий Ли | — (не прошёл выбор организаций) |
| `volunteer40@demo.qamqor.test` | Гүлнұр Сәрсенбаева | — (не прошёл выбор организаций; согласия ещё нет) |
| `volunteer41@demo.qamqor.test` | Нұрсұлтан Әбілов | Помощь людям |
| `volunteer42@demo.qamqor.test` | Айым Қасенова | Помощь людям |
| `volunteer43@demo.qamqor.test` | Ернұр Төлеуов | Помощь людям |
| `volunteer44@demo.qamqor.test` | Мөлдір Байғабылова | Помощь людям |
| `volunteer45@demo.qamqor.test` | Темірлан Ахатов | Помощь людям |
| `volunteer46@demo.qamqor.test` | Аяжан Сұлтанова | Помощь людям |
| `volunteer47@demo.qamqor.test` | Бауыржан Ермеков | Помощь людям |
| `volunteer48@demo.qamqor.test` | Лаура Жақсыбекова | Помощь людям |
| `volunteer49@demo.qamqor.test` | Ринат Сағындықов | Помощь людям |
| `volunteer50@demo.qamqor.test` | Диляра Хасанова | Помощь людям |
| `volunteer51@demo.qamqor.test` | Арсен Мұратов | Помощь людям |
| `volunteer52@demo.qamqor.test` | Зарина Алимова | Помощь людям |
| `volunteer53@demo.qamqor.test` | Еркебұлан Досжанов | Помощь людям |
| `volunteer54@demo.qamqor.test` | Камилла Нұрова | Помощь людям |
| `volunteer55@demo.qamqor.test` | Владислав Ким | Помощь людям |
| `volunteer56@demo.qamqor.test` | Асем Жұмаділова | Помощь людям |
| `volunteer57@demo.qamqor.test` | Дамир Рахимов | Помощь людям |
| `volunteer58@demo.qamqor.test` | Інжу Сейітова | Помощь людям |
| `volunteer59@demo.qamqor.test` | Алмас Құрманов | Помощь людям |
| `volunteer60@demo.qamqor.test` | Карина Оразбаева | Помощь людям |

## Projects

Dates are computed from the day you run the seed, so the demo never goes stale.

| Organization | Project | State |
| --- | --- | --- |
| Помощь людям | Сбор продуктовых наборов для пожилых | completed, three weeks ago; hours of three participants still wait for confirmation |
| Помощь людям | Ярмарка вещей для семей с детьми | published, today 09:00–19:00; 30 places, 24 approved (11 already checked in), 9 new applications |
| Помощь людям | Чтение книг в доме престарелых | published, in 4 days |
| Экология | Субботник у Большого Алматинского озера | completed, 9 days ago |
| Экология | Посадка деревьев в парке Демо | published, in 6 days |
| Экология | Пункт раздельного сбора на фестивале | published, in 5 days, **full** |
| Животные | Выгул собак из приюта | published, in 3 days |
| Животные | День открытых дверей в приюте | published, in 10 days |
| Животные | Фотосессия для котов из приюта | draft |

Applications exist in every status (pending, approved, rejected, attended, completed) and hours in every status (pending, confirmed, rejected). Achievements and certificates are issued by the database triggers from the confirmed hours.

## Trying the volunteer app

Each approved application has its own check-in code; the database creates it on approval and the volunteer sees it as a QR on `/qr`. The QR encodes `http://localhost:3000/checkin/<code>` (`NEXT_PUBLIC_APP_URL` + `/checkin/` + code); staff scan it in the app or open the link.

Good starting points:

| Account | What to look at |
| --- | --- |
| `volunteer33` | Feed with a "today" next-event card, an approved application and its QR for «Ярмарка вещей». |
| `volunteer10` | Already checked in today («Вы отмечены»), plus confirmed hours and a certificate from a past project. |
| `volunteer04` | One organization; apply to «Чтение книг в доме престарелых», then approve it as `head.help` in «Заявки»; the volunteer's `/qr` shows the code. |
| `volunteer23`, `volunteer24` | Pending applications (cancel them from the project page or `/applications`); `volunteer24` belongs to three organizations, so leaving one in `/profile` shows how many applications it will cancel. |
| `volunteer14` | «Пункт раздельного сбора на фестивале» is full: the bar shows «Мест нет». |
| `volunteer36`–`volunteer40` | No organizations: the organization picker, then an empty «Мои организации» feed; applying to a project joins its organization. |

## Trying the organization coordinator's cabinet

Sign in as `head.help@demo.qamqor.test`. On a phone-sized window you get the staff tab bar; from 1024px wide, the web cabinet with a sidebar.

| Where | What to try |
| --- | --- |
| «Сегодня» (`/cabinet`) | «Ярмарка вещей» is today: «Отмечено 11 из 24». Below it are the newest applications (approve or decline in place) and «Подтвердите часы» for the past project. |
| «Заявки» | Nine new applications to «Ярмарка вещей». Select several and approve them at once; the bar warns when you select more people than there are free places. |
| Scanner (`/coordinator/scan`) | Needs a camera and https on a real phone (see docs/LOCAL.md). On a laptop, open the QR of `volunteer33` on `/qr` on a second device, or copy its link and open `/checkin/<code>` as staff. |
| Project page → «Участники» | Mark people by hand, undo a mark. |
| «Сбор продуктовых наборов» → «Часы» | Three participants wait for hours; change one value and «Подтвердить всем», or «Не подтверждать». «Исправить» on a confirmed row changes or cancels the hours with a reason; only an organization coordinator has this button. |
| A project page → «Координаторы проекта» | «Назначить координатора» opens a search by name over the organization's volunteers; a tap assigns. «Убрать» asks first and takes the access away at once. With nobody assigned the block says «Координаторов пока нет. Проект ведёте вы.» |
| «Проекты» | Every project shows «Координаторы: …» or «Без координатора». |
| A project → «Редактировать» | The places field says «Уже занято мест: N. Меньше поставить нельзя.»; changing the time of a published project with approved people shows a warning above «Сохранить». |
| «Организация» | The team lists the organization coordinators, read-only: the platform admin appoints them. |
| «Проекты» → «Создать проект» | The form shows «Организация: Демо · Помощь людям»; publish it and sign in as `volunteer01` to see it in «Мои организации». |
| «Волонтёры» | Search by name, open a volunteer to see their history with the organization. The phone shows only while the volunteer has an approved, attended or completed application here; e-mails are never shown. |

`head.eco` and `head.animals` see only their own organizations; a code from another organization shows «Код не найден или относится к другому проекту».

## Trying the project coordinator

Sign in as `coordinator.help@demo.qamqor.test`. It is a volunteer account: the five volunteer tabs stay, and the staff pages of the assigned projects open inside the same shell with a link back to «Координирую».

| Where | What to try |
| --- | --- |
| «Лента» (`/dashboard`) | Above the feed, a white card «Вы координатор проекта» with the nearest project, «Новых заявок: 9» and «Открыть». |
| «Координирую» (`/coordinating`) | Today's event with «Сканировать QR» and «Список участников»; «Мои проекты»; «Подтвердите часы» for the past project; «Прошедшие». Also reachable from the row «Координирую» in «Профиль». |
| «Ярмарка вещей» → «Заявки» | Approve several of the nine new applications at once, as an organization coordinator would. |
| «Ярмарка вещей» → «Участники» | Mark and unmark by hand; a call button only for approved and checked-in people. The scanner and `/checkin/<code>` work for codes of this project; a code of any other project says «Код не найден или относится к другому проекту». |
| «Сбор продуктовых наборов» → «Часы» | Confirm the three waiting hours. There is no «Исправить» on confirmed rows. |
| «Ярмарка вещей» → «Редактировать» | Description, requirements, start, end, address and places can be changed; the title, category, hours, cover, chat link and publishing are read-only. |
| What is closed | `/coordinator/projects`, `/coordinator/volunteers`, `/coordinator/organization`, `/coordinator/more`, `/cabinet` and «Создать проект» lead back to «Координирую»; the staff page of «Чтение книг в доме престарелых» (same organization, not assigned) says «Страница не найдена». |
| Public page of «Ярмарка вещей» | The usual volunteer bar, and above it «Вы координатор этого проекта» with «Управлять». |
| As `volunteer01` | A coordinator of «Ярмарка вещей» with her own approved application: in «Заявки» → «Одобрены» and in «Участники» her row has no checkbox and no buttons, with the note «Это ваша заявка. Её решает другой координатор.» Sign in as `coordinator.help` to mark her and confirm her hours. She still applies to projects of other organizations as an ordinary volunteer. |
| Taking the role away | As `head.help`, «Убрать» in «Координаторы проекта»: at the next page load the card on the feed and `/coordinating` are gone for that person. |

## Trying personal data

| Account | What to try |
| --- | --- |
| `volunteer40` | Sign in: `/consent` comes first; «Продолжить» needs the checkbox. |
| `volunteer02` | `/profile` → «Публичный профиль»: off by default. `/volunteers/<id>` shows the owner «Профиль скрыт…»; turn it on and open the link in a private window. |
| any volunteer | «Удалить аккаунт» at the bottom of `/profile` deletes it for good (run `npm run demo:reset` to get it back). Staff see a note instead. |
| `head.help` or `coordinator.help` | «Ярмарка вещей» → «Участники»: a call button per participant, the number as text from 1024px. A project coordinator gets phones for the assigned project only. |

The privacy page is `/privacy` (linked from the footer, sign-up, `/consent` and the profile). It is a draft: the operator name, contact and data location are placeholders in `src/config/legal.ts`. See [DATA.md](DATA.md) for who sees what.

## Trying the admin screens

Sign in as `admin@demo.qamqor.test`. The admin has a shell of its own: **Организации**, **Пользователи** and **Профиль**.

| Where | What to try |
| --- | --- |
| «Организации» (`/admin/organizations`) | A table from 1024px, cards on a phone: status, volunteers, team, projects and confirmed hours. |
| «Создать организацию» | The address (slug) is proposed from the name, Kazakh and Russian letters transliterated; a taken address says so. |
| An organization | Edit it; «Видимость» hides it (asks first): its projects leave the feed and its team sees «Кабинет недоступен». Organizations are never deleted. |
| «Команда» on an organization | «Назначить координатора организации» by the e-mail of an existing confirmed account (for example `volunteer41@demo.qamqor.test`), or remove one. There is no role choice: project coordinators are assigned by the organization coordinator on the project page. A person can be organization coordinator of one organization only, and appointing someone removes their project assignments. |
| «Пользователи» | Search by name or e-mail; organization coordinators show their organization, and a volunteer who coordinates projects shows «Координатор проекта · проектов: N». Volunteer accounts can be deleted, organization coordinators cannot. |

The admin does not see applications, attendance or hours of people.
