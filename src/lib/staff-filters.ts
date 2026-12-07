import type { Database } from "@/types/database";

type ApplicationStatus = Database["public"]["Enums"]["application_status"];

export type ApplicationsFilter = "pending" | "approved" | "rejected";

/** Which application statuses each filter of the staff applications screen shows. */
export const filterStatuses: Record<ApplicationsFilter, ApplicationStatus[]> = {
  pending: ["pending"],
  // Approved includes people already checked in.
  approved: ["approved", "attended", "completed"],
  rejected: ["rejected"],
};
