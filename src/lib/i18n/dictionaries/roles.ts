import type { DictionaryShape } from "@/lib/i18n/types";

// Roles by project (Part 4b): the block «Координаторы проекта», the project
// coordinator's own screen /coordinating and the ways into it, what staff
// pages say to a project coordinator, and the notes of the project form.
// The role names: «Координатор организации» (the database role head) and
// «Координатор проекта». Russian is the source language. Kazakh messages
// never attach a case ending to a number or a time.

const ru = {
  names: {
    organizationCoordinator: "Координатор организации",
    projectCoordinator: "Координатор проекта",
  },
  team: {
    note: "Координаторов организации назначает администратор платформы. Координаторов проектов вы назначаете на странице проекта.",
  },
  block: {
    title: "Координаторы проекта",
    empty: "Координаторов пока нет. Проект ведёте вы.",
    assign: "Назначить координатора",
    remove: "Убрать",
    removeLabel: "Убрать координатора: {name}",
    removeTitle: "Убрать координатора?",
    removeText: "Он сразу потеряет доступ к заявкам и отметке этого проекта.",
    keep: "Оставить",
    removed: "Координатор убран: {name}",
    search: "Поиск по имени",
    searching: "Ищем…",
    assigned: "Назначен координатор: {name}",
    assignLabel: "Назначить координатором: {name}",
    already: "Уже координатор",
    nobody: "Никого не нашли",
    noVolunteers: "В организации пока нет волонтёров",
    refine: "Показаны первые {count}. Уточните имя.",
    notMember: "Этот человек не волонтёр вашей организации.",
    you: "Это вы",
  },
  list: {
    coordinators: "Координаторы: {names}",
    none: "Без координатора",
    column: "Координаторы",
  },
  coordinating: {
    title: "Координирую",
    back: "Координирую",
    todayLabel: "События сегодня",
    checkedIn: "Отмечено на месте {done} из {total}",
    scan: "Сканировать QR",
    participants: "Список участников",
    myProjects: "Мои проекты",
    noUpcoming: "Предстоящих проектов сейчас нет.",
    newApplications: "Новых заявок: {count}",
    seats: "Мест: {taken} из {total}",
    confirmHours: "Подтвердите часы",
    confirmHoursButton: "Подтвердить часы",
    past: "Прошедшие",
    noOpenProjects: "Открытых проектов сейчас нет",
    notFoundAction: "К моим проектам",
  },
  ways: {
    feedLabel: "Вы координатор проекта",
    feedNewApplications: "Новых заявок: {count}",
    feedOpen: "Открыть",
    profileRow: "Координирую",
    profileCount: { one: "{count} проект", few: "{count} проекта", many: "{count} проектов", other: "{count} проекта" },
    publicNote: "Вы координатор этого проекта",
    publicManage: "Управлять",
  },
  pages: {
    ownApplication: "Это ваша заявка. Её решает другой координатор.",
  },
  form: {
    limited: "Название, категорию, часы, обложку, чат и публикацию меняет координатор организации.",
    timeWarning: "Одобренные волонтёры не получат уведомление о новом времени. Напишите об этом в чат проекта.",
    capacityMinimum: "Уже занято мест: {count}. Меньше поставить нельзя.",
    readOnlyField: "Меняет координатор организации",
  },
} as const;

type RolesCopy = DictionaryShape<typeof ru>;

