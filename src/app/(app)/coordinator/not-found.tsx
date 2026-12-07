import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { getServerDictionary } from "@/lib/i18n/server";

/** Staff pages for a project or volunteer that is not in the caller's organization. */
export default async function StaffNotFound() {
  const { t } = await getServerDictionary();
  return (
    <EmptyState
      className="mt-4"
      icon={SearchX}
      title={t.coordinator.common.notFoundTitle}
      description={t.coordinator.common.notFoundText}
      action={{ label: t.coordinator.checkin.toStart, href: "/cabinet" }}
    />
  );
}
