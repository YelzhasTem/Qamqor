import type { DictionaryShape } from "@/lib/i18n/types";

// /privacy. It describes what the product does after Part 4b, roles by
// project (see docs/DATA.md), and makes no legal claims. The access table
// says what the database decides for the three roles. {operatorName}, {operatorContact}
// and {dataLocation} come from src/config/legal.ts.

const ru = {
  title: "Политика конфиденциальности",
  draftBanner: "Черновик. Текст ещё не проверен юристом.",
  version: "Версия от {date}",
  intro: "Эта страница описывает, какие данные о вас хранит {brand}, кто их видит и как их удалить. Здесь написано только то, что продукт делает сейчас.",
  operator: {
    title: "Кто оператор",
    text: "Оператор персональных данных: {operatorName}. Связаться с оператором: {operatorContact}.",
  },
  data: {
    title: "Какие данные мы храним",
    items: [
      "Имя и фамилию, телефон и электронную почту, которые вы указали при регистрации.",
      "Пароль для входа. Им пользуется только сервис входа, ни один экран продукта его не показывает.",
      "Фото профиля и текст «О себе», если вы их добавили.",
      "Организации, в которых вы состоите, и вашу роль в них.",
      "Проекты, координатором которых вас назначили, и кто вас назначил.",
      "Заявки на проекты и их статусы, время отметки о посещении и того, кто её поставил.",
      "Волонтёрские часы, сертификаты, достижения и записи об исправлении часов.",
      "Время и версию политики, с которой вы согласились.",
      "Выбранный язык и данные входа хранятся в cookie вашего браузера.",
    ],
  },
  purpose: {
    title: "Зачем",
    items: [
      "Чтобы вы могли входить в аккаунт, вступать в организации и записываться на проекты.",
      "Чтобы координаторы проекта и организации могли рассмотреть заявку, отметить посещение и подтвердить часы.",
      "Чтобы координаторы могли позвонить вам по проекту, на который вас одобрили.",
      "Чтобы выдать сертификат и показать ваши часы и достижения.",
    ],
  },
  access: {
    title: "Кто что видит",
    intro: "Так устроены правила доступа в базе данных продукта.",
    who: "Кто",
    what: "Что видит",
    rows: [
      { who: "Вы", what: "Все свои данные: имя, телефон, почту, фото, «О себе», заявки, отметки, часы, сертификаты, достижения, исправления часов и проекты, которые вы координируете." },
      { who: "Координатор организации", what: "Его назначает администратор платформы. Видит имя, фото и общее число подтверждённых часов участников своей организации и тех, кто подал заявку на её проекты; ваши заявки, отметки о посещении, часы и сертификаты в проектах этой организации. Телефон — только пока у вас есть одобренная заявка в проекте этой организации или отметка о посещении там. Почту не видит никогда. Может исправить подтверждённые часы, указав причину; исправление сохраняется вместе с причиной, и вы его видите." },
      { who: "Координатор проекта", what: "Волонтёр, которому координатор организации поручил один проект. Видит имя, фото и общее число подтверждённых часов тех, кто подал заявку на этот проект; их заявки, отметки о посещении, часы и сертификаты в этом проекте. Телефон — только пока ваша заявка на этот проект одобрена или у вас есть отметка о посещении в нём. Ничего не видит о других проектах, не видит список волонтёров организации и вашу почту. Свою заявку, отметку и часы не решает сам и подтверждённые часы не исправляет." },
      { who: "Администратор платформы", what: "Имя, почту, роль, организацию, число проектов, которые человек координирует, и дату регистрации каждого аккаунта; организации, их команды и общие числа. Не видит ваши заявки, посещения и часы. Может удалить аккаунт волонтёра." },
      { who: "Другие волонтёры", what: "Ничего о вас, пока вы не включили публичный профиль." },
      { who: "Все, в том числе без входа", what: "Только если вы включили публичный профиль: имя, фото, «О себе», подтверждённые часы, завершённые проекты и достижения. Телефона и почты там нет. Публичный профиль выключен, пока вы сами его не включите." },
    ],
    coordinatorNote: "Если вас назначили координатором проекта, ваше имя и фото видят координаторы организации и другие координаторы этого проекта.",
    photoNote: "Фото хранится как файл с длинным случайным адресом. Открыть его может любой, у кого есть эта ссылка; продукт показывает её только тем, кому можно видеть ваше имя.",
    chatNote: "Чат проекта ведётся в WhatsApp. Это отдельный сервис: что видно там, определяют его правила.",
  },
  location: {
    title: "Где хранятся данные",
    text: "Данные и файлы хранятся: {dataLocation}.",
  },
  retention: {
    title: "Сколько хранятся",
    items: [
      "Пока существует ваш аккаунт.",
      "Автоматического удаления по сроку сейчас нет.",
      "Сроки хранения резервных копий пока не определены.",
    ],
  },
  deletion: {
    title: "Как удалить аккаунт и отозвать согласие",
    items: [
      "Волонтёр удаляет аккаунт сам: «Профиль» → «Удалить аккаунт». Удаляются профиль, членство в организациях, заявки, часы, сертификаты, достижения, исправления часов и фото. Места в проектах, на которые вас одобрили, освобождаются.",
      "Координатор проекта остаётся волонтёром и удаляет аккаунт так же; назначения на проекты удаляются вместе с аккаунтом.",
      "Координатор организации сначала просит администратора платформы убрать его из команды, после этого может удалить аккаунт.",
      "Отозвать согласие сейчас можно, удалив аккаунт или написав оператору.",
    ],
  },
  contacts: {
    title: "Контакты",
    text: "По вопросам о ваших данных пишите: {operatorContact}.",
  },
} as const;

