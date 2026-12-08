"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";
import { Building2, BusFront, Clock3, FileBadge2, HandHeart, ImagePlus, Info, Loader2, MessageCircle, Save, Shirt, TriangleAlert, Utensils } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { useLanguage } from "@/components/i18n/language-provider";
import { FormField, fieldA11y } from "@/components/forms/form-field";
import { FormMessage } from "@/components/shared/form-message";
import { ProjectCover } from "@/components/projects/project-cover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createProjectAction, saveProjectAction } from "@/lib/actions/projects";
import { isoToAlmatyInput } from "@/lib/datetime";
import { errorText } from "@/lib/errors";
import { fill, translateValue } from "@/lib/i18n/format";
import { isProjectBenefit, type ProjectBenefit } from "@/lib/project-benefits";
import { cn } from "@/lib/utils";
import { buildCoordinatorProjectSchema, buildProjectSchema, projectCities } from "@/lib/validations";
import type { Project } from "@/types/app";
import type { ProjectAccess } from "@/types/roles";

type Values = z.input<ReturnType<typeof buildProjectSchema>>;

// Stored values stay Russian (they are data); labels come from t.common.categories.
const categories = ["Экология", "Образование", "Социальная помощь", "Животные", "Здоровье", "Культура", "Спорт", "Чрезвычайные ситуации", "Другое"];

const benefitOptions = [
  { value: "thank_you_letter", icon: HandHeart },
  { value: "volunteer_hours", icon: Clock3 },
  { value: "meals", icon: Utensils },
  { value: "transport", icon: BusFront },
  { value: "merch", icon: Shirt },
  { value: "recommendation_letter", icon: FileBadge2 },
] satisfies { value: ProjectBenefit; icon: typeof Clock3 }[];

function toProjectCity(value?: string | null) {
  const normalized = value?.trim().toLocaleLowerCase("ru-RU");
  if (normalized === "almaty" || normalized === "алматы") return "Алматы" as const;
  if (normalized === "astana" || normalized === "астана") return "Астана" as const;
  if (normalized === "shymkent" || normalized === "шымкент") return "Шымкент" as const;
  return undefined;
}

const selectClass = "h-12 w-full rounded-control border border-control bg-surface px-3.5 text-base text-ink outline-none focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand aria-[invalid=true]:border-negative-foreground md:text-[15px]";

/** The six fields a project coordinator may change (trigger projects_guard_fields). */
const coordinatorFields = ["description", "requirements", "start_date", "end_date", "address", "required_volunteers"] as const;

/**
 * Create and edit form of a project. The organization is shown read-only: the
 * server always takes it from the organization coordinator's membership.
 *
 * A project coordinator (access "project") gets the same form with six
 * editable fields; everything else is shown read-only and is not sent.
 */
