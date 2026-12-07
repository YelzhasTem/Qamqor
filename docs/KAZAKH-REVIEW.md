# Kazakh strings to review

Russian is the source language. The Kazakh copy was written without a native
speaker, so these strings are the ones we are least sure about. Please check
them first; everything else in `src/lib/i18n/dictionaries/` is worth a read too.

How to fix one: change the `kk` value in the file named in the key column
(`src/lib/i18n/dictionaries/<first part of the key>.ts`, except `marketing`,
`auth` and `organizations`, which are their own files). `npm run typecheck`
fails if a key goes missing.

| # | Part | Key | Russian | Kazakh now | What to check |
| --- | --- | --- | --- | --- | --- |
| 1 | 1 | marketing.hero.lead | …записывайтесь в два касания. | …екі рет басып жазылыңыз. | Natural way to say "in two taps". |
| 2 | 1 | marketing.forOrganizations.title | Учёт волонтёров без таблиц и чатов | Еріктілер есебі — кестесіз және чатсыз | Reads like a slogan? |
| 3 | 1 | marketing.organizations.title | Организации на Qamqor | Qamqor платформасындағы ұйымдар | Shorter form possible? |
| 4 | 1 | marketing.hero.forOrganizations | Для организаций | Ұйымдарға | "For organizations" as a link label. |
| 5 | 1 | marketing.howItWorks.steps.2.title | Получите часы и сертификат | Сағат пен сертификат алыңыз | |
| 6 | 1 | organizations.joined | Вступили | Қосылдыңыз | Button state after joining. |
| 7 | 1 | organizations.myOrganizationsCount | Вы состоите: {count} | Мүшесісіз: {count} | |
| 8 | 1 | organizations.staffRole.head, coordinator.organization.roles.head | Руководитель | Басшы | Staff role name; «Жетекші»? |
| 9 | 1 | statuses.hours.pending | Ждут подтверждения | Растауды күтуде | |
| 10 | 1 | statuses.hours.rejected | Не подтверждены | Расталмады | |
| 11 | 1 | statuses.application.attended | Участие отмечено | Қатысуы белгіленді | |
| 12 | 1 | statuses.project.cancelled | Отменён | Тоқтатылды | «Болдырылмады»? Must match #25. |
| 13 | 1 | auth.validation.fallback | Проверьте это поле | Бұл өрісті тексеріңіз | |
| 14 | 1 | auth.resendIn | Отправить повторно через {seconds} сек. | {seconds} сек. кейін қайта жіберуге болады | |
| 15 | 2 | volunteer.project.places | Свободно {free} из {total} мест | Бос орын: {free} / {total} | Same idea as #22; pick one wording for both. |
| 16 | 2 | volunteer.qr.attended | Вы отмечены | Сіз белгілендіңіз | |
| 17 | 2 | volunteer.bar.joinNotice | Вы вступите в организацию «{name}» | Сіз «{name}» ұйымына қосыласыз | |
| 18 | 2 | volunteer.profile.leaveCancels | Будет отменена {count} заявка на предстоящие события. | Алдағы іс-шараларға берілген {count} өтінім қайтарылады. | «қайтарылады» or «жойылады»? |
| 19 | 2 | (Intl) weekday abbreviations | пн вт ср чт пт сб вс | дс сс ср бс жм сб жс | Come from the browser's `kk-KZ` data; tell us if the app should spell its own. |
| 20 | 3, 4 | coordinator.common.checkedInAt, coordinator.scanner.checkedIn | Отмечен(а) в {time} | Белгіленген уақыты: {time} | Reworded in Part 4 so no case ending is attached to the time (was «{time}-де белгіленді»). Please check that the new wording reads naturally. |
| 21 | 3, 4 | coordinator.common.alreadyCheckedInAt, coordinator.scanner.already | Уже отмечен(а) в {time} | Бұрын белгіленген, уақыты: {time} | Reworded in Part 4 like #20 (was «{time}-де белгіленіп қойған»). |
| 22 | 3 | coordinator.common.places | Свободно {free} из {total} мест | {total} орынның {free} бос | See #15. |
| 23 | 3 | coordinator.today.progressLabel, coordinator.project.checkedInCount | Отмечено {done} из {total} | {total} адамның {done} белгіленді | |
| 24 | 3 | coordinator.shell.applicationsBadge | Заявки, {count} новых | Өтінімдер, жаңасы: {count} | Read aloud by screen readers on the tab. |
| 25 | 3 | coordinator.project.cancelProject | Отменить проект | Жобаны тоқтату | See #12. |
| 26 | 3 | coordinator.today.reject, coordinator.applications.reject | Отклонить | Қабылдамау | |
| 27 | 3 | coordinator.project.decline | Не подтверждать | Растамау | Hours not confirmed for one person. |
| 28 | 3 | coordinator.common.keep | Не сейчас | Қазір емес | Cancel button in confirmation sheets. |
| 29 | 3 | coordinator.common.forDate | на {date} | {date} күнге | "Application for 29 Nov". |
| 30 | 3 | coordinator.checkin.markPresent | Отметить присутствие | Қатысқанын белгілеу | |
| 31 | 3 | coordinator.shell.more | Ещё | Тағы | Tab bar label, very short space. |
| 32 | 3 | coordinator.form.validation.endBeforeStart | Окончание должно быть позже начала | Аяқталуы басталуынан кейін болуы керек | |
| 33 | 3 | ~~coordinator.admin.roleNotice~~ | — | — | Removed in Part 4 together with the role switch on /admin/users. |
| 34 | 3 | coordinator.project.staffBar | Вы в команде организации этого проекта | Сіз осы жоба ұйымының командасындасыз | |
| 35 | 4 | privacy.draftBanner | Черновик. Текст ещё не проверен юристом. | Алдын ала нұсқа. Мәтінді заңгер әлі тексерген жоқ. | «Жоба» would read as "project" in this app, so we used «Алдын ала нұсқа». Is there a better word for a draft document? |
| 36 | 4 | personal.consent.checkboxBefore + checkboxLink | Я согласен(на) на обработку персональных данных и принимаю политику конфиденциальности | Дербес деректерімді өңдеуге келісемін және мына құжатты қабылдаймын: құпиялылық саясаты | The link text is the last words, so the sentence ends with a colon before it. A legal reviewer may want the usual consent wording. |
| 37 | 4 | privacy.* | the whole /privacy page | the whole /privacy page | Written without a native speaker or a lawyer; please read the page as a whole. |
| 38 | 4 | personal.phone.profileHint | Телефон видят организации, которые одобрили вашу заявку. | Телефонды өтініміңізді мақұлдаған ұйымдар ғана көреді. | «ғана» (only) is added for clarity; check it does not change the meaning. |
| 39 | 4 | personal.corrections.corrected | Исправлено {date} | Түзетілді: {date} | Written with a colon so no ending attaches to the date. |
| 40 | 4 | personal.corrections.byOrganization | Исправлено организацией | Ұйым түзеткен | Short label under an hours entry. |
| 41 | 4 | personal.corrections.cancelHint | Часы и сертификат будут сняты, отметка о посещении останется. | Сағат пен сертификат алынады, қатысу белгісі қалады. | «алынады» for "removed"; maybe «жойылады» is clearer. |
| 42 | 4 | personal.certificate.intro, participated, contribution | Настоящим подтверждается, что … принял(а) участие в волонтёрском проекте … и внёс(ла) вклад в объёме {hours} волонтёрских часов | Осы сертификат растайды: … еріктілер жобасына қатысты … Еріктілік сағаттары: {hours} | The PDF certificate in Kazakh; the word order differs from Russian, so the hours are a separate line. |
| 43 | 4 | personal.hiddenOrganization.text | Организация скрыта администратором платформы. | Ұйымды платформа әкімшісі жасырды. | |
| 44 | 4 | admin.visibility.hideText | Её проекты исчезнут из ленты, команда потеряет доступ к кабинету. Данные сохранятся. | Оның жобалары лентадан жоғалады, командасы кабинетке кіре алмайды. Деректер сақталады. | |
| 45 | 4 | admin.team.removeText | {name} снова станет волонтёром и потеряет доступ к кабинету. | {name} қайтадан ерікті болады және кабинетке кіре алмайды. | The name is the subject, no ending attached. |
| 46 | 4 | coordinator.organization.contactAdmin | Чтобы изменить данные организации, напишите администратору платформы. | Ұйым деректерін өзгерту үшін платформа әкімшісіне жазыңыз. | New line from the Part 4 brief. |
