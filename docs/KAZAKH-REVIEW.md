# Kazakh strings to review

Russian is the source language. The Kazakh copy was written without a native
speaker, so these strings are the ones we are least sure about. Please check
them first; everything else in `src/lib/i18n/dictionaries/` is worth a read too.

How to fix one: change the `kk` value in the file named in the key column
(`src/lib/i18n/dictionaries/<first part of the key>.ts`, except `marketing`,
`auth` and `organizations`, which are their own files; `forOrganizations` lives in `for-organizations.ts`). `npm run typecheck`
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
| 8 | 1, 4b | organizations.staffRole.head, coordinator.organization.roles.head, admin.roles.head | Координатор организации | Ұйым үйлестірушісі | The role name since Part 4b (it was «Руководитель» / «Басшы»). Is «үйлестіруші» the usual word for a coordinator, or is «координатор» more natural? It is used on every screen, see #47. |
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
| 34 | 3, 4b | coordinator.project.staffBar | Вы координатор организации этого проекта | Сіз осы жоба ұйымының үйлестірушісісіз | Reworded in Part 4b. Is the ending «үйлестірушісісіз» right? |
| 35 | 4 | privacy.draftBanner | Черновик. Текст ещё не проверен юристом. | Алдын ала нұсқа. Мәтінді заңгер әлі тексерген жоқ. | «Жоба» would read as "project" in this app, so we used «Алдын ала нұсқа». Is there a better word for a draft document? |
| 36 | 4 | personal.consent.checkboxBefore + checkboxLink | Я согласен(на) на обработку персональных данных и принимаю политику конфиденциальности | Дербес деректерімді өңдеуге келісемін және мына құжатты қабылдаймын: құпиялылық саясаты | The link text is the last words, so the sentence ends with a colon before it. A legal reviewer may want the usual consent wording. |
| 37 | 4, 4b | privacy.* | the whole /privacy page | the whole /privacy page | Written without a native speaker or a lawyer; please read the page as a whole. Part 4b rewrote «Кто что видит» for the three roles. |
| 38 | 4, 4b | personal.phone.profileHint | Телефон видят координаторы проектов и организаций, которые одобрили вашу заявку. | Телефонды өтініміңізді мақұлдаған жобалар мен ұйымдардың үйлестірушілері ғана көреді. | Reworded in Part 4b. «ғана» (only) is added for clarity; check it does not change the meaning. |
| 39 | 4 | personal.corrections.corrected | Исправлено {date} | Түзетілді: {date} | Written with a colon so no ending attaches to the date. |
| 40 | 4 | personal.corrections.byOrganization | Исправлено организацией | Ұйым түзеткен | Short label under an hours entry. |
| 41 | 4 | personal.corrections.cancelHint | Часы и сертификат будут сняты, отметка о посещении останется. | Сағат пен сертификат алынады, қатысу белгісі қалады. | «алынады» for "removed"; maybe «жойылады» is clearer. |
| 42 | 4 | personal.certificate.intro, participated, contribution | Настоящим подтверждается, что … принял(а) участие в волонтёрском проекте … и внёс(ла) вклад в объёме {hours} волонтёрских часов | Осы сертификат растайды: … еріктілер жобасына қатысты … Еріктілік сағаттары: {hours} | The PDF certificate in Kazakh; the word order differs from Russian, so the hours are a separate line. |
| 43 | 4 | personal.hiddenOrganization.text | Организация скрыта администратором платформы. | Ұйымды платформа әкімшісі жасырды. | |
| 44 | 4 | admin.visibility.hideText | Её проекты исчезнут из ленты, команда потеряет доступ к кабинету. Данные сохранятся. | Оның жобалары лентадан жоғалады, командасы кабинетке кіре алмайды. Деректер сақталады. | |
| 45 | 4 | admin.team.removeText | {name} снова станет волонтёром и потеряет доступ к кабинету. | {name} қайтадан ерікті болады және кабинетке кіре алмайды. | The name is the subject, no ending attached. |
| 46 | 4 | coordinator.organization.contactAdmin | Чтобы изменить данные организации, напишите администратору платформы. | Ұйым деректерін өзгерту үшін платформа әкімшісіне жазыңыз. | New line from the Part 4 brief. |
| 47 | 4b | admin.roles.projectCoordinator, roles.block.title | Координатор проекта; Координаторы проекта | Жоба үйлестірушісі; Жоба үйлестірушілері | The second role name, see #8. |
| 48 | 4b | roles.ways.feedLabel, roles.ways.publicNote | Вы координатор проекта; Вы координатор этого проекта | Сіз жоба үйлестірушісісіз; Сіз осы жобаның үйлестірушісісіз | Card on the feed and a line on the project page. Same ending as #34. |
| 49 | 4b | roles.coordinating.title, roles.ways.profileRow | Координирую | Үйлестіремін | Title of the project coordinator's screen, a first-person verb in Russian. Would a noun («Үйлестіру») read better as a title? |
| 50 | 4b | roles.block.empty | Координаторов пока нет. Проект ведёте вы. | Әзірге үйлестірушілер жоқ. Жобаны өзіңіз жүргізесіз. | |
| 51 | 4b | roles.block.assigned, roles.block.removed | Назначен координатор: {name}; Координатор убран: {name} | Үйлестіруші тағайындалды: {name}; Үйлестіруші шығарылды: {name} | Written with a colon so no ending attaches to the name. «шығару» for "remove from the project"? |
| 52 | 4b | roles.block.removeText | Он сразу потеряет доступ к заявкам и отметке этого проекта. | Ол осы жобаның өтінімдері мен белгілеуіне қолжетімділіктен бірден айырылады. | Long; a simpler way to say "loses access at once"? |
| 53 | 4b | roles.block.already | Уже координатор | Үйлестіруші болып тұр | Label on a person who is already assigned. |
| 54 | 4b | roles.block.refine | Показаны первые {count}. Уточните имя. | Алғашқы {count} адам көрсетілді. Атын нақтылаңыз. | A noun follows the number, so no ending attaches to it. |
| 55 | 4b | roles.list.none | Без координатора | Үйлестірушісіз | Shown in the projects list. |
| 56 | 4b | roles.pages.ownApplication | Это ваша заявка. Её решает другой координатор. | Бұл сіздің өтініміңіз. Оны басқа үйлестіруші шешеді. | |
| 57 | 4b | roles.form.limited, roles.form.readOnlyField | Название, категорию, часы, обложку, чат и публикацию меняет координатор организации. | Атауын, санатын, сағатын, мұқабасын, чатын және жариялауды ұйым үйлестірушісі өзгертеді. | |
| 58 | 4b | roles.form.timeWarning | Одобренные волонтёры не получат уведомление о новом времени. Напишите об этом в чат проекта. | Мақұлданған еріктілерге жаңа уақыт туралы хабарлама келмейді. Бұл туралы жоба чатына жазыңыз. | |
| 59 | 4b | roles.form.capacityMinimum, coordinator.errors.capacity_below_taken | Уже занято мест: {count}. Меньше поставить нельзя. | Бос емес орындар: {count}. Бұдан аз қоюға болмайды. | «Бос емес орындар» for places taken; the number stands after a colon. |
| 60 | 4b | roles.team.note | Координаторов организации назначает администратор платформы. Координаторов проектов вы назначаете на странице проекта. | Ұйым үйлестірушілерін платформа әкімшісі тағайындайды. Жоба үйлестірушілерін жоба бетінде өзіңіз тағайындайсыз. | |
| 61 | 4b | admin.team.emailHint | Почта уже зарегистрированного аккаунта. Координаторов проектов назначает сам координатор организации. | Тіркелген аккаунттың поштасы. Жоба үйлестірушілерін ұйым үйлестірушісі өзі тағайындайды. | |
| 62 | 4b | admin.users.coordinates | Координатор проекта · проектов: {count} | Жоба үйлестірушісі · жобалар: {count} | The number stands after a colon. |
| 63 | 4b | coordinator.checkin.notFound | Код не найден или относится к другому проекту | Код табылмады немесе басқа жобаға тиесілі | |
| 64 | 4b | coordinator.errors.field_not_allowed, not_assigned | Это поле меняет координатор организации.; Этот человек не координатор этого проекта. | Бұл өрісті ұйым үйлестірушісі өзгертеді.; Бұл адам осы жобаның үйлестірушісі емес. | |
| 65 | 4b | personal.consent.lines.1 | Координаторы организации видят ваше имя и историю в её проектах, координатор проекта — только заявки на свой проект. Телефон они видят только после одобрения вашей заявки. | Ұйым үйлестірушілері оның жобаларындағы атыңыз бен тарихыңызды көреді, жоба үйлестірушісі тек өз жобасына берілген өтінімдерді көреді. Телефоныңызды олар өтініміңіз мақұлданғаннан кейін ғана көреді. | Shown before the consent checkbox. |
| 66 | 4b | personal.phone.beforeApply | После одобрения координаторы проекта и организации увидят ваш телефон. | Өтінім мақұлданғаннан кейін жоба мен ұйым үйлестірушілері телефоныңызды көреді. | Shown above the «Записаться» button. |
| 67 | 4b | organizations.staffCannotLeave, volunteer.errors.staff_cannot_leave | Координаторы организации не могут выйти сами. Обратитесь к администратору платформы. | Ұйым үйлестірушілері өздері шыға алмайды. Платформа әкімшісіне жүгініңіз. | |
| 68 | 5 | stand.bar | Демо-стенд. Люди и организации выдуманы. Не вводите настоящие данные. | Демо-стенд. Адамдар мен ұйымдар ойдан шығарылған. Нақты деректерді енгізбеңіз. | «Ойдан шығарылған» for «выдуманы»: natural, or «жасанды»? Takes two lines at 360 px. |
| 69 | 5 | stand.signUpNotice | Это демо-стенд: укажите выдуманные имя и телефон. Стенд регулярно очищается. | Бұл демо-стенд: ойдан шығарылған аты-жөн мен телефон нөмірін жазыңыз. Стенд үнемі тазартылып отырады. | «Тазартылып отырады» for «очищается». |
| 70 | 5 | stand.privacyNotice | Это демонстрационный стенд. Все аккаунты и данные на нём выдуманные и регулярно удаляются. | Бұл демонстрациялық стенд. Ондағы барлық аккаунттар мен деректер ойдан шығарылған және үнемі жойылып отырады. |  |
| 71 | 5 | forOrganizations.title, navLabel | {brand} для организаций; Организациям | Qamqor ұйымдарға арналған; Ұйымдарға | The heading and the header and footer link (same word as #4). |
| 72 | 5 | forOrganizations.lead | Один инструмент на весь путь волонтёра: от заявки до сертификата. | Еріктінің бүкіл жолына бір құрал: өтінімнен сертификатқа дейін. | «Еріктінің бүкіл жолына» for «на весь путь волонтёра». |
| 73 | 5 | forOrganizations.discuss, noContact | Обсудить пилот; Контакты появятся здесь в ближайшее время. | Пилотты талқылау; Байланыс деректері жақын арада осында пайда болады. | «Пилот» as a loanword, or «сынақ кезеңі»? |
| 74 | 5 | forOrganizations.works.items.0 | Проекты и заявки — …вы одобряете заявки по одной или списком. Больше людей, чем мест, система не пропустит. | Жобалар мен өтінімдер — …өтінімдерді бір-бірлеп немесе тізіммен мақұлдайсыз. Жүйе орын санынан артық адамды өткізбейді. |  |
| 75 | 5 | forOrganizations.works.items.1 | Отметка по QR — …Если камера подвела, отмечает вручную. | QR арқылы белгілеу — …Камера істемей қалса, қолмен белгілейді. | «Істемей қалса» for «подвела». |
| 76 | 5 | forOrganizations.works.items.2 | Часы и сертификаты — …Волонтёр видит их в разделе «Часы» и скачивает сертификат. | Сағаттар мен сертификаттар — …Ерікті оларды «Сағаттар» бөлімінен көріп, сертификатын жүктеп алады. |  |
| 77 | 5 | forOrganizations.works.items.3 | Координаторы проектов — Назначаете ответственного за событие из своих волонтёров. Он видит только свой проект. | Жоба үйлестірушілері — Іс-шараға жауапты адамды өз еріктілеріңіздің арасынан тағайындайсыз. Ол тек өз жобасын көреді. | «Іс-шара» for «событие» throughout the page. |
| 78 | 5 | forOrganizations.works.items.4 | Ваши данные видите только вы — …Телефон волонтёра виден только после одобрения заявки. | Деректеріңізді тек сіз көресіз — …Еріктінің телефоны өтінімі мақұлданғаннан кейін ғана көрінеді. |  |
| 79 | 5 | forOrganizations.works.items.5 | Три языка — …Работает в браузере телефона, ставить ничего не нужно. | Үш тіл — …Телефонның браузерінде жұмыс істейді, ештеңе орнатудың қажеті жоқ. |  |
| 80 | 5 | forOrganizations.screens.* | Как это выглядит; Снимки экрана демо-стенда на телефоне; три подписи к снимкам | Бұл қалай көрінеді; Демо-стендтің телефондағы скриншоттары; three captions | «Скриншот» as a loanword. |
| 81 | 5 | forOrganizations.pilot.steps | Показываем стенд…, это полчаса. / Заводим вашу организацию… / …мы рядом. / Через два месяца решаете, продолжать ли. | …бұл жарты сағат алады. / Ұйымыңызды және үйлестірушілерді жүйеге қосамыз. / …біз қасыңызда боламыз. / Екі айдан кейін жалғастыру-жалғастырмауды өзіңіз шешесіз. | No case ending is attached to a number: «жарты сағат», «екі айдан» are words. |
| 82 | 5 | forOrganizations.pilot.note | Пилот для первых организаций бесплатный. Взамен просим честную обратную связь. | Алғашқы ұйымдар үшін пилот тегін. Оның орнына шынайы пікіріңізді айтуыңызды сұраймыз. |  |
| 83 | 5 | forOrganizations.missing.text | Уведомлений волонтёрам, переноса базы из таблиц и отчётов с выгрузкой… | Еріктілерге хабарламалар, базаны кестелерден көшіру және жүктеп алуға болатын есептер әзірге жоқ… | The Russian is a fragment under the heading «Чего пока нет»; the Kazakh is a full sentence. |
| 84 | 5 | forOrganizations.data.text | Стенд работает на выдуманных данных. Перед подключением настоящей организации договоримся, где будут храниться её данные. | Стенд ойдан шығарылған деректермен жұмыс істейді. Нақты ұйымды қоспас бұрын оның деректері қайда сақталатынын келісіп аламыз. |  |
