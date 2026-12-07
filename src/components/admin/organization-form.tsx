"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { FormField, fieldA11y } from "@/components/forms/form-field";
import { useLanguage } from "@/components/i18n/language-provider";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createOrganizationAction, updateOrganizationAction } from "@/lib/actions/admin";
import { errorText } from "@/lib/errors";
import { SLUG_PATTERN, slugify } from "@/lib/slug";
import { projectCities } from "@/lib/validations";
import { translateValue } from "@/lib/i18n/format";

export type OrganizationValues = { name: string; slug: string; summary: string; category: string; city: string };

const selectClass = "h-12 w-full rounded-control border border-control bg-surface px-3.5 text-base text-ink outline-none focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand aria-[invalid=true]:border-negative-foreground md:text-[15px]";

/**
 * Name, slug, summary, category and city of an organization. On a new
 * organization the slug follows the name (transliterated) until it is edited.
 */
export function OrganizationForm({ id, initial }: { id?: string; initial?: OrganizationValues }) {
  const router = useRouter();
  const { t } = useLanguage();
  const copy = t.admin.form;
  const [values, setValues] = useState<OrganizationValues>(initial ?? { name: "", slug: "", summary: "", category: "", city: projectCities[0] });
  const [slugEdited, setSlugEdited] = useState(Boolean(id));
  const [errors, setErrors] = useState<Partial<Record<keyof OrganizationValues, string>>>({});
  const [message, setMessage] = useState<string>();
  const [busy, setBusy] = useState(false);

  function update<K extends keyof OrganizationValues>(key: K, value: string) {
    setValues((current) => {
      const next = { ...current, [key]: value };
      if (key === "name" && !slugEdited) next.slug = slugify(value);
      return next;
    });
  }

  function validate() {
    const next: typeof errors = {};
    const name = values.name.trim();
    if (name.length < 2 || name.length > 120) next.name = copy.validation.name;
    if (!SLUG_PATTERN.test(values.slug) || values.slug.length > 80) next.slug = copy.validation.slug;
    if (values.summary.trim().length > 160) next.summary = copy.validation.summary;
    if (!(projectCities as readonly string[]).includes(values.city)) next.city = copy.validation.city;
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage(undefined);
    if (!validate()) return;
    setBusy(true);
    const payload = { name: values.name.trim(), slug: values.slug, summary: values.summary.trim(), category: values.category || null, city: values.city };
    const result = id ? await updateOrganizationAction(id, payload) : await createOrganizationAction(payload);
    setBusy(false);
    if (!result.success) {
      if (result.error === "slug_taken") setErrors((current) => ({ ...current, slug: errorText("slug_taken", t) }));
      else setMessage(errorText(result.error, t));
      return;
    }
    toast.success(id ? copy.saved : copy.created);
    if (!id && result.data && "id" in result.data) router.push(`/admin/organizations/${result.data.id}`);
    router.refresh();
  }

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="grid gap-5">
      <FormField id="org-name" label={copy.name} error={errors.name}>
        <Input id="org-name" value={values.name} onChange={(event) => update("name", event.target.value)} maxLength={120} {...fieldA11y("org-name", errors.name)} />
      </FormField>
      <FormField id="org-slug" label={copy.slug} error={errors.slug}>
        <Input
          id="org-slug"
          value={values.slug}
          onChange={(event) => { setSlugEdited(true); update("slug", event.target.value.toLowerCase()); }}
          maxLength={80}
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={errors.slug ? "org-slug-error org-slug-hint" : "org-slug-hint"}
          aria-invalid={errors.slug ? true : undefined}
        />
        <p id="org-slug-hint" className="text-sm leading-5 text-ink-secondary">{copy.slugHint}</p>
      </FormField>
      <FormField id="org-summary" label={copy.summary} error={errors.summary}>
        <Input id="org-summary" value={values.summary} onChange={(event) => update("summary", event.target.value)} maxLength={160} aria-describedby={errors.summary ? "org-summary-error org-summary-hint" : "org-summary-hint"} aria-invalid={errors.summary ? true : undefined} />
        <p id="org-summary-hint" className="text-sm leading-5 text-ink-secondary">{copy.summaryHint}</p>
      </FormField>
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField id="org-category" label={copy.category}>
          <select id="org-category" value={values.category} onChange={(event) => update("category", event.target.value)} className={selectClass}>
            <option value="">{copy.noCategory}</option>
            {Object.keys(t.common.categories).map((category) => <option key={category} value={category}>{translateValue(category, t.common.categories)}</option>)}
          </select>
        </FormField>
        <FormField id="org-city" label={copy.city} error={errors.city}>
          <select id="org-city" value={values.city} onChange={(event) => update("city", event.target.value)} className={selectClass} {...fieldA11y("org-city", errors.city)}>
            {projectCities.map((city) => <option key={city} value={city}>{translateValue(city, t.common.cities)}</option>)}
          </select>
        </FormField>
      </div>
      <FormMessage message={message} />
      <Button type="submit" disabled={busy} className="w-full sm:w-fit">
        {busy ? <Loader2 className="animate-spin" /> : null}
        {id ? copy.save : copy.create}
      </Button>
    </form>
  );
}
