"use client";

import { Award, CalendarCheck2, EyeOff, Medal } from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import { PersonAvatar, useHoursFormat } from "@/components/coordinator/person";
import { EmptyState } from "@/components/shared/empty-state";
import { formatDate } from "@/lib/datetime";
import { fill, translateValue } from "@/lib/i18n/format";

export type PublicVolunteer = {
  name: string;
  avatarUrl: string | null;
  bio: string | null;
  confirmedHours: number;
  completedProjects: number;
  isPublic: boolean;
};
export type PublicVolunteerProject = { id: string; title: string; city: string; endDate: string; hours: number };
export type PublicVolunteerAchievement = { id: string; title: string; description: string; requiredHours: number; awardedAt: string };

/**
 * /volunteers/[id]: a volunteer's public page. Shown to everyone only while the
 * public profile is on; the owner also sees their own hidden page, with a notice.
 */
export function PublicVolunteerView({ profile, projects, achievements }: { profile: PublicVolunteer; projects: PublicVolunteerProject[]; achievements: PublicVolunteerAchievement[] }) {
  const { locale, t } = useLanguage();
  const copy = t.marketing.volunteerProfile;
  const personal = t.personal.publicProfile;
  const hours = useHoursFormat();

  return (
    <div className="mx-auto w-full max-w-[880px] px-4 py-8 sm:px-6 sm:py-12">
      {profile.isPublic ? null : (
        <p role="status" className="mb-5 flex items-start gap-3 rounded-row bg-inset p-4 text-[15px] leading-6 font-semibold">
          <EyeOff aria-hidden="true" className="mt-0.5 size-5 shrink-0" />{personal.hiddenNotice}
        </p>
      )}

      <section className="rounded-card border border-hairline bg-surface p-5 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <PersonAvatar name={profile.name} avatarUrl={profile.avatarUrl} className="size-20 text-xl" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink-secondary">{copy.role}</p>
            <h1 className="mt-1 text-[26px] leading-tight font-extrabold tracking-tight break-words sm:text-[32px]">{profile.name}</h1>
          </div>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-2 sm:max-w-sm">
          <div className="rounded-row bg-inset p-3">
            <dt className="text-sm text-ink-secondary">{copy.hours}</dt>
            <dd className="mt-0.5 text-2xl font-extrabold">{hours(profile.confirmedHours)}</dd>
          </div>
          <div className="rounded-row bg-inset p-3">
            <dt className="text-sm text-ink-secondary">{copy.projects}</dt>
            <dd className="mt-0.5 text-2xl font-extrabold">{profile.completedProjects}</dd>
          </div>
        </dl>
        {profile.bio ? <p className="mt-5 max-w-2xl text-[15px] leading-6 whitespace-pre-line text-ink-secondary">{profile.bio}</p> : null}
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <section>
          <h2 className="text-lg font-extrabold">{copy.completedProjects}</h2>
          {projects.length ? (
            <ul className="mt-3 grid gap-2">
              {projects.map((project) => (
                <li key={project.id} className="flex min-h-16 items-center gap-3 rounded-row border border-hairline bg-surface p-3.5">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-inset"><CalendarCheck2 aria-hidden="true" className="size-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold break-words">{project.title}</span>
                    <span className="mt-0.5 block text-sm text-ink-secondary">{translateValue(project.city, t.common.cities)} · {formatDate(project.endDate, locale, "full")}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-bold">{fill(personal.hoursValue, { count: hours(project.hours) })}</span>
                    <span className="block text-sm text-ink-secondary">{copy.confirmed}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState className="mt-3" title={copy.emptyHistoryTitle} description={copy.emptyHistoryDescription} />
          )}
        </section>
        <section>
          <h2 className="text-lg font-extrabold">{copy.achievements}</h2>
          {achievements.length ? (
            <ul className="mt-3 grid gap-2">
              {achievements.map((achievement) => {
                const key = String(achievement.requiredHours) as keyof typeof t.common.achievements;
                const localized = t.common.achievements[key];
                return (
                  <li key={achievement.id} className="rounded-row border border-hairline bg-surface p-3.5">
                    <span className="flex items-center gap-3">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-inset"><Medal aria-hidden="true" className="size-5" /></span>
                      <span className="min-w-0">
                        <span className="block font-bold">{localized?.title ?? achievement.title}</span>
                        <span className="block text-sm text-ink-secondary">{fill(personal.achievementHours, { count: hours(achievement.requiredHours) })}</span>
                      </span>
                    </span>
                    <span className="mt-2 block text-sm leading-5 text-ink-secondary">{localized?.description ?? achievement.description}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState className="mt-3" icon={Award} title={copy.emptyAchievementsTitle} description={copy.emptyAchievementsDescription} />
          )}
        </section>
      </div>
    </div>
  );
}