const kk: RolesCopy = {
  names: {
    organizationCoordinator: "Ұйым үйлестірушісі",
    projectCoordinator: "Жоба үйлестірушісі",
  },
  team: {
    note: "Ұйым үйлестірушілерін платформа әкімшісі тағайындайды. Жоба үйлестірушілерін жоба бетінде өзіңіз тағайындайсыз.",
  },
  block: {
    title: "Жоба үйлестірушілері",
    empty: "Әзірге үйлестірушілер жоқ. Жобаны өзіңіз жүргізесіз.",
    assign: "Үйлестіруші тағайындау",
    remove: "Шығару",
    removeLabel: "Үйлестірушіні шығару: {name}",
    removeTitle: "Үйлестірушіні шығару керек пе?",
    removeText: "Ол осы жобаның өтінімдері мен белгілеуіне қолжетімділіктен бірден айырылады.",
    keep: "Қалдыру",
    removed: "Үйлестіруші шығарылды: {name}",
    search: "Аты бойынша іздеу",
    searching: "Іздеп жатырмыз…",
    assigned: "Үйлестіруші тағайындалды: {name}",
    assignLabel: "Үйлестіруші етіп тағайындау: {name}",
    already: "Үйлестіруші болып тұр",
    nobody: "Ешкім табылмады",
    noVolunteers: "Ұйымда әзірге еріктілер жоқ",
    refine: "Алғашқы {count} адам көрсетілді. Атын нақтылаңыз.",
    notMember: "Бұл адам ұйымыңыздың еріктісі емес.",
    you: "Бұл сізсіз",
  },
  list: {
    coordinators: "Үйлестірушілер: {names}",
    none: "Үйлестірушісіз",
    column: "Үйлестірушілер",
  },
  coordinating: {
    title: "Үйлестіремін",
    back: "Үйлестіремін",
    todayLabel: "Бүгінгі іс-шаралар",
    checkedIn: "Орнында белгіленді: {total} адамның {done}",
    scan: "QR сканерлеу",
    participants: "Қатысушылар тізімі",
    myProjects: "Менің жобаларым",
    noUpcoming: "Қазір алдағы жобалар жоқ.",
    newApplications: "Жаңа өтінімдер: {count}",
    seats: "Орын: {total} ішінен {taken}",
    confirmHours: "Сағаттарды растаңыз",
    confirmHoursButton: "Сағаттарды растау",
    past: "Өткен",
    noOpenProjects: "Қазір ашық жобалар жоқ",
    notFoundAction: "Менің жобаларыма",
  },
  ways: {
    feedLabel: "Сіз жоба үйлестірушісісіз",
    feedNewApplications: "Жаңа өтінімдер: {count}",
    feedOpen: "Ашу",
    profileRow: "Үйлестіремін",
    profileCount: { one: "{count} жоба", few: "{count} жоба", many: "{count} жоба", other: "{count} жоба" },
    publicNote: "Сіз осы жобаның үйлестірушісісіз",
    publicManage: "Басқару",
  },
  pages: {
    ownApplication: "Бұл сіздің өтініміңіз. Оны басқа үйлестіруші шешеді.",
  },
  form: {
    limited: "Атауын, санатын, сағатын, мұқабасын, чатын және жариялауды ұйым үйлестірушісі өзгертеді.",
    timeWarning: "Мақұлданған еріктілерге жаңа уақыт туралы хабарлама келмейді. Бұл туралы жоба чатына жазыңыз.",
    capacityMinimum: "Бос емес орындар: {count}. Бұдан аз қоюға болмайды.",
    readOnlyField: "Ұйым үйлестірушісі өзгертеді",
  },
};

const en: RolesCopy = {
  names: {
    organizationCoordinator: "Organization coordinator",
    projectCoordinator: "Project coordinator",
  },
  team: {
    note: "Organization coordinators are appointed by the platform admin. You assign project coordinators on a project's page.",
  },
  block: {
    title: "Project coordinators",
    empty: "No coordinators yet. You run this project.",
    assign: "Assign a coordinator",
    remove: "Remove",
    removeLabel: "Remove coordinator: {name}",
    removeTitle: "Remove the coordinator?",
    removeText: "They will lose access to this project's applications and check-in at once.",
    keep: "Keep",
    removed: "Coordinator removed: {name}",
    search: "Search by name",
    searching: "Searching…",
    assigned: "Coordinator assigned: {name}",
    assignLabel: "Assign as coordinator: {name}",
    already: "Already a coordinator",
    nobody: "Nobody found",
    noVolunteers: "The organization has no volunteers yet",
    refine: "Showing the first {count}. Type more of the name.",
    notMember: "This person is not a volunteer of your organization.",
    you: "This is you",
  },
  list: {
    coordinators: "Coordinators: {names}",
    none: "No coordinator",
    column: "Coordinators",
  },
  coordinating: {
    title: "Coordinating",
    back: "Coordinating",
    todayLabel: "Events today",
    checkedIn: "Checked in on site: {done} of {total}",
    scan: "Scan QR",
    participants: "Participant list",
    myProjects: "My projects",
    noUpcoming: "No upcoming projects right now.",
    newApplications: "New applications: {count}",
    seats: "Places: {taken} of {total}",
    confirmHours: "Confirm hours",
    confirmHoursButton: "Confirm hours",
    past: "Past",
    noOpenProjects: "No open projects right now",
    notFoundAction: "To my projects",
  },
  ways: {
    feedLabel: "You coordinate a project",
    feedNewApplications: "New applications: {count}",
    feedOpen: "Open",
    profileRow: "Coordinating",
    profileCount: { one: "{count} project", few: "{count} projects", many: "{count} projects", other: "{count} projects" },
    publicNote: "You coordinate this project",
    publicManage: "Manage",
  },
  pages: {
    ownApplication: "This is your own application. Another coordinator decides on it.",
  },
  form: {
    limited: "The title, category, hours, cover, chat and publishing are changed by an organization coordinator.",
    timeWarning: "Approved volunteers will not be notified about the new time. Write about it in the project chat.",
    capacityMinimum: "Places already taken: {count}. You cannot set fewer.",
    readOnlyField: "Changed by an organization coordinator",
  },
};

export const roles = { ru, kk, en };