type Privacy = DictionaryShape<typeof ru>;

const kk: Privacy = {
  title: "Құпиялылық саясаты",
  draftBanner: "Алдын ала нұсқа. Мәтінді заңгер әлі тексерген жоқ.",
  version: "Нұсқа күні: {date}",
  intro: "Бұл бетте {brand} сіз туралы қандай деректерді сақтайтыны, оларды кім көретіні және қалай жоюға болатыны жазылған. Мұнда өнім қазір не істейтіні ғана сипатталған.",
  operator: {
    title: "Оператор кім",
    text: "Дербес деректер операторы: {operatorName}. Байланыс: {operatorContact}.",
  },
  data: {
    title: "Біз қандай деректерді сақтаймыз",
    items: [
      "Тіркелу кезінде көрсеткен аты-жөніңіз, телефоныңыз және электрондық поштаңыз.",
      "Кіру құпиясөзі. Оны тек кіру қызметі пайдаланады, өнімнің ешбір экраны оны көрсетпейді.",
      "Егер қоссаңыз, профиль фотосы және «Өзіңіз туралы» мәтіні.",
      "Сіз мүше болған ұйымдар және ондағы рөліңіз.",
      "Сізді үйлестіруші етіп тағайындаған жобалар және сізді кім тағайындағаны.",
      "Жобаларға өтінімдер мен олардың мәртебесі, қатысу белгісінің уақыты және оны кім қойғаны.",
      "Еріктілік сағаттары, сертификаттар, жетістіктер және сағатты түзету жазбалары.",
      "Сіз келісім берген уақыт пен саясат нұсқасы.",
      "Таңдалған тіл мен кіру деректері браузеріңіздің cookie файлдарында сақталады.",
    ],
  },
  purpose: {
    title: "Не үшін",
    items: [
      "Аккаунтқа кіруіңіз, ұйымдарға қосылуыңыз және жобаларға жазылуыңыз үшін.",
      "Жоба мен ұйым үйлестірушілері өтінімді қарап, қатысуды белгілеп, сағатты растай алуы үшін.",
      "Үйлестірушілер сізді мақұлдаған жоба бойынша сізге қоңырау шала алуы үшін.",
      "Сертификат беру және сағаттарыңыз бен жетістіктеріңізді көрсету үшін.",
    ],
  },
  access: {
    title: "Кім нені көреді",
    intro: "Өнімнің дерекқорындағы қолжетімділік ережелері осылай құрылған.",
    who: "Кім",
    what: "Нені көреді",
    rows: [
      { who: "Сіз", what: "Өзіңіздің барлық деректеріңіз: аты-жөні, телефон, пошта, фото, «Өзіңіз туралы», өтінімдер, белгілер, сағаттар, сертификаттар, жетістіктер, сағат түзетулері және өзіңіз үйлестіретін жобалар." },
      { who: "Ұйым үйлестірушісі", what: "Оны платформа әкімшісі тағайындайды. Өз ұйымының мүшелері мен оның жобаларына өтінім бергендердің аты-жөнін, фотосын және расталған сағаттарының жалпы санын; осы ұйым жобаларындағы өтінімдеріңізді, қатысу белгілеріңізді, сағаттарыңыз бен сертификаттарыңызды көреді. Телефон — осы ұйымның жобасында мақұлданған өтініміңіз немесе қатысу белгіңіз болған кезде ғана. Поштаны ешқашан көрмейді. Расталған сағатты себебін көрсетіп түзете алады; түзету себебімен бірге сақталады, сіз оны көресіз." },
      { who: "Жоба үйлестірушісі", what: "Ұйым үйлестірушісі бір жобаны тапсырған ерікті. Осы жобаға өтінім бергендердің аты-жөнін, фотосын және расталған сағаттарының жалпы санын; олардың осы жобадағы өтінімдерін, қатысу белгілерін, сағаттары мен сертификаттарын көреді. Телефон — осы жобаға өтініміңіз мақұлданған немесе онда қатысу белгіңіз болған кезде ғана. Басқа жобалар туралы ештеңе көрмейді, ұйым еріктілерінің тізімін де, поштаңызды да көрмейді. Өз өтінімін, белгісін және сағатын өзі шешпейді, расталған сағатты түзетпейді." },
      { who: "Платформа әкімшісі", what: "Әр аккаунттың аты-жөні, поштасы, рөлі, ұйымы, адам үйлестіретін жобалардың саны және тіркелген күні; ұйымдар, олардың командалары және жалпы сандар. Өтінімдеріңізді, қатысуыңызды және сағаттарыңызды көрмейді. Ерікті аккаунтын жоя алады." },
      { who: "Басқа еріктілер", what: "Жария профильді қоспайынша, сіз туралы ештеңе көрмейді." },
      { who: "Барлығы, кірмегендер де", what: "Тек жария профильді қосқан болсаңыз: аты-жөні, фото, «Өзіңіз туралы», расталған сағаттар, аяқталған жобалар және жетістіктер. Онда телефон мен пошта жоқ. Жария профиль өзіңіз қоспайынша өшірулі тұрады." },
    ],
    coordinatorNote: "Егер сізді жоба үйлестірушісі етіп тағайындаса, аты-жөніңіз бен фотоңызды ұйым үйлестірушілері және осы жобаның басқа үйлестірушілері көреді.",
    photoNote: "Фото ұзын кездейсоқ мекенжайы бар файл ретінде сақталады. Сілтемесі бар кез келген адам оны аша алады; өнім бұл сілтемені тек атыңызды көруге рұқсаты барларға көрсетеді.",
    chatNote: "Жоба чаты WhatsApp-та жүргізіледі. Бұл бөлек қызмет: онда не көрінетінін сол қызметтің ережелері анықтайды.",
  },
  location: {
    title: "Деректер қайда сақталады",
    text: "Деректер мен файлдар сақталатын орын: {dataLocation}.",
  },
  retention: {
    title: "Қанша уақыт сақталады",
    items: [
      "Аккаунтыңыз бар болғанша.",
      "Қазір мерзімі бойынша автоматты жою жоқ.",
      "Сақтық көшірмелерді сақтау мерзімі әлі анықталмаған.",
    ],
  },
  deletion: {
    title: "Аккаунтты қалай жоюға және келісімді қалай кері қайтаруға болады",
    items: [
      "Ерікті аккаунтты өзі жояды: «Профиль» → «Аккаунтты жою». Профиль, ұйымдардағы мүшелік, өтінімдер, сағаттар, сертификаттар, жетістіктер, сағат түзетулері және фото жойылады. Сізді мақұлдаған жобалардағы орындар босайды.",
      "Жоба үйлестірушісі ерікті болып қалады және аккаунтты дәл осылай жояды; жобаларға тағайындаулар аккаунтпен бірге жойылады.",
      "Ұйым үйлестірушісі алдымен платформа әкімшісінен өзін командадан шығаруды сұрайды, содан кейін аккаунтты жоя алады.",
      "Қазір келісімді аккаунтты жою арқылы немесе операторға жазу арқылы кері қайтаруға болады.",
    ],
  },
  contacts: {
    title: "Байланыс",
    text: "Деректеріңіз туралы сұрақтар бойынша жазыңыз: {operatorContact}.",
  },
};

