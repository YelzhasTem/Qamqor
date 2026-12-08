import type { Locale } from "@/lib/i18n/config";
import { withBrand } from "@/lib/i18n/format";
import { admin } from "@/lib/i18n/dictionaries/admin";
import { auth } from "@/lib/i18n/dictionaries/auth";
import { common } from "@/lib/i18n/dictionaries/common";
import { coordinator } from "@/lib/i18n/dictionaries/coordinator";
import { forOrganizations } from "@/lib/i18n/dictionaries/for-organizations";
import { marketing } from "@/lib/i18n/dictionaries/marketing";
import { organizations } from "@/lib/i18n/dictionaries/organizations";
import { personal } from "@/lib/i18n/dictionaries/personal";
import { privacy } from "@/lib/i18n/dictionaries/privacy";
import { roles } from "@/lib/i18n/dictionaries/roles";
import { stand } from "@/lib/i18n/dictionaries/stand";
import { statuses } from "@/lib/i18n/dictionaries/statuses";
import { volunteer } from "@/lib/i18n/dictionaries/volunteer";

function build(locale: Locale) {
  return withBrand({
    common: common[locale],
    statuses: statuses[locale],
    marketing: marketing[locale],
    auth: auth[locale],
    organizations: organizations[locale],
    volunteer: volunteer[locale],
    coordinator: coordinator[locale],
    personal: personal[locale],
    privacy: privacy[locale],
    roles: roles[locale],
    admin: admin[locale],
    stand: stand[locale],
    forOrganizations: forOrganizations[locale],
  });
}

export type Dictionary = ReturnType<typeof build>;

export const dictionaries: Record<Locale, Dictionary> = {
  ru: build("ru"),
  kk: build("kk"),
  en: build("en"),
};

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
