import type { DictionaryShape } from "@/lib/i18n/types";

// Stand mode (NEXT_PUBLIC_STAND_MODE=demo): the demo bar and the notices.
const ru = {
  bar: "Демо-стенд. Люди и организации выдуманы. Не вводите настоящие данные.",
  barLabel: "Демо-стенд",
  signUpNotice: "Это демо-стенд: укажите выдуманные имя и телефон. Стенд регулярно очищается.",
  privacyNotice: "Это демонстрационный стенд. Все аккаунты и данные на нём выдуманные и регулярно удаляются.",
} as const;

type Stand = DictionaryShape<typeof ru>;

const kk: Stand = {
  bar: "Демо-стенд. Адамдар мен ұйымдар ойдан шығарылған. Нақты деректерді енгізбеңіз.",
  barLabel: "Демо-стенд",
  signUpNotice: "Бұл демо-стенд: ойдан шығарылған аты-жөн мен телефон нөмірін жазыңыз. Стенд үнемі тазартылып отырады.",
  privacyNotice: "Бұл демонстрациялық стенд. Ондағы барлық аккаунттар мен деректер ойдан шығарылған және үнемі жойылып отырады.",
};

const en: Stand = {
  bar: "Demo stand. The people and organizations are made up. Do not enter real data.",
  barLabel: "Demo stand",
  signUpNotice: "This is a demo stand: use a made-up name and phone number. The stand is wiped regularly.",
  privacyNotice: "This is a demo stand. Every account and all data on it are made up and are deleted regularly.",
};

export const stand = { ru, kk, en };