const en: Privacy = {
  title: "Privacy policy",
  draftBanner: "Draft. This text has not been reviewed by a lawyer yet.",
  version: "Version of {date}",
  intro: "This page describes what data {brand} keeps about you, who sees it and how to delete it. It only describes what the product does today.",
  operator: {
    title: "Who the operator is",
    text: "The personal data operator is {operatorName}. Contact: {operatorContact}.",
  },
  data: {
    title: "What data we keep",
    items: [
      "Your name, phone number and e-mail, given when you signed up.",
      "Your password. Only the sign-in service uses it; no screen of the product shows it.",
      "Your profile photo and the “About me” text, if you added them.",
      "The organizations you belong to and your role in them.",
      "The projects you were made a coordinator of, and who assigned you.",
      "Your applications to projects and their statuses, the time of each check-in and who made it.",
      "Volunteer hours, certificates, achievements and records of corrected hours.",
      "When you agreed to the policy and which version.",
      "Your chosen language and sign-in data are kept in your browser's cookies.",
    ],
  },
  purpose: {
    title: "Why",
    items: [
      "So you can sign in, join organizations and apply to projects.",
      "So the coordinators of a project and of its organization can review an application, check you in and confirm your hours.",
      "So coordinators can call you about a project you were approved for.",
      "So we can issue certificates and show your hours and achievements.",
    ],
  },
  access: {
    title: "Who sees what",
    intro: "These are the access rules in the product's database.",
    who: "Who",
    what: "What they see",
    rows: [
      { who: "You", what: "All your own data: name, phone, e-mail, photo, “About me”, applications, check-ins, hours, certificates, achievements, hours corrections and the projects you coordinate." },
      { who: "An organization coordinator", what: "Appointed by the platform admin. Sees the name, photo and total confirmed hours of the organization's members and of people who applied to its projects; your applications, check-ins, hours and certificates in that organization's projects. Your phone only while you have an approved application or a check-in in one of its projects. Never your e-mail. Can correct confirmed hours with a written reason; the correction and its reason are kept, and you can see it." },
      { who: "A project coordinator", what: "A volunteer whom an organization coordinator put in charge of one project. Sees the name, photo and total confirmed hours of people who applied to that project; their applications, check-ins, hours and certificates in that project. Your phone only while your application to that project is approved or you have a check-in there. Sees nothing about other projects, no list of the organization's volunteers and never your e-mail. Does not decide their own application, check-in or hours, and does not correct confirmed hours." },
      { who: "The platform admin", what: "Name, e-mail, role, organization, the number of projects a person coordinates and the sign-up date of every account; organizations, their teams and totals. Not your applications, check-ins or hours. Can delete a volunteer account." },
      { who: "Other volunteers", what: "Nothing about you, unless you turn on a public profile." },
      { who: "Everyone, signed in or not", what: "Only if you turned on a public profile: name, photo, “About me”, confirmed hours, completed projects and achievements. No phone and no e-mail. The public profile stays off until you turn it on." },
    ],
    coordinatorNote: "If you are made a project coordinator, the organization coordinators and the other coordinators of that project see your name and photo.",
    photoNote: "Your photo is stored as a file with a long random address. Anyone with that link can open it; the product only shows the link to people who may see your name.",
    chatNote: "Project chats run in WhatsApp. That is a separate service, and its own rules decide what is visible there.",
  },
  location: {
    title: "Where the data is kept",
    text: "Data and files are kept here: {dataLocation}.",
  },
  retention: {
    title: "How long it is kept",
    items: [
      "As long as your account exists.",
      "There is no automatic deletion after a period yet.",
      "How long backups are kept has not been decided yet.",
    ],
  },
  deletion: {
    title: "Deleting your account and withdrawing consent",
    items: [
      "A volunteer deletes their account themselves: Profile → “Delete account”. This deletes the profile, organization memberships, applications, hours, certificates, achievements, hours corrections and the photo. Places in projects you were approved for become free.",
      "A project coordinator stays a volunteer and deletes the account the same way; project assignments go with the account.",
      "An organization coordinator first asks the platform admin to be removed from the team and can then delete the account.",
      "For now you can withdraw consent by deleting your account or by writing to the operator.",
    ],
  },
  contacts: {
    title: "Contacts",
    text: "For questions about your data, write to {operatorContact}.",
  },
};

export const privacy = { ru, kk, en };
