import type { DictionaryShape } from "@/lib/i18n/types";

// /for-organizations: the page that explains the product to an organization.
// Every claim must be true of the code; change the sentence, not the product.
const ru = {
  navLabel: "Организациям",
  metaTitle: "Для организаций",
  metaDescription: "Один инструмент на весь путь волонтёра: от заявки до сертификата.",
  title: "{brand} для организаций",
  lead: "Один инструмент на весь путь волонтёра: от заявки до сертификата.",
  discuss: "Обсудить пилот",
  noContact: "Контакты появятся здесь в ближайшее время.",
  works: {
    title: "Что уже работает",
    items: [
      { title: "Проекты и заявки", text: "Публикуете событие, волонтёры записываются, вы одобряете заявки по одной или списком. Больше людей, чем мест, система не пропустит." },
      { title: "Отметка по QR", text: "На входе координатор сканирует код волонтёра своим телефоном. Если камера подвела, отмечает вручную." },
      { title: "Часы и сертификаты", text: "После события подтверждаете часы. Волонтёр видит их в разделе «Часы» и скачивает сертификат." },
      { title: "Координаторы проектов", text: "Назначаете ответственного за событие из своих волонтёров. Он видит только свой проект." },
      { title: "Ваши данные видите только вы", text: "Другие организации не видят ваших волонтёров, заявок и часов. Телефон волонтёра виден только после одобрения заявки." },
      { title: "Три языка", text: "Казахский, русский и английский. Работает в браузере телефона, ставить ничего не нужно." },
    ],
  },
  screens: {
    title: "Как это выглядит",
    lead: "Снимки экрана демо-стенда на телефоне.",
    today: "«Сегодня» у координатора организации: событие дня и новые заявки",
    applications: "Заявки: одобрение по одной или списком",
    hours: "Часы волонтёра, достижения и сертификат",
  },
  pilot: {
    title: "Как проходит пилот",
    steps: [
      "Показываем стенд и отвечаем на вопросы, это полчаса.",
      "Заводим вашу организацию и координаторов.",
      "Вы проводите одно-два события через платформу, мы рядом.",
      "Через два месяца решаете, продолжать ли.",
    ],
    note: "Пилот для первых организаций бесплатный. Взамен просим честную обратную связь.",
  },
  missing: {
    title: "Чего пока нет",
    text: "Уведомлений волонтёрам, переноса базы из таблиц и отчётов с выгрузкой. Что делать первым, решим вместе с первыми организациями.",
  },
  data: {
    title: "О данных",
    text: "Стенд работает на выдуманных данных. Перед подключением настоящей организации договоримся, где будут храниться её данные.",
    link: "Политика конфиденциальности",
  },
} as const;

type ForOrganizations = DictionaryShape<typeof ru>;

