// End-to-end smoke test of the main workflow through the public API, on
// temporary users and a temporary organization. LOCAL stack only.
//
//   npm run test:supabase
//
// Since Part 3 every staff permission comes from organization_members, and
// status changes, check-in and hours go through database functions. Since
// Part 4b the only staff role is the organization coordinator (membership
// role head): the client called `coordinator` here is one, and the retired
// team role coordinator can no longer be stored. Each permission of the old
// workflow is proved through the new path, and each old path is shown to fail.
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";

import { clientOptions, getLocalSupabaseConfig } from "./lib/local-supabase.mjs";

const { url, anonKey, serviceKey } = getLocalSupabaseConfig();

const admin = createClient(url, serviceKey, clientOptions);
const volunteer = createClient(url, anonKey, clientOptions);
const coordinator = createClient(url, anonKey, clientOptions);
const loneCoordinator = createClient(url, anonKey, clientOptions);
const platformAdmin = createClient(url, anonKey, clientOptions);
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const password = `Qamqor-${crypto.randomUUID()}!`;
const users = {};
let organizationId;

async function createUser(key, metadata, role) {
  const email = `${key}-${suffix}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: metadata });
  assert.ifError(error);
  users[key] = data.user.id;
  if (role) assert.ifError((await admin.from("profiles").update({ role }).eq("id", data.user.id)).error);
  return email;
}

const projectRow = (overrides = {}) => ({
  coordinator_id: users.coordinator,
  organization_id: organizationId,
  title: "Qamqor smoke test project",
  description: "Временный проект для проверки полного рабочего цикла платформы Qamqor.",
  category: "Экология",
  city: "Алматы",
  address: "Тестовый адрес",
  format: "offline",
  // Starts an hour ago, so check-in is open today.
  start_date: new Date(Date.now() - 3_600_000).toISOString(),
  end_date: new Date(Date.now() + 172_800_000).toISOString(),
  volunteer_hours: 6,
  required_volunteers: 3,
  benefits: ["volunteer_hours", "meals"],
  status: "draft",
  ...overrides,
});

try {
  const { data: organization, error: organizationError } = await admin.from("organizations")
    .insert({ slug: `smoke-${suffix}`, name: `Smoke ${suffix}`, summary: "Temporary" })
    .select("id").single();
  assert.ifError(organizationError);
  organizationId = organization.id;

  const volunteerEmail = await createUser("volunteer", { full_name: "Тестовый Волонтёр", city: "Алматы", role: "volunteer" });
  const { data: sanitizedVolunteer, error: sanitizedVolunteerError } = await admin.auth.admin.getUserById(users.volunteer);
  assert.ifError(sanitizedVolunteerError);
  assert.equal(sanitizedVolunteer.user.user_metadata.city, undefined, "User city metadata must be removed at registration");
  const { error: removedProfileCityError } = await admin.from("profiles").select("city").limit(1);
  assert(removedProfileCityError, "Profiles must not expose a city column");

  const coordinatorEmail = await createUser("coordinator", { full_name: "Тестовый Координатор", role: "coordinator" }, "coordinator");
  const loneEmail = await createUser("lone", { full_name: "Координатор без организации" }, "coordinator");
  const adminEmail = await createUser("admin", { full_name: "Тестовый Администратор" }, "admin");
  // Old path: the team role coordinator. Refused for every writer now.
  const { error: retiredRoleError } = await admin.from("organization_members").insert({ organization_id: organizationId, user_id: users.coordinator, role: "coordinator" });
  assert.equal(retiredRoleError?.code, "23514", "The team role coordinator must not be stored");
  // New path: an organization coordinator (role head).
  assert.ifError((await admin.from("organization_members").insert({ organization_id: organizationId, user_id: users.coordinator, role: "head" })).error);
  assert.ifError((await admin.from("organization_members").insert({ organization_id: organizationId, user_id: users.volunteer, role: "volunteer" })).error);

  assert.ifError((await volunteer.auth.signInWithPassword({ email: volunteerEmail, password })).error);
  assert.ifError((await coordinator.auth.signInWithPassword({ email: coordinatorEmail, password })).error);
  assert.ifError((await loneCoordinator.auth.signInWithPassword({ email: loneEmail, password })).error);
  assert.ifError((await platformAdmin.auth.signInWithPassword({ email: adminEmail, password })).error);

  const { data: listedUsers, error: listUsersError } = await platformAdmin.rpc("admin_list_users");
  assert.ifError(listUsersError);
  assert(listedUsers.length >= 3, "Administrator must be able to list users");
  assert.equal("city" in listedUsers[0], false, "Administrator user list must not expose a city");

  // Old path: a coordinator profile without an organization created a project with no organization.
  const { error: noOrgError } = await coordinator.from("projects").insert(projectRow({ organization_id: null })).select("id").single();
  assert(noOrgError, "A project without an organization must be refused");
  const { error: loneError } = await loneCoordinator.from("projects").insert(projectRow({ coordinator_id: users.lone })).select("id").single();
  assert(loneError, "A coordinator account that is not an organization coordinator must not create the organization's projects");

  // New path: an organization coordinator creates a draft in their organization.
  const { data: project, error: projectError } = await coordinator.from("projects").insert(projectRow()).select("id").single();
  assert.ifError(projectError);

  const whatsappGroupUrl = "https://chat.whatsapp.com/QamqorSmokeTest123456";
  assert.ifError((await coordinator.from("project_whatsapp_groups").insert({ project_id: project.id, whatsapp_group_url: whatsappGroupUrl })).error);
  assert.ifError((await coordinator.from("projects").update({ status: "published" }).eq("id", project.id)).error);

  const { data: hiddenWhatsappGroup, error: hiddenWhatsappError } = await volunteer.from("project_whatsapp_groups").select("whatsapp_group_url").eq("project_id", project.id);
  assert.ifError(hiddenWhatsappError);
  assert.equal(hiddenWhatsappGroup?.length, 0, "WhatsApp link must be hidden before application");

  const { data: application, error: applicationError } = await volunteer.rpc("apply_to_project", { target: project.id });
  assert.ifError(applicationError);
  assert.equal(application.status, "pending");

  const { data: visibleWhatsappGroup, error: visibleWhatsappError } = await volunteer.from("project_whatsapp_groups").select("whatsapp_group_url").eq("project_id", project.id).single();
  assert.ifError(visibleWhatsappError);
  assert.equal(visibleWhatsappGroup.whatsapp_group_url, whatsappGroupUrl);

  const { error: duplicateError } = await volunteer.from("project_applications").insert({ project_id: project.id, volunteer_id: users.volunteer });
  assert(duplicateError, "Duplicate application must be rejected");

  const { data: forbiddenMutation, error: projectMutationError } = await volunteer.from("projects").update({ title: "Forbidden" }).eq("id", project.id).select("id");
  assert.ifError(projectMutationError);
  assert.equal(forbiddenMutation?.length, 0, "Volunteer must not update coordinator projects");

  // Old path: direct status update. Refused for every client role now.
  const { error: directApproveError } = await coordinator.from("project_applications").update({ status: "approved" }).eq("id", application.id);
  assert(directApproveError, "Direct application updates must be refused");

  // New path: approve through set_application_status, check in by code.
  const { error: approveError } = await coordinator.rpc("set_application_status", { application_ids: [application.id], new_status: "approved" });
  assert.ifError(approveError);
  const { data: approved } = await coordinator.from("project_applications").select("status, checkin_code").eq("id", application.id).single();
  assert.equal(approved.status, "approved");
  const { data: checkedIn, error: checkInError } = await coordinator.rpc("check_in", { code: approved.checkin_code });
  assert.ifError(checkInError);
  assert.equal(checkedIn.outcome, "checked_in");

  // Old path: direct hours insert. Refused now; set_hours confirms instead.
  const { error: directHoursError } = await coordinator.from("volunteer_hours").insert({ volunteer_id: users.volunteer, project_id: project.id, hours: 6, confirmed_by: users.coordinator, status: "confirmed" });
  assert(directHoursError, "Direct hours inserts must be refused");
  const { data: pendingHours } = await coordinator.from("volunteer_hours").select("status, hours").eq("project_id", project.id).single();
  assert.deepEqual({ status: pendingHours.status, hours: Number(pendingHours.hours) }, { status: "pending", hours: 6 });
  const { error: hoursError } = await coordinator.rpc("set_hours", { application_ids: [application.id], decision: "confirm" });
  assert.ifError(hoursError);

  const [{ data: confirmedHours, error: hoursReadError }, { data: certificates, error: certificatesError }, { data: achievements, error: achievementsError }, { data: completed }] = await Promise.all([
    volunteer.from("volunteer_hours").select("hours,status,confirmed_by").eq("project_id", project.id),
    volunteer.from("certificates").select("id,certificate_url").eq("project_id", project.id),
    volunteer.from("volunteer_achievements").select("achievement_id").eq("volunteer_id", users.volunteer),
    volunteer.from("project_applications").select("status").eq("id", application.id).single(),
  ]);
  assert.ifError(hoursReadError);
  assert.ifError(certificatesError);
  assert.ifError(achievementsError);
  assert.equal(confirmedHours?.[0]?.status, "confirmed");
  assert.equal(confirmedHours?.[0]?.confirmed_by, users.coordinator);
  assert.equal(completed.status, "completed");
  assert.equal(certificates?.length, 1);
  assert((achievements?.length ?? 0) >= 1, "Confirmed hours should award achievements");

  const { data: blockedPrivateProfile } = await coordinator.from("profiles").select("phone").eq("id", users.volunteer).maybeSingle();
  assert.equal(blockedPrivateProfile, null, "Coordinator must not read another private profile row");
  // A hidden profile (the default) is not public; once the volunteer turns it on, anyone reads it.
  const { data: hiddenProfile } = await coordinator.from("public_volunteer_profiles").select("id").eq("id", users.volunteer);
  assert.equal(hiddenProfile?.length ?? 0, 0, "A hidden profile must not be readable by others");
  assert.ifError((await volunteer.from("profiles").update({ public_profile: true }).eq("id", users.volunteer)).error);
  const { data: publicProfile, error: publicProfileError } = await coordinator.from("public_volunteer_profiles").select("id,full_name,confirmed_hours").eq("id", users.volunteer).single();
  assert.ifError(publicProfileError);
  assert.equal(publicProfile.id, users.volunteer);
  assert.equal(Number(publicProfile.confirmed_hours), 6);

  // Delete: only a project without applications; the one above is refused.
  const { data: deletedWithApplications } = await coordinator.from("projects").delete().eq("id", project.id).select("id");
  assert.equal(deletedWithApplications?.length ?? 0, 0, "A project with applications must not be deleted");
  const { data: emptyProject, error: emptyProjectError } = await coordinator.from("projects").insert(projectRow({ title: "Qamqor smoke empty project" })).select("id").single();
  assert.ifError(emptyProjectError);
  const { data: deleted, error: deleteError } = await coordinator.from("projects").delete().eq("id", emptyProject.id).select("id");
  assert.ifError(deleteError);
  assert.equal(deleted.length, 1, "Staff delete a project without applications");

  const { error: forbiddenDeleteError } = await coordinator.rpc("admin_delete_volunteer_user", { target_user_id: users.volunteer });
  assert(forbiddenDeleteError, "Coordinator must not delete volunteer accounts");

  const { error: deleteVolunteerError } = await platformAdmin.rpc("admin_delete_volunteer_user", { target_user_id: users.volunteer });
  assert.ifError(deleteVolunteerError);
  const { data: deletedVolunteer } = await admin.auth.admin.getUserById(users.volunteer);
  assert.equal(deletedVolunteer.user, null, "Administrator deletion must remove the Auth account");
  delete users.volunteer;

  console.log("Supabase smoke test passed: auth without user cities, roles, the retired team role, organization coordinators, project create/publish/delete, private WhatsApp access, application, set_application_status, check_in, set_hours, achievement, certificate, refused direct writes and admin-only volunteer deletion.");
} finally {
  for (const id of Object.values(users)) await admin.auth.admin.deleteUser(id);
  if (organizationId) {
    await admin.from("projects").delete().eq("organization_id", organizationId);
    await admin.from("organizations").delete().eq("id", organizationId);
  }
}
