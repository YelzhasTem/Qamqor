import type { Database } from "@/types/database";

export type UserRole = Database["public"]["Enums"]["user_role"];

/**
 * How a person manages a project (public.project_access): as an organization
 * coordinator of its organization, or as a project coordinator assigned to it.
 */
export type ProjectAccess = "organization" | "project";