const kk: ForOrganizations = {
  navLabel: "Ұйымдарға",
  metaTitle: "Ұйымдарға",
  metaDescription: "Еріктінің бүкіл жолына бір құрал: өтінімнен сертификатқа дейін.",
  title: "{brand} ұйымдарға арналған",
  lead: "Еріктінің бүкіл жолына бір құрал: өтінімнен сертификатқа дейін.",
  discuss: "Пилотты талқылау",
  noContact: "Байланыс деректері жақын арада осында пайда болады.",
  works: {
    title: "Қазір не жұмыс істейді",
    items: [
      { title: "Жобалар мен өтінімдер", text: "Іс-шараны жариялайсыз, еріктілер жазылады, ал сіз өтінімдерді бір-бірлеп немесе тізіммен мақұлдайсыз. Жүйе орын санынан артық адамды өткізбейді." },
      { title: "QR арқылы белгілеу", text: "Кіреберісте үйлестіруші еріктінің кодын өз телефонымен сканерлейді. Камера істемей қалса, қолмен белгілейді." },
      { title: "Сағаттар мен сертификаттар", text: "Іс-шарадан кейін сағаттарды растайсыз. Ерікті оларды «Сағаттар» бөлімінен көріп, сертификатын жүктеп алады." },
      { title: "Жоба үйлестірушілері", text: "Іс-шараға жауапты адамды өз еріктілеріңіздің арасынан тағайындайсыз. Ол тек өз жобасын көреді." },
      { title: "Деректеріңізді тек сіз көресіз", text: "Басқа ұйымдар сіздің еріктілеріңізді, өтінімдеріңізді және сағаттарыңызды көрмейді. Еріктінің телефоны өтінімі мақұлданғаннан кейін ғана көрінеді." },
      { title: "Үш тіл", text: "Қазақ, орыс және ағылшын тілдері. Телефонның браузерінде жұмыс істейді, ештеңе орнатудың қажеті жоқ." },
    ],
  },
  screens: {
    title: "Бұл қалай көрінеді",
    lead: "Демо-стендтің телефондағы скриншоттары.",
    today: "Ұйым үйлестірушісінің «Бүгін» беті: күннің іс-шарасы және жаңа өтінімдер",
    applications: "Өтінімдер: бір-бірлеп немесе тізіммен мақұлдау",
    hours: "Еріктінің сағаттары, жетістіктері және сертификаты",
  },
  pilot: {
    title: "Пилот қалай өтеді",
    steps: [
      "Стендті көрсетіп, сұрақтарыңызға жауап береміз, бұл жарты сағат алады.",
      "Ұйымыңызды және үйлестірушілерді жүйеге қосамыз.",
      "Сіз платформа арқылы бір-екі іс-шара өткізесіз, біз қасыңызда боламыз.",
      "Екі айдан кейін жалғастыру-жалғастырмауды өзіңіз шешесіз.",
    ],
    note: "Алғашқы ұйымдар үшін пилот тегін. Оның орнына шынайы пікіріңізді айтуыңызды сұраймыз.",
  },
  missing: {
    title: "Әзірге не жоқ",
    text: "Еріктілерге хабарламалар, базаны кестелерден көшіру және жүктеп алуға болатын есептер әзірге жоқ. Алдымен нені жасайтынымызды алғашқы ұйымдармен бірге шешеміз.",
  },
  data: {
    title: "Деректер туралы",
    text: "Стенд ойдан шығарылған деректермен жұмыс істейді. Нақты ұйымды қоспас бұрын оның деректері қайда сақталатынын келісіп аламыз.",
    link: "Құпиялылық саясаты",
  },
};

const en: ForOrganizations = {
  navLabel: "For organizations",
  metaTitle: "For organizations",
  metaDescription: "One tool for the whole volunteer journey, from application to certificate.",
  title: "{brand} for organizations",
  lead: "One tool for the whole volunteer journey, from application to certificate.",
  discuss: "Discuss a pilot",
  noContact: "Contact details will appear here soon.",
  works: {
    title: "What already works",
    items: [
      { title: "Projects and applications", text: "You publish an event, volunteers sign up, and you approve applications one by one or as a list. The system never lets in more people than there are places." },
      { title: "QR check-in", text: "At the door a coordinator scans the volunteer’s code with their own phone. If the camera lets them down, they mark the person by hand." },
      { title: "Hours and certificates", text: "After the event you confirm the hours. The volunteer sees them under “Hours” and downloads a certificate." },
      { title: "Project coordinators", text: "You put one of your own volunteers in charge of an event. They see only their own project." },
      { title: "Only you see your data", text: "Other organizations do not see your volunteers, applications or hours. A volunteer’s phone number shows only once their application is approved." },
      { title: "Three languages", text: "Kazakh, Russian and English. It works in the phone’s browser, with nothing to install." },
    ],
  },
  screens: {
    title: "What it looks like",
    lead: "Screenshots of the demo stand on a phone.",
    today: "“Today” for an organization coordinator: the event of the day and new applications",
    applications: "Applications: approve one by one or as a list",
    hours: "A volunteer’s hours, achievements and certificate",
  },
  pilot: {
    title: "How the pilot works",
    steps: [
      "We show you the stand and answer your questions. It takes half an hour.",
      "We set up your organization and its coordinators.",
      "You run one or two events through the platform, with us at your side.",
      "After two months you decide whether to continue.",
    ],
    note: "The pilot is free for the first organizations. In return we ask for honest feedback.",
  },
  missing: {
    title: "Not there yet",
    text: "Notifications to volunteers, moving your records over from spreadsheets, and reports you can export. We will decide what comes first together with the first organizations.",
  },
  data: {
    title: "About data",
    text: "The stand runs on made-up data. Before a real organization joins, we will agree on where its data is stored.",
    link: "Privacy policy",
  },
};

export const forOrganizations = { ru, kk, en };
