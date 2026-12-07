import { z } from "zod";
import { coordinator } from "@/lib/i18n/dictionaries/coordinator";
import { projectBenefitValues } from "@/lib/project-benefits";

export const projectCities = ["Алматы", "Астана", "Шымкент"] as const;

export function normalizeKazakhstanPhone(value: string) {
  return `+${value.replace(/\D/g, "")}`;
}

const kazakhstanPhoneSchema = z.string()
  .trim()
  .min(1, "Укажите номер телефона")
  .max(32, "Введите номер в формате +7 700 123 45 67")
  .refine((value) => /^\+7[\d\s()-]*$/.test(value) && value.replace(/\D/g, "").length === 11, "Введите номер в формате +7 700 123 45 67");

export const loginSchema = z.object({
  email: z.email("Введите корректный email"),
  password: z.string().min(6, "Минимум 6 символов"),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Укажите имя").max(120, "Не длиннее 120 символов"),
  phone: kazakhstanPhoneSchema,
  email: z.email("Введите корректный email"),
  password: z.string().min(8, "Минимум 8 символов").max(72, "Не длиннее 72 символов"),
  consent: z.boolean().refine((value) => value === true, "consent_required"),
});

export const forgotPasswordSchema = z.object({ email: z.email("Введите корректный email") });
export const passwordSchema = z.object({
  password: z.string().min(8, "Минимум 8 символов").max(72, "Не длиннее 72 символов"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, { message: "Пароли не совпадают", path: ["confirmPassword"] });

export const profileSchema = z.object({
  full_name: z.string().trim().min(2, "Укажите имя").max(120),
  phone: z.string().trim().max(32).optional().or(z.literal("")),
  bio: z.string().trim().max(1000).optional().or(z.literal("")),
});

/** Messages of the project form; t.coordinator.form.validation in every language. */
export type ProjectValidationMessages = {
  titleShort: string;
  titleLong: string;
  descriptionShort: string;
  descriptionLong: string;
  category: string;
  city: string;
  addressLong: string;
  address: string;
  start: string;
  end: string;
  endBeforeStart: string;
  hours: string;
  hoursRange: string;
  capacity: string;
  benefits: string;
  whatsapp: string;
  requirementsLong: string;
};

function isWhatsappInvite(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "chat.whatsapp.com" && url.pathname.length > 1;
  } catch {
    return false;
  }
}

/** The project form schema with messages in the reader's language. */
export function buildProjectSchema(m: ProjectValidationMessages) {
  return z.object({
    title: z.string().trim().min(3, m.titleShort).max(160, m.titleLong),
    description: z.string().trim().min(20, m.descriptionShort).max(6000, m.descriptionLong),
    category: z.string().trim().min(2, m.category).max(80, m.category),
    city: z.enum(projectCities, { error: m.city }),
    address: z.string().trim().max(300, m.addressLong).optional().or(z.literal("")),
    format: z.enum(["online", "offline"]),
    start_date: z.string().min(1, m.start),
    end_date: z.string().min(1, m.end),
    volunteer_hours: z.coerce.number({ error: m.hoursRange }).min(0, m.hoursRange).max(1000, m.hoursRange),
    required_volunteers: z.coerce.number({ error: m.capacity }).int(m.capacity).min(1, m.capacity).max(100000, m.capacity),
    benefits: z.array(z.enum(projectBenefitValues)).min(1, m.benefits),
    whatsapp_group_url: z.string().trim().refine(isWhatsappInvite, m.whatsapp),
    requirements: z.string().trim().max(2000, m.requirementsLong).optional().or(z.literal("")),
    status: z.enum(["draft", "published"]),
  }).superRefine((data, ctx) => {
    if (data.start_date && data.end_date && data.end_date <= data.start_date) ctx.addIssue({ code: "custom", message: m.endBeforeStart, path: ["end_date"] });
    if (data.format === "offline" && !data.address) ctx.addIssue({ code: "custom", message: m.address, path: ["address"] });
    if (data.benefits.includes("volunteer_hours") && data.volunteer_hours <= 0) ctx.addIssue({ code: "custom", message: m.hours, path: ["volunteer_hours"] });
  });
}

/** Server-side check of the project form (Russian messages; the action only reports invalid_input). */
export const projectSchema = buildProjectSchema(coordinator.ru.form.validation);