export function ProjectForm({
  organizationName,
  project,
  whatsappGroupUrl = "",
  access = "organization",
  taken = 0,
  approved = 0,
}: {
  organizationName: string;
  project?: Project;
  whatsappGroupUrl?: string;
  access?: ProjectAccess;
  /** Places already taken (approved, attended, completed): the minimum of the places field. */
  taken?: number;
  /** Approved applications: they are not told when the time changes. */
  approved?: number;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const copy = t.coordinator.form;
  const notes = t.roles.form;
  const limited = access === "project" && Boolean(project);
  const schema = useMemo(() => buildProjectSchema(copy.validation), [copy.validation]);
  const limitedSchema = useMemo(
    () => buildCoordinatorProjectSchema(copy.validation, { addressRequired: project?.format === "offline" }),
    [copy.validation, project?.format],
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(project?.cover_url ?? null);
  const [message, setMessage] = useState<string>();
  const isDraft = !project || project.status === "draft";
  const initialStart = isoToAlmatyInput(project?.start_date);
  const initialEnd = isoToAlmatyInput(project?.end_date);
  const {
    register,
    handleSubmit,
    watch,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    // The limited schema checks the six fields only: the read-only ones are
    // not this person's to fix, so they must never block saving.
    resolver: (limited ? zodResolver(limitedSchema) : zodResolver(schema)) as Resolver<Values>,
    defaultValues: {
      title: project?.title ?? "",
      description: project?.description ?? "",
      category: project?.category ?? "",
      city: toProjectCity(project?.city),
      address: project?.address ?? "",
      format: project?.format ?? "offline",
      start_date: initialStart,
      end_date: initialEnd,
      volunteer_hours: project?.volunteer_hours ?? 4,
      required_volunteers: project?.required_volunteers ?? 10,
      benefits: project?.benefits.filter(isProjectBenefit) ?? ["volunteer_hours"],
      whatsapp_group_url: whatsappGroupUrl,
      requirements: project?.requirements ?? "",
      // Only a draft can be published from the form; other status changes are
      // on the project page, so a published project sends "draft" (no change).
      status: "draft",
    },
  });

  const format = watch("format");
  const selectedBenefits = watch("benefits") ?? [];
  const hasVolunteerHours = selectedBenefits.includes("volunteer_hours");
  // Nobody is told about a new time, so both roles are warned before saving.
  const timeChanged = watch("start_date") !== initialStart || watch("end_date") !== initialEnd;
  const showTimeWarning = Boolean(project) && project?.status === "published" && approved > 0 && timeChanged;
  const capacityMinimum = taken > 0 ? fill(notes.capacityMinimum, { count: taken }) : null;

  function refuseCapacity() {
    setError("required_volunteers", { type: "custom", message: fill(notes.capacityMinimum, { count: taken }) });
    setFocus("required_volunteers");
  }

  const onSubmit = async (values: Values) => {
    setMessage(undefined);
    // The database refuses fewer places than are taken (capacity_below_taken).
    if (project && Number(values.required_volunteers) < taken) return refuseCapacity();
    const data = new FormData();
    if (limited) {
      // Only the six fields a project coordinator may change are sent.
      for (const key of coordinatorFields) data.set(key, String(values[key] ?? ""));
    } else {
      const normalized = { ...values, volunteer_hours: values.benefits.includes("volunteer_hours") ? values.volunteer_hours : 0 };
      Object.entries(normalized).forEach(([key, value]) => {
        if (key === "benefits") data.set(key, JSON.stringify(value));
        else data.set(key, String(value ?? ""));
      });
      const file = fileRef.current?.files?.[0];
      if (file) data.set("cover", file);
    }

    const result = project ? await saveProjectAction(project.id, data) : await createProjectAction(data);
    if (!result.success && result.error === "capacity_below_taken" && taken > 0) return refuseCapacity();
    if (!result.success) return setMessage(errorText(result.error, t));
    toast.success(project ? copy.saved : copy.created);
    router.push(`/coordinator/projects/${result.data?.id ?? project?.id ?? ""}`);
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5">
      <p className="flex min-h-12 items-center gap-3 rounded-row bg-inset px-4 py-2.5 text-[15px] font-semibold">
        <Building2 aria-hidden="true" className="size-5 shrink-0 text-ink-secondary" />
        <span className="min-w-0">{fill(copy.organization, { name: organizationName })}</span>
      </p>
      {limited ? (
        <p id="project-form-limited" className="flex items-start gap-3 rounded-row border border-hairline bg-surface p-4 text-[15px] leading-6">
          <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-ink-secondary" />{notes.limited}
        </p>
      ) : null}

      <Section title={copy.sections.main}>
        {limited ? <LockedField id="project-title" label={copy.title} value={project?.title ?? ""} /> : (
          <FormField id="project-title" label={copy.title} error={errors.title?.message}>
            <Input id="project-title" {...register("title")} placeholder={copy.titlePlaceholder} {...fieldA11y("project-title", errors.title?.message)} />
          </FormField>
        )}
        <FormField id="project-description" label={copy.description} error={errors.description?.message}>
          <Textarea id="project-description" {...register("description")} className="min-h-40" placeholder={copy.descriptionPlaceholder} {...fieldA11y("project-description", errors.description?.message)} />
        </FormField>
        {limited ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <LockedField id="project-category" label={copy.category} value={translateValue(project?.category ?? "", t.common.categories)} />
            <LockedField id="project-city" label={copy.city} value={translateValue(project?.city ?? "", t.common.cities)} />
          </div>
        ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="project-category" label={copy.category} error={errors.category?.message}>
            <select id="project-category" {...register("category")} className={selectClass} {...fieldA11y("project-category", errors.category?.message)}>
              <option value="">{copy.categoryPlaceholder}</option>
              {categories.map((item) => <option key={item} value={item}>{translateValue(item, t.common.categories)}</option>)}
            </select>
          </FormField>
          <FormField id="project-city" label={copy.city} error={errors.city?.message}>
            <select id="project-city" {...register("city")} className={selectClass} {...fieldA11y("project-city", errors.city?.message)}>
              <option value="">{copy.cityPlaceholder}</option>
              {projectCities.map((city) => <option key={city} value={city}>{translateValue(city, t.common.cities)}</option>)}
            </select>
          </FormField>
        </div>
        )}
      </Section>

      {limited ? (
        <Section title={copy.sections.cover}>
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-card border border-hairline bg-inset">
            <ProjectCover src={preview} title={project?.title ?? copy.coverPreview} className="absolute inset-0" />
          </div>
          <p className="text-sm leading-5 text-ink-secondary">{notes.readOnlyField}</p>
        </Section>
      ) : (
      <Section title={copy.sections.cover}>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="group relative flex aspect-[16/9] w-full items-center justify-center overflow-hidden rounded-card border border-hairline bg-inset"
        >
          <ProjectCover src={preview} title={copy.coverPreview} className="absolute inset-0" />
          <span className="absolute inset-x-4 bottom-4 flex min-h-11 items-center justify-center gap-2 rounded-button bg-surface px-4 text-[15px] font-semibold text-ink shadow-lg group-hover:bg-page">
            <ImagePlus aria-hidden="true" className="size-5" />{preview ? copy.replaceCover : copy.addCover}
          </span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) setPreview(URL.createObjectURL(file));
          }}
        />
        <p className="text-sm leading-5 text-ink-secondary">{copy.coverHint}</p>
      </Section>
      )}

      <Section title={copy.sections.place}>
        <div className="grid gap-5 sm:grid-cols-2">
          {limited ? <LockedField id="project-format" label={copy.format} value={project?.format === "online" ? copy.formatOnline : copy.formatOffline} /> : (
            <FormField id="project-format" label={copy.format}>
              <select id="project-format" {...register("format")} className={selectClass}>
                <option value="offline">{copy.formatOffline}</option>
                <option value="online">{copy.formatOnline}</option>
              </select>
            </FormField>
          )}
          <FormField id="project-address" label={copy.address} error={errors.address?.message}>
            <Input id="project-address" {...register("address")} disabled={format === "online"} placeholder={format === "online" ? copy.addressNotNeeded : copy.addressPlaceholder} {...fieldA11y("project-address", errors.address?.message)} />
          </FormField>
          <FormField id="project-start" label={copy.start} error={errors.start_date?.message}>
            <Input id="project-start" type="datetime-local" step={900} {...register("start_date")} {...fieldA11y("project-start", errors.start_date?.message)} />
          </FormField>
          <FormField id="project-end" label={copy.end} error={errors.end_date?.message}>
            <Input id="project-end" type="datetime-local" step={900} {...register("end_date")} {...fieldA11y("project-end", errors.end_date?.message)} />
          </FormField>
        </div>
      </Section>

      {limited ? (
        <Section title={copy.sections.benefits}>
          <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {benefitOptions.filter(({ value }) => selectedBenefits.includes(value)).map(({ value, icon: Icon }) => (
              <li key={value} className="flex min-h-14 items-center gap-3 rounded-row border border-hairline bg-inset p-3.5">
                <Icon aria-hidden="true" className="size-5 shrink-0 text-ink-secondary" />
                <span className="text-[15px] leading-5 font-semibold">{t.common.benefits[value]}</span>
              </li>
            ))}
          </ul>
          {hasVolunteerHours ? <LockedField id="project-hours" label={copy.volunteerHours} value={String(project?.volunteer_hours ?? "")} className="sm:max-w-40" /> : null}
          <p className="text-sm leading-5 text-ink-secondary">{notes.readOnlyField}</p>
        </Section>
      ) : (
      <Section title={copy.sections.benefits}>
        <fieldset className="grid gap-3" aria-describedby={errors.benefits?.message ? "project-benefits-error" : "project-benefits-hint"}>
          <legend className="sr-only">{copy.sections.benefits}</legend>
          <p id="project-benefits-hint" className="text-sm leading-5 text-ink-secondary">{copy.benefitsHint}</p>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {benefitOptions.map(({ value, icon: Icon }) => {
              const selected = selectedBenefits.includes(value);
              return (
                <label key={value} className={cn("flex min-h-14 cursor-pointer items-center gap-3 rounded-row border p-3.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand", selected ? "border-ink bg-surface" : "border-hairline bg-surface hover:bg-page")}>
                  <input type="checkbox" value={value} {...register("benefits")} className="size-5 shrink-0 accent-ink" />
                  <Icon aria-hidden="true" className="size-5 shrink-0 text-ink-secondary" />
                  <span className="text-[15px] leading-5 font-semibold">{t.common.benefits[value]}</span>
                </label>
              );
            })}
          </div>
          {errors.benefits?.message ? <p id="project-benefits-error" className="text-sm leading-5 text-negative-foreground">{errors.benefits.message}</p> : null}
        </fieldset>
        {hasVolunteerHours ? (
          <FormField id="project-hours" label={copy.volunteerHours} error={errors.volunteer_hours?.message}>
            <Input id="project-hours" type="number" inputMode="decimal" min={0.5} step="0.5" className="sm:max-w-40" {...register("volunteer_hours")} {...fieldA11y("project-hours", errors.volunteer_hours?.message)} />
          </FormField>
        ) : null}
      </Section>
      )}

      <Section title={copy.sections.group}>
        <p className="flex items-start gap-3 rounded-row bg-inset p-3.5 text-[15px] leading-6">
          <MessageCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0" />{copy.groupNote}
        </p>
        {limited ? <LockedField id="project-whatsapp" label={copy.whatsapp} value={whatsappGroupUrl} /> : (
          <>
            <FormField id="project-whatsapp" label={copy.whatsapp} error={errors.whatsapp_group_url?.message}>
              <Input id="project-whatsapp" type="url" {...register("whatsapp_group_url")} placeholder="https://chat.whatsapp.com/..." autoComplete="off" {...fieldA11y("project-whatsapp", errors.whatsapp_group_url?.message)} />
            </FormField>
            <p className="-mt-2 text-sm leading-5 text-ink-secondary">{copy.whatsappHint}</p>
          </>
        )}
      </Section>

      <Section title={copy.sections.publication}>
        <FormField id="project-capacity" label={copy.capacity} error={errors.required_volunteers?.message}>
          <Input
            id="project-capacity"
            type="number"
            inputMode="numeric"
            min={Math.max(1, taken)}
            className="sm:max-w-40"
            {...register("required_volunteers")}
            aria-invalid={errors.required_volunteers?.message ? true : undefined}
            aria-describedby={errors.required_volunteers?.message ? "project-capacity-error" : capacityMinimum ? "project-capacity-minimum" : undefined}
          />
          {/* The error says the same, so the hint steps aside for it. */}
          {capacityMinimum && !errors.required_volunteers?.message ? <p id="project-capacity-minimum" className="text-sm leading-5 text-ink-secondary">{capacityMinimum}</p> : null}
        </FormField>
        <FormField id="project-requirements" label={copy.requirements} error={errors.requirements?.message}>
          <Textarea id="project-requirements" {...register("requirements")} placeholder={copy.requirementsPlaceholder} {...fieldA11y("project-requirements", errors.requirements?.message)} />
        </FormField>
        {isDraft && !limited ? (
          <FormField id="project-status" label={copy.publication}>
            <select id="project-status" {...register("status")} className={selectClass}>
              <option value="draft">{copy.saveDraft}</option>
              <option value="published">{copy.publishNow}</option>
            </select>
          </FormField>
        ) : null}
      </Section>

      {showTimeWarning ? (
        <p id="project-time-warning" role="status" className="flex items-start gap-3 rounded-row bg-waiting p-4 text-[15px] leading-6 font-semibold text-waiting-foreground">
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />{notes.timeWarning}
        </p>
      ) : null}
      <FormMessage message={message} />
      <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <Button asChild type="button" variant="secondary" size="lg">
          <Link href={project ? `/coordinator/projects/${project.id}` : "/coordinator/projects"}>{copy.cancel}</Link>
        </Button>
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="animate-spin" /> : <Save />}
          {project ? copy.save : copy.create}
        </Button>
      </div>
    </form>
  );
}

/** A field a project coordinator sees but does not change: a real read-only input, not sent with the form. */
function LockedField({ id, label, value, className }: { id: string; label: string; value: string; className?: string }) {
  const { t } = useLanguage();
  return (
    <FormField id={id} label={label}>
      <Input id={id} readOnly aria-readonly="true" value={value} title={t.roles.form.readOnlyField} className={cn("border-hairline bg-inset text-ink-secondary focus-visible:border-control", className)} />
    </FormField>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-5 rounded-card border border-hairline bg-surface p-4 sm:p-6">
      <h2 className="text-lg font-extrabold">{title}</h2>
      {children}
    </section>
  );
}
