import type { DictionaryShape } from "@/lib/i18n/types";

// Screens of the staff app (coordinators and heads of an organization) and the
// translated messages for the database error codes of Part 3.

const ru = {
  errors: {
    not_staff: "Это доступно только команде организации.",
    application_not_found: "Заявка не найдена.",
    invalid_transition: "Так изменить статус заявки нельзя.",
    mixed_projects: "Выберите заявки одного проекта.",
    own_application: "Свою заявку решает другой координатор.",
    checkin_not_found: "Код не найден или относится к другой организации",
    checkin_too_early: "Событие ещё не началось",
    checkin_closed: "Событие завершено или отменено",
    hours_not_offered: "Этот проект не начисляет волонтёрские часы.",
    hours_already_confirmed: "Подтверждённые часы изменить нельзя.",
    hours_out_of_range: "Часы должны быть больше нуля и не больше двойной нормы проекта.",
    hours_not_allowed: "Часы подтверждают только тем, кто был отмечен на событии.",
    organization_required: "Проект должен принадлежать организации.",
    project_owner_locked: "Организацию проекта изменить нельзя.",
    project_has_applications: "У проекта есть заявки: его можно только отменить.",
    project_not_found: "Проект не найден.",
    whatsapp_required: "Перед публикацией добавьте ссылку на группу WhatsApp.",
  },
} as const;

type Coordinator = DictionaryShape<typeof ru>;

const kk: Coordinator = {
  errors: {
    not_staff: "Бұл тек ұйым командасына қолжетімді.",
    application_not_found: "Өтінім табылмады.",
    invalid_transition: "Өтінім мәртебесін бұлай өзгертуге болмайды.",
    mixed_projects: "Бір жобаның өтінімдерін таңдаңыз.",
    own_application: "Өз өтініміңізді басқа үйлестіруші шешеді.",
    checkin_not_found: "Код табылмады немесе басқа ұйымға тиесілі",
    checkin_too_early: "Іс-шара әлі басталған жоқ",
    checkin_closed: "Іс-шара аяқталды немесе тоқтатылды",
    hours_not_offered: "Бұл жоба еріктілік сағаттарын бермейді.",
    hours_already_confirmed: "Расталған сағаттарды өзгертуге болмайды.",
    hours_out_of_range: "Сағат саны нөлден көп және жоба нормасының екі есесінен аспауы керек.",
    hours_not_allowed: "Сағаттар тек іс-шарада белгіленгендерге расталады.",
    organization_required: "Жоба ұйымға тиесілі болуы керек.",
    project_owner_locked: "Жобаның ұйымын өзгертуге болмайды.",
    project_has_applications: "Жобада өтінімдер бар: оны тек тоқтатуға болады.",
    project_not_found: "Жоба табылмады.",
    whatsapp_required: "Жарияламас бұрын WhatsApp тобының сілтемесін қосыңыз.",
  },
};

const en: Coordinator = {
  errors: {
    not_staff: "Only the organization's team can do this.",
    application_not_found: "Application not found.",
    invalid_transition: "This status change is not possible.",
    mixed_projects: "Select applications of one project.",
    own_application: "Another coordinator decides on your own application.",
    checkin_not_found: "Code not found or it belongs to another organization",
    checkin_too_early: "The event has not started yet",
    checkin_closed: "The event is over or cancelled",
    hours_not_offered: "This project does not award volunteer hours.",
    hours_already_confirmed: "Confirmed hours cannot be changed.",
    hours_out_of_range: "Hours must be above zero and at most twice the project's hours.",
    hours_not_allowed: "Hours can only be confirmed for people checked in at the event.",
    organization_required: "A project must belong to an organization.",
    project_owner_locked: "The project's organization cannot be changed.",
    project_has_applications: "This project has applications: it can only be cancelled.",
    project_not_found: "Project not found.",
    whatsapp_required: "Add the WhatsApp group link before publishing.",
  },
};

export const coordinator = { ru, kk, en };
