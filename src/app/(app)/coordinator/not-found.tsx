import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { coordinatesProjects, getStaffMembership } from "@/lib/auth";
import { getServerDictionary } from "@/lib/i18n/server";

/**
 * Staff pages for a project or volunteer the caller has nothing to do with.
 * The way out depends on who is asking: «Сегодня» for an organization
 * coordinator, «Координирую» for a project coordinator, the feed for anyone else.
 */
export default async function StaffNotFound() {
  const { t } = await getServerDictionary();
  const action = (await getStaffMembership())
    ? { label: t.coordinator.checkin.toStart, href: "/cabinet" }
    : (await coordinatesProjects())
      ? { label: t.roles.coordinating.notFoundAction, href: "/coordinating" }
      : { label: t.coordinator.checkin.toStart, href: "/dashboard" };
  return (
    <EmptyState
      className="mt-4"
      icon={SearchX}
      title={t.coordinator.common.notFoundTitle}
      description={t.coordinator.common.notFoundText}
      action={action}
    />
  );
}
