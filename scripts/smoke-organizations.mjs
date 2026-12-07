// Access checks for organizations and membership, run as an ordinary volunteer
// and as an anonymous visitor through the public API, exactly as any client
// (web or native) would call it. LOCAL stack only.
//
//   npm run test:access
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { clientOptions, getLocalSupabaseConfig } from "./lib/local-supabase.mjs";

const { url, anonKey, serviceKey } = getLocalSupabaseConfig();
const admin = createClient(url, serviceKey, clientOptions);
const anon = createClient(url, anonKey, clientOptions);
const volunteer = createClient(url, anonKey, clientOptions);
const coordinator = createClient(url, anonKey, clientOptions);

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const password = `Access-${crypto.randomUUID()}!`;
const createdUsers = [];
const createdOrgs = [];
const results = [];

async function check(name, fn) {
  await fn();
  results.push(name);
}

async function createOrg(status, label = status) {
  const { data, error } = await admin
    .from("organizations")
    .insert({ slug: `access-test-${label}-${suffix}`, name: `Access test ${label} ${suffix}`, summary: "Temporary", category: "Другое", status })
    .select("id")
    .single();
  assert.ifError(error);
  createdOrgs.push(data.id);
  return data.id;
}

try {
  const activeOrg = await createOrg("active");
  const hiddenOrg = await createOrg("hidden");

  // A volunteer created through the admin API who asks for the coordinator role.
  const { data: volunteerUser, error: volunteerError } = await admin.auth.admin.createUser({
    email: `access-volunteer-${suffix}@example.test`,
    password,
    email_confirm: true,
    user_metadata: { full_name: "Access Volunteer", role: "coordinator" },
  });
  assert.ifError(volunteerError);
  const volunteerId = volunteerUser.user.id;
  createdUsers.push(volunteerId);

  const { data: coordinatorUser, error: coordinatorError } = await admin.auth.admin.createUser({
    email: `access-coordinator-${suffix}@example.test`,
    password,
    email_confirm: true,
    user_metadata: { full_name: "Access Coordinator" },
  });
  assert.ifError(coordinatorError);
  const coordinatorId = coordinatorUser.user.id;
  createdUsers.push(coordinatorId);
  assert.ifError((await admin.from("organization_members").insert({ organization_id: activeOrg, user_id: coordinatorId, role: "coordinator" })).error);

  assert.ifError((await volunteer.auth.signInWithPassword({ email: `access-volunteer-${suffix}@example.test`, password })).error);
  assert.ifError((await coordinator.auth.signInWithPassword({ email: `access-coordinator-${suffix}@example.test`, password })).error);

  await check("sign-up metadata role=coordinator still creates a volunteer (admin API)", async () => {
    const { data } = await admin.from("profiles").select("role").eq("id", volunteerId).single();
    assert.equal(data.role, "volunteer");
  });

  await check("public sign-up with role=coordinator in metadata creates a volunteer", async () => {
    const email = `access-signup-${suffix}@example.test`;
    const { data, error } = await anon.auth.signUp({ email, password, options: { data: { full_name: "Access Signup", role: "coordinator" } } });
    assert.ifError(error);
    createdUsers.push(data.user.id);
    const { data: profile } = await admin.from("profiles").select("role").eq("id", data.user.id).single();
    assert.equal(profile.role, "volunteer");
  });

  await check("anon reads active organizations but not hidden ones", async () => {
    const { data, error } = await anon.from("organizations").select("id").in("id", [activeOrg, hiddenOrg]);
    assert.ifError(error);
    assert.deepEqual(data.map((row) => row.id), [activeOrg]);
  });

  await check("anon cannot read memberships or call join_organization", async () => {
    const { data } = await anon.from("organization_members").select("user_id").limit(1);
    assert.equal(data?.length ?? 0, 0);
    const { error } = await anon.rpc("join_organization", { target: activeOrg });
    assert(error, "anon must not execute join_organization");
  });

  await check("volunteer cannot create or edit organizations", async () => {
    const { error: insertError } = await volunteer.from("organizations").insert({ slug: `access-forbidden-${suffix}`, name: "Forbidden org" });
    assert(insertError, "insert into organizations must fail");
    const { data: updated } = await volunteer.from("organizations").update({ name: "Renamed" }).eq("id", activeOrg).select("id");
    assert.equal(updated?.length ?? 0, 0);
  });

  await check("volunteer cannot insert into organization_members directly", async () => {
    const { error } = await volunteer.from("organization_members").insert({ organization_id: activeOrg, user_id: volunteerId, role: "volunteer" });
    assert(error, "direct membership insert must fail");
    const { data } = await admin.from("organization_members").select("role").eq("organization_id", activeOrg).eq("user_id", volunteerId);
    assert.equal(data.length, 0);
  });

  await check("volunteer cannot join a hidden organization", async () => {
    const { error } = await volunteer.rpc("join_organization", { target: hiddenOrg });
    assert(error, "joining a hidden organization must fail");
    const { data } = await admin.from("organization_members").select("role").eq("organization_id", hiddenOrg).eq("user_id", volunteerId);
    assert.equal(data.length, 0);
  });

  await check("volunteer joins an active organization as volunteer, twice without error", async () => {
    const first = await volunteer.rpc("join_organization", { target: activeOrg });
    assert.ifError(first.error);
    assert.equal(first.data.role, "volunteer");
    const second = await volunteer.rpc("join_organization", { target: activeOrg });
    assert.ifError(second.error);
    const { data } = await volunteer.from("organization_members").select("organization_id, role").eq("user_id", volunteerId);
    assert.deepEqual(data, [{ organization_id: activeOrg, role: "volunteer" }]);
  });

  await check("volunteer cannot change their own membership role", async () => {
    const { data: updated } = await volunteer.from("organization_members").update({ role: "head" }).eq("organization_id", activeOrg).eq("user_id", volunteerId).select("role");
    assert.equal(updated?.length ?? 0, 0);
    const { data } = await admin.from("organization_members").select("role").eq("organization_id", activeOrg).eq("user_id", volunteerId).single();
    assert.equal(data.role, "volunteer");
  });

  await check("volunteer cannot read other members of the organization", async () => {
    const { data } = await volunteer.from("organization_members").select("user_id").eq("organization_id", activeOrg);
    assert.deepEqual(data.map((row) => row.user_id), [volunteerId]);
  });

  await check("volunteer cannot set profiles.onboarded_at or role directly", async () => {
    const { error: onboardError } = await volunteer.from("profiles").update({ onboarded_at: new Date().toISOString() }).eq("id", volunteerId);
    assert(onboardError, "direct onboarded_at update must fail");
    const { error: roleError } = await volunteer.from("profiles").update({ role: "coordinator" }).eq("id", volunteerId);
    assert(roleError, "direct role update must fail");
    const { data } = await admin.from("profiles").select("onboarded_at, role").eq("id", volunteerId).single();
    assert.equal(data.onboarded_at, null);
    assert.equal(data.role, "volunteer");
  });

  await check("complete_onboarding sets onboarded_at once", async () => {
    const first = await volunteer.rpc("complete_onboarding");
    assert.ifError(first.error);
    assert(first.data, "complete_onboarding must return the timestamp");
    const second = await volunteer.rpc("complete_onboarding");
    assert.ifError(second.error);
    assert.equal(new Date(second.data).getTime(), new Date(first.data).getTime());
  });

  await check("volunteer leaves an organization", async () => {
    assert.ifError((await volunteer.rpc("leave_organization", { target: activeOrg })).error);
    const { data } = await admin.from("organization_members").select("role").eq("organization_id", activeOrg).eq("user_id", volunteerId);
    assert.equal(data.length, 0);
  });

  await check("coordinator cannot leave through leave_organization", async () => {
    const { error } = await coordinator.rpc("leave_organization", { target: activeOrg });
    assert(error, "coordinator leave must fail");
    assert.equal(error.code, "42501");
    const { data } = await admin.from("organization_members").select("role").eq("organization_id", activeOrg).eq("user_id", coordinatorId).single();
    assert.equal(data.role, "coordinator");
  });

  // Applications, check-in codes, apply_to_project, leave_organization, feed.

  // The coordinator account becomes a coordinator profile for the checks below
  // (approving applications and "not a volunteer").
  assert.ifError((await admin.from("profiles").update({ role: "coordinator" }).eq("id", coordinatorId)).error);

  const extraVolunteer = async (label) => {
    const email = `access-${label}-${suffix}@example.test`;
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: `Access ${label}` } });
    assert.ifError(error);
    createdUsers.push(data.user.id);
    const client = createClient(url, anonKey, clientOptions);
    assert.ifError((await client.auth.signInWithPassword({ email, password })).error);
    return { id: data.user.id, client };
  };
  const member = await extraVolunteer("member");
  const outsider = await extraVolunteer("outsider");
  const leaver = await extraVolunteer("leaver");
  const filler = await extraVolunteer("filler");
  for (const person of [member, leaver, filler]) {
    assert.ifError((await person.client.rpc("join_organization", { target: activeOrg })).error);
  }

  const createProject = async (label, { org = activeOrg, capacity = 5, startsInHours = 24, hoursLong = 3 } = {}) => {
    const start = Date.now() + startsInHours * 3_600_000;
    const { data, error } = await admin.from("projects").insert({
      coordinator_id: coordinatorId,
      organization_id: org,
      title: `Access ${label} ${suffix}`.slice(0, 160),
      description: "Temporary project for the organization access checks.",
      category: "Другое",
      city: "Алматы",
      address: "Test address",
      start_date: new Date(start).toISOString(),
      end_date: new Date(start + hoursLong * 3_600_000).toISOString(),
      volunteer_hours: 2,
      benefits: ["volunteer_hours"],
      required_volunteers: capacity,
      status: "published",
    }).select("id").single();
    assert.ifError(error);
    return data.id;
  };
  const moveToPast = async (projectId) => {
    const start = Date.now() - 3 * 86_400_000;
    assert.ifError((await admin.from("projects").update({ start_date: new Date(start).toISOString(), end_date: new Date(start + 3_600_000).toISOString() }).eq("id", projectId)).error);
  };
  // Approvals and rejections go through set_application_status as staff. Other
  // moves are test setup only and use the service role (the API has no direct
  // update path for any client role since Part 3).
  const approve = async (applicationId, status = "approved") => {
    const { error } = ["approved", "rejected"].includes(status)
      ? await coordinator.rpc("set_application_status", { application_ids: [applicationId], new_status: status })
      : await admin.from("project_applications").update({ status }).eq("id", applicationId);
    assert.ifError(error);
    const { data } = await admin.from("project_applications").select("status, checkin_code").eq("id", applicationId).single();
    assert.equal(data.status, status);
    return data;
  };

  const openProject = await createProject("open");
  const fullProject = await createProject("full", { capacity: 1 });
  const finishedProject = await createProject("finished");
  const hiddenOrgProject = await createProject("hidden-org", { org: hiddenOrg });
  await moveToPast(finishedProject);

  await check("volunteer cannot create an approved application (always pending, no code)", async () => {
    const { data, error } = await member.client.from("project_applications")
      .insert({ project_id: openProject, volunteer_id: member.id, status: "approved" })
      .select("id, status, checkin_code").single();
    assert.ifError(error);
    assert.equal(data.status, "pending");
    assert.equal(data.checkin_code, null);
    assert.ifError((await member.client.from("project_applications").delete().eq("id", data.id)).error);
  });

  await check("volunteer cannot set a check-in code, on insert or update", async () => {
    const { error: insertError } = await member.client.from("project_applications")
      .insert({ project_id: openProject, volunteer_id: member.id, checkin_code: "chosen-by-the-client-0000000" });
    assert(insertError, "writing checkin_code on insert must fail");
    const { data: application, error } = await member.client.rpc("apply_to_project", { target: openProject });
    assert.ifError(error);
    const { error: updateError } = await member.client.from("project_applications")
      .update({ checkin_code: "chosen-by-the-client-0000000" }).eq("id", application.id);
    assert(updateError, "writing checkin_code on update must fail");
    const { error: statusError, data: statusRows } = await member.client.from("project_applications")
      .update({ status: "approved" }).eq("id", application.id).select("id");
    assert(statusError || (statusRows?.length ?? 0) === 0, "volunteer must not approve their own application");
    const { data } = await admin.from("project_applications").select("status, checkin_code").eq("id", application.id).single();
    assert.deepEqual(data, { status: "pending", checkin_code: null });
  });

  await check("non-member cannot insert an application directly", async () => {
    const { error } = await outsider.client.from("project_applications").insert({ project_id: openProject, volunteer_id: outsider.id });
    assert(error, "direct insert by a non-member must fail");
    assert.equal(error.message, "not_a_member");
  });

  let outsiderApplication;
  await check("apply_to_project joins the organization and creates a pending application", async () => {
    const { data, error } = await outsider.client.rpc("apply_to_project", { target: openProject });
    assert.ifError(error);
    assert.equal(data.status, "pending");
    assert.equal(data.checkin_code, null);
    outsiderApplication = data;
    const { data: membership } = await admin.from("organization_members").select("role").eq("organization_id", activeOrg).eq("user_id", outsider.id).single();
    assert.equal(membership.role, "volunteer");
  });

  await check("apply_to_project refuses a second application", async () => {
    const { error } = await outsider.client.rpc("apply_to_project", { target: openProject });
    assert.equal(error?.message, "already_applied");
    assert.equal(error?.code, "QA411");
  });

  await check("apply_to_project refuses a full project", async () => {
    const { data: taken } = await filler.client.rpc("apply_to_project", { target: fullProject });
    await approve(taken.id);
    const { error } = await member.client.rpc("apply_to_project", { target: fullProject });
    assert.equal(error?.message, "project_full");
  });

  await check("apply_to_project refuses a finished project and a hidden organization", async () => {
    const finished = await member.client.rpc("apply_to_project", { target: finishedProject });
    assert.equal(finished.error?.message, "project_not_open");
    const hidden = await member.client.rpc("apply_to_project", { target: hiddenOrgProject });
    assert.equal(hidden.error?.message, "project_not_open");
    const { data } = await admin.from("project_applications").select("id").eq("volunteer_id", member.id).in("project_id", [finishedProject, hiddenOrgProject]);
    assert.equal(data.length, 0);
  });

  await check("apply_to_project refuses anonymous callers and non-volunteers", async () => {
    const { error: anonError } = await anon.rpc("apply_to_project", { target: openProject });
    assert(anonError, "anon must not execute apply_to_project");
    const { error } = await coordinator.rpc("apply_to_project", { target: openProject });
    assert.equal(error?.message, "not_a_volunteer");
  });

  let approvedCode;
  await check("a check-in code appears on approval, stays when attended, and is cleared on rejection", async () => {
    const approved = await approve(outsiderApplication.id);
    assert.match(approved.checkin_code, /^[A-Za-z0-9_-]{24,}$/);
    approvedCode = approved.checkin_code;
    const attended = await approve(outsiderApplication.id, "attended");
    assert.equal(attended.checkin_code, approvedCode);

    const { data: other } = await member.client.from("project_applications").select("id").eq("project_id", openProject).eq("volunteer_id", member.id).single();
    const second = await approve(other.id);
    assert(second.checkin_code && second.checkin_code !== approvedCode, "codes must be unique per application");
    const rejected = await approve(other.id, "rejected");
    assert.equal(rejected.checkin_code, null);
  });

  await check("a volunteer reads their own code; another volunteer and anon cannot", async () => {
    const own = await outsider.client.from("project_applications").select("checkin_code").eq("id", outsiderApplication.id).single();
    assert.equal(own.data?.checkin_code, approvedCode);
    const foreign = await member.client.from("project_applications").select("checkin_code").eq("id", outsiderApplication.id);
    assert.equal(foreign.data?.length ?? 0, 0);
    const byCode = await member.client.from("project_applications").select("id").eq("checkin_code", approvedCode);
    assert.equal(byCode.data?.length ?? 0, 0);
    const anonymous = await anon.from("project_applications").select("id").eq("id", outsiderApplication.id);
    assert.equal(anonymous.data?.length ?? 0, 0);
    const owner = await coordinator.from("project_applications").select("checkin_code").eq("id", outsiderApplication.id).single();
    assert.equal(owner.data?.checkin_code, approvedCode);
  });

  await check("volunteer_feed returns open projects of active organizations with only the caller's own status", async () => {
    const mine = await outsider.client.rpc("volunteer_feed", { scope: "mine", page_size: 100 });
    assert.ifError(mine.error);
    const ids = mine.data.map((row) => row.project_id);
    assert(ids.includes(openProject) && ids.includes(fullProject));
    assert(!ids.includes(finishedProject), "finished projects are not in the feed");
    assert(!ids.includes(hiddenOrgProject), "hidden organizations are not in the feed");
    const openRow = mine.data.find((row) => row.project_id === openProject);
    assert.equal(openRow.application_status, "attended");
    assert.equal(openRow.organization_name, `Access test active ${suffix}`);
    const fullRow = mine.data.find((row) => row.project_id === fullProject);
    assert.equal(fullRow.available_places, 0);
    assert.equal(fullRow.application_status, null, "another volunteer's application must not show");
    assert(!("checkin_code" in openRow), "the feed never returns check-in codes");

    const all = await leaver.client.rpc("volunteer_feed", { scope: "all", page_size: 100 });
    assert.ifError(all.error);
    assert(all.data.some((row) => row.project_id === openProject));
    assert(all.data.every((row) => row.application_status === null));
    const { error: anonError } = await anon.rpc("volunteer_feed", { scope: "all" });
    assert(anonError, "anon must not execute volunteer_feed");
  });

  await check("leaving an organization cancels upcoming pending and approved applications only", async () => {
    const upcomingPending = await createProject("leave-pending");
    const upcomingApproved = await createProject("leave-approved");
    const pastAttended = await createProject("leave-attended");
    const pastCompleted = await createProject("leave-completed");
    const ids = {};
    for (const [key, projectId] of Object.entries({ upcomingPending, upcomingApproved, pastAttended, pastCompleted })) {
      const { data, error } = await leaver.client.rpc("apply_to_project", { target: projectId });
      assert.ifError(error);
      ids[key] = data.id;
    }
    await approve(ids.upcomingApproved);
    await approve(ids.pastAttended);
    await approve(ids.pastAttended, "attended");
    await approve(ids.pastCompleted);
    await approve(ids.pastCompleted, "completed");
    await moveToPast(pastAttended);
    await moveToPast(pastCompleted);

    const { data: cancelled, error } = await leaver.client.rpc("leave_organization", { target: activeOrg });
    assert.ifError(error);
    assert.equal(cancelled, 2);
    const { data: remaining } = await admin.from("project_applications").select("id, status").eq("volunteer_id", leaver.id);
    assert.deepEqual(remaining.map((row) => row.status).sort(), ["attended", "completed"]);
    const { data: membership } = await admin.from("organization_members").select("role").eq("organization_id", activeOrg).eq("user_id", leaver.id);
    assert.equal(membership.length, 0);
    const again = await leaver.client.rpc("leave_organization", { target: activeOrg });
    assert.ifError(again.error);
    assert.equal(again.data, 0);
  });

  // Part 3: staff of an organization ------------------------------------------

  const expectError = (result, code, label) => {
    assert(result.error, `${label}: expected ${code}, got success`);
    if (code) assert.equal(result.error.message, code, `${label}: expected ${code}, got ${result.error.message}`);
  };
  const staffUser = async (label, org, role) => {
    const person = await extraVolunteer(label);
    assert.ifError((await admin.from("profiles").update({ role: "coordinator" }).eq("id", person.id)).error);
    assert.ifError((await admin.from("organization_members").insert({ organization_id: org, user_id: person.id, role })).error);
    return person;
  };
  const statusOf = async (id) => (await admin.from("project_applications").select("status, checkin_code, checked_in_at, checked_in_by").eq("id", id).single()).data;
  const setStatus = (client, ids, status) => client.rpc("set_application_status", { application_ids: ids, new_status: status });
  // Starts an hour ago (check-in open today) unless told otherwise.
  const staffProject = async (client, ownerId, label, { capacity = 5, hours = 2, startsInHours = -1, publish = true } = {}) => {
    const start = Date.now() + startsInHours * 3_600_000;
    const { data, error } = await client.from("projects").insert({
      coordinator_id: ownerId,
      organization_id: activeOrg,
      title: `Access staff ${label} ${suffix}`.slice(0, 160),
      description: "Temporary project for the staff access checks.",
      category: "Другое",
      city: "Алматы",
      address: "Test address",
      start_date: new Date(start).toISOString(),
      end_date: new Date(start + 6 * 3_600_000).toISOString(),
      volunteer_hours: hours,
      benefits: hours > 0 ? ["volunteer_hours"] : ["meals"],
      required_volunteers: capacity,
      status: "draft",
    }).select("id").single();
    assert.ifError(error);
    assert.ifError((await client.from("project_whatsapp_groups").insert({ project_id: data.id, whatsapp_group_url: "https://chat.whatsapp.com/AccessStaffTest" })).error);
    if (publish) assert.ifError((await client.from("projects").update({ status: "published" }).eq("id", data.id)).error);
    return data.id;
  };
  const applyAs = async (person, projectId) => {
    const { data, error } = await person.client.rpc("apply_to_project", { target: projectId });
    assert.ifError(error);
    return data.id;
  };

  const otherOrg = await createOrg("active", "other");
  const colleague = await staffUser("head", activeOrg, "head");
  const foreign = await staffUser("foreign", otherOrg, "coordinator");
  const p3 = [];
  for (const label of ["v1", "v2", "v3", "v4", "v5", "v6"]) {
    const person = await extraVolunteer(`p3-${label}`);
    assert.ifError((await person.client.rpc("join_organization", { target: activeOrg })).error);
    p3.push(person);
  }

  const draftProject = await staffProject(coordinator, coordinatorId, "draft", { publish: false });
  const eventProject = await staffProject(coordinator, coordinatorId, "event", { capacity: 3 });
  const eventApps = [];
  for (const person of p3.slice(0, 5)) eventApps.push(await applyAs(person, eventProject));

  await check("staff create projects only in their own organization, as drafts, and never without one", async () => {
    const base = { coordinator_id: coordinatorId, title: `Access forbidden ${suffix}`, description: "Temporary project for the staff access checks.", category: "Другое", city: "Алматы", address: "x", start_date: new Date().toISOString(), end_date: new Date(Date.now() + 3_600_000).toISOString(), required_volunteers: 1, volunteer_hours: 0, benefits: ["meals"], status: "draft" };
    expectError(await coordinator.from("projects").insert({ ...base, organization_id: null }), null, "no organization");
    expectError(await coordinator.from("projects").insert({ ...base, organization_id: otherOrg }), null, "other organization");
    expectError(await coordinator.from("projects").insert({ ...base, organization_id: activeOrg, status: "published" }), null, "published on insert");
    expectError(await coordinator.from("projects").insert({ ...base, organization_id: activeOrg, coordinator_id: colleague.id }), null, "someone else as coordinator_id");
    expectError(await member.client.from("projects").insert({ ...base, organization_id: activeOrg, coordinator_id: member.id }), null, "volunteer");
  });

  await check("a second staff member of the same organization manages a colleague's project", async () => {
    const { data: draft } = await colleague.client.from("projects").select("id, status").eq("id", draftProject).single();
    assert.equal(draft?.status, "draft");
    const { data: updated, error } = await colleague.client.from("projects").update({ title: `Access staff renamed ${suffix}` }).eq("id", draftProject).select("id");
    assert.ifError(error);
    assert.equal(updated.length, 1);
    const { data: applications } = await colleague.client.from("project_applications").select("id").eq("project_id", eventProject);
    assert.equal(applications.length, eventApps.length);
    assert.ifError((await setStatus(colleague.client, [eventApps[0]], "approved")).error);
    assert.equal((await statusOf(eventApps[0])).status, "approved");
  });

  await check("staff read every membership row of their organization; nobody else gains read access", async () => {
    const { data: own } = await colleague.client.from("organization_members").select("user_id").eq("organization_id", activeOrg);
    assert(own.length >= 8, `expected all members, got ${own.length}`);
    const { data: foreignView } = await foreign.client.from("organization_members").select("user_id").eq("organization_id", activeOrg);
    assert.equal(foreignView.length, 0);
    const { data: volunteerView } = await p3[0].client.from("organization_members").select("user_id").eq("organization_id", activeOrg);
    assert.deepEqual(volunteerView.map((row) => row.user_id), [p3[0].id]);
  });

  await check("staff of another organization read nothing of it and every function refuses them", async () => {
    const code = (await statusOf(eventApps[0])).checkin_code;
    assert((await foreign.client.from("projects").select("id").eq("id", draftProject)).data.length === 0, "draft");
    assert((await foreign.client.from("project_applications").select("id, checkin_code").eq("project_id", eventProject)).data.length === 0, "applications and codes");
    assert((await foreign.client.from("project_applications").select("id").eq("checkin_code", code)).data.length === 0, "code lookup");
    assert((await foreign.client.from("volunteer_hours").select("id").eq("project_id", eventProject)).data.length === 0, "hours");
    assert((await foreign.client.from("project_whatsapp_groups").select("project_id").eq("project_id", eventProject)).data.length === 0, "whatsapp");
    expectError(await setStatus(foreign.client, [eventApps[1]], "approved"), "application_not_found", "set_application_status");
    expectError(await foreign.client.rpc("check_in", { code }), "checkin_not_found", "check_in");
    expectError(await foreign.client.rpc("checkin_preview", { code }), "checkin_not_found", "checkin_preview");
    expectError(await foreign.client.rpc("set_hours", { application_ids: [eventApps[0]], decision: "confirm" }), "application_not_found", "set_hours");
    expectError(await foreign.client.rpc("organization_volunteers", { target_org: activeOrg }), "not_staff", "organization_volunteers");
    assert.equal((await foreign.client.from("projects").update({ title: "Hijacked" }).eq("id", eventProject).select("id")).data.length, 0, "update");
    assert.equal((await foreign.client.from("projects").delete().eq("id", draftProject).select("id")).data.length, 0, "delete");
    assert.equal((await statusOf(eventApps[1])).status, "pending");
  });

  await check("a volunteer cannot call any staff function", async () => {
    const code = (await statusOf(eventApps[0])).checkin_code;
    const person = p3[1];
    expectError(await setStatus(person.client, [eventApps[2]], "approved"), "application_not_found", "set_application_status");
    expectError(await person.client.rpc("check_in", { code }), "checkin_not_found", "check_in");
    expectError(await person.client.rpc("checkin_preview", { code }), "checkin_not_found", "checkin_preview");
    expectError(await person.client.rpc("set_hours", { application_ids: [eventApps[0]], decision: "confirm" }), "application_not_found", "set_hours");
    expectError(await person.client.rpc("organization_volunteers", { target_org: activeOrg }), "not_staff", "organization_volunteers");
    for (const fn of ["set_application_status", "check_in", "checkin_preview", "set_hours", "organization_volunteers"]) {
      const { error } = await anon.rpc(fn, {});
      assert(error, `anon must not execute ${fn}`);
    }
  });

  await check("direct updates of project_applications are refused for every client role", async () => {
    for (const [label, client] of [["anon", anon], ["volunteer", p3[2].client], ["staff", coordinator], ["head", colleague.client]]) {
      const result = await client.from("project_applications").update({ status: "approved" }).eq("id", eventApps[2]).select("id");
      assert(result.error || (result.data?.length ?? 0) === 0, `${label} updated an application directly`);
      const checkin = await client.from("project_applications").update({ checked_in_at: new Date().toISOString() }).eq("id", eventApps[2]).select("id");
      assert(checkin.error || (checkin.data?.length ?? 0) === 0, `${label} wrote checked_in_at`);
    }
    assert.equal((await statusOf(eventApps[2])).status, "pending");
  });

  await check("direct writes to volunteer_hours are refused for every client role", async () => {
    for (const [label, client] of [["anon", anon], ["volunteer", p3[0].client], ["staff", coordinator], ["head", colleague.client]]) {
      const insert = await client.from("volunteer_hours").insert({ volunteer_id: p3[0].id, project_id: eventProject, hours: 2, status: "confirmed", confirmed_by: coordinatorId });
      assert(insert.error, `${label} inserted hours`);
      const update = await client.from("volunteer_hours").update({ status: "confirmed" }).eq("project_id", eventProject).select("id");
      assert(update.error || (update.data?.length ?? 0) === 0, `${label} updated hours`);
      const remove = await client.from("volunteer_hours").delete().eq("project_id", eventProject).select("id");
      assert(remove.error || (remove.data?.length ?? 0) === 0, `${label} deleted hours`);
    }
  });

  await check("approving beyond capacity changes nothing (project_full)", async () => {
    // 3 places, 1 approved: approving 3 more must fail as a whole.
    expectError(await setStatus(coordinator, eventApps.slice(1, 4), "approved"), "project_full", "over capacity");
    for (const id of eventApps.slice(1, 4)) assert.equal((await statusOf(id)).status, "pending");
    assert.ifError((await setStatus(coordinator, eventApps.slice(1, 3), "approved")).error);
    expectError(await setStatus(coordinator, [eventApps[3]], "approved"), "project_full", "full");
  });

  await check("every allowed status move works and the check-in fields follow attended", async () => {
    // eventApps: 0,1,2 approved; 3,4 pending.
    assert.ifError((await setStatus(coordinator, [eventApps[3]], "rejected")).error); // pending -> rejected
    assert.ifError((await setStatus(coordinator, [eventApps[2]], "rejected")).error); // approved -> rejected
    assert.equal((await statusOf(eventApps[2])).checkin_code, null);
    assert.ifError((await setStatus(coordinator, [eventApps[3]], "approved")).error); // rejected -> approved
    assert.ifError((await setStatus(coordinator, [eventApps[1]], "attended")).error); // approved -> attended (manual mark)
    const marked = await statusOf(eventApps[1]);
    assert.equal(marked.status, "attended");
    assert(marked.checked_in_at, "checked_in_at set by the manual mark");
    assert.equal(marked.checked_in_by, coordinatorId);
    assert.ifError((await setStatus(coordinator, [eventApps[1]], "approved")).error); // attended -> approved (undo)
    const undone = await statusOf(eventApps[1]);
    assert.equal(undone.checked_in_at, null);
    assert.equal(undone.checked_in_by, null);
    assert(undone.checkin_code, "the code stays after the undo");
  });

  await check("three forbidden moves fail: pending -> attended, rejected -> attended, approved -> completed", async () => {
    expectError(await setStatus(coordinator, [eventApps[4]], "attended"), "invalid_transition", "pending -> attended");
    expectError(await setStatus(coordinator, [eventApps[2]], "attended"), "invalid_transition", "rejected -> attended");
    expectError(await setStatus(coordinator, [eventApps[0]], "completed"), "invalid_transition", "approved -> completed");
    expectError(await setStatus(coordinator, [eventApps[0]], "pending"), "invalid_transition", "approved -> pending");
    assert.deepEqual([(await statusOf(eventApps[4])).status, (await statusOf(eventApps[2])).status, (await statusOf(eventApps[0])).status], ["pending", "rejected", "approved"]);
  });

  await check("a call that mixes two projects fails and changes nothing", async () => {
    const other = await staffProject(coordinator, coordinatorId, "mixed");
    const otherApp = await applyAs(p3[5], other);
    expectError(await setStatus(coordinator, [eventApps[4], otherApp], "rejected"), "mixed_projects", "mixed");
    assert.equal((await statusOf(eventApps[4])).status, "pending");
    assert.equal((await statusOf(otherApp)).status, "pending");
    expectError(await coordinator.rpc("set_hours", { application_ids: [eventApps[0], otherApp], decision: "reject" }), "mixed_projects", "mixed hours");
  });

  await check("staff cannot approve or check in their own application", async () => {
    const insider = p3[5];
    const project = await staffProject(coordinator, coordinatorId, "own");
    const own = await applyAs(insider, project);
    // The volunteer later becomes staff of the same organization.
    assert.ifError((await admin.from("organization_members").update({ role: "coordinator" }).eq("organization_id", activeOrg).eq("user_id", insider.id)).error);
    expectError(await setStatus(insider.client, [own], "approved"), "own_application", "approve own");
    assert.ifError((await setStatus(coordinator, [own], "approved")).error);
    const code = (await statusOf(own)).checkin_code;
    expectError(await insider.client.rpc("check_in", { code }), "own_application", "check in own");
    expectError(await setStatus(insider.client, [own], "attended"), "own_application", "mark own");
    assert.equal((await statusOf(own)).status, "approved");
    assert.ifError((await admin.from("organization_members").update({ role: "volunteer" }).eq("organization_id", activeOrg).eq("user_id", insider.id)).error);
  });

  await check("check_in works once, answers already for the second scan, and checkin_preview changes nothing", async () => {
    const code = (await statusOf(eventApps[0])).checkin_code;
    const preview = await colleague.client.rpc("checkin_preview", { code });
    assert.ifError(preview.error);
    assert.equal(preview.data.outcome, "ready");
    assert.equal(preview.data.volunteer_name, "Access p3-v1");
    assert(!("checkin_code" in preview.data) && !("phone" in preview.data) && !("email" in preview.data));
    assert.equal((await statusOf(eventApps[0])).status, "approved");
    const first = await colleague.client.rpc("check_in", { code });
    assert.ifError(first.error);
    assert.equal(first.data.outcome, "checked_in");
    assert.equal(first.data.project_id, eventProject);
    const second = await coordinator.rpc("check_in", { code });
    assert.ifError(second.error);
    assert.equal(second.data.outcome, "already_checked_in");
    assert.equal(new Date(second.data.checked_in_at).getTime(), new Date(first.data.checked_in_at).getTime());
    const row = await statusOf(eventApps[0]);
    assert.equal(row.status, "attended");
    assert.equal(row.checked_in_by, colleague.id);
  });

  await check("an unknown code and a code of another organization give the same answer", async () => {
    const code = (await statusOf(eventApps[1])).checkin_code;
    const unknown = await coordinator.rpc("check_in", { code: "unknown-code-000000000000000" });
    const foreignCode = await foreign.client.rpc("check_in", { code });
    assert.equal(unknown.error?.message, "checkin_not_found");
    assert.equal(foreignCode.error?.message, "checkin_not_found");
    assert.equal(unknown.error?.code, foreignCode.error?.code);
    assert.equal((await statusOf(eventApps[1])).status, "approved");
  });

  await check("check_in refuses a future event (too early) and a completed or cancelled project (closed)", async () => {
    const future = await staffProject(coordinator, coordinatorId, "future", { startsInHours: 72 });
    const futureApp = await applyAs(p3[1], future);
    assert.ifError((await setStatus(coordinator, [futureApp], "approved")).error);
    const futureCode = (await statusOf(futureApp)).checkin_code;
    expectError(await coordinator.rpc("check_in", { code: futureCode }), "checkin_too_early", "future");
    expectError(await setStatus(coordinator, [futureApp], "attended"), "checkin_too_early", "future manual mark");
    assert.equal((await coordinator.rpc("checkin_preview", { code: futureCode })).data.outcome, "too_early");

    const done = await staffProject(coordinator, coordinatorId, "done");
    const doneApp = await applyAs(p3[1], done);
    assert.ifError((await setStatus(coordinator, [doneApp], "approved")).error);
    assert.ifError((await coordinator.from("projects").update({ status: "completed" }).eq("id", done)).error);
    const doneCode = (await statusOf(doneApp)).checkin_code;
    expectError(await coordinator.rpc("check_in", { code: doneCode }), "checkin_closed", "completed");
    assert.equal((await statusOf(doneApp)).status, "approved", "completing a project no longer touches applications");
    assert.ifError((await coordinator.from("projects").update({ status: "cancelled" }).eq("id", future)).error);
    expectError(await coordinator.rpc("check_in", { code: futureCode }), "checkin_closed", "cancelled");
  });

  await check("attended creates pending hours; the undo removes them and is refused after confirmation", async () => {
    // eventApps[0] was checked in above.
    const { data: pending } = await admin.from("volunteer_hours").select("status, hours").eq("project_id", eventProject).eq("volunteer_id", p3[0].id).single();
    assert.deepEqual({ status: pending.status, hours: Number(pending.hours) }, { status: "pending", hours: 2 });
    assert.ifError((await setStatus(coordinator, [eventApps[0]], "approved")).error);
    const { data: gone } = await admin.from("volunteer_hours").select("id").eq("project_id", eventProject).eq("volunteer_id", p3[0].id);
    assert.equal(gone.length, 0);
    assert.ifError((await setStatus(coordinator, [eventApps[0]], "attended")).error);
    assert.ifError((await coordinator.rpc("set_hours", { application_ids: [eventApps[0]], decision: "confirm" })).error);
    expectError(await setStatus(coordinator, [eventApps[0]], "approved"), null, "undo after confirmation");
    // Even a completed row that is put back to attended by the service role cannot be undone.
    assert.ifError((await admin.from("project_applications").update({ status: "attended" }).eq("id", eventApps[0])).error);
    expectError(await setStatus(coordinator, [eventApps[0]], "approved"), "hours_already_confirmed", "undo with confirmed hours");
    assert.ifError((await admin.from("project_applications").update({ status: "completed" }).eq("id", eventApps[0])).error);
  });

  await check("hours cannot be confirmed for pending or approved applications, above the limit, or twice", async () => {
    expectError(await coordinator.rpc("set_hours", { application_ids: [eventApps[4]], decision: "confirm" }), "hours_not_allowed", "pending");
    expectError(await coordinator.rpc("set_hours", { application_ids: [eventApps[3]], decision: "confirm" }), "hours_not_allowed", "approved");
    assert.ifError((await setStatus(coordinator, [eventApps[1]], "attended")).error);
    expectError(await coordinator.rpc("set_hours", { application_ids: [eventApps[1]], decision: "confirm", hours_values: [4.5] }), "hours_out_of_range", "above twice");
    expectError(await coordinator.rpc("set_hours", { application_ids: [eventApps[1]], decision: "confirm", hours_values: [0] }), "hours_out_of_range", "zero");
    expectError(await coordinator.rpc("set_hours", { application_ids: [eventApps[0]], decision: "confirm" }), "hours_already_confirmed", "twice");
    expectError(await coordinator.rpc("set_hours", { application_ids: [eventApps[0]], decision: "reject" }), "hours_already_confirmed", "reject confirmed");
    // Reject keeps the application attended.
    assert.ifError((await coordinator.rpc("set_hours", { application_ids: [eventApps[1]], decision: "reject" })).error);
    assert.equal((await statusOf(eventApps[1])).status, "attended");
    const { data: rejected } = await admin.from("volunteer_hours").select("status, confirmed_by").eq("project_id", eventProject).eq("volunteer_id", p3[1].id).single();
    assert.deepEqual(rejected, { status: "rejected", confirmed_by: coordinatorId });
    // A project that offers no hours.
    const noHours = await staffProject(coordinator, coordinatorId, "no-hours", { hours: 0 });
    const noHoursApp = await applyAs(p3[2], noHours);
    assert.ifError((await setStatus(coordinator, [noHoursApp], "approved")).error);
    assert.ifError((await setStatus(coordinator, [noHoursApp], "attended")).error);
    assert.equal((await admin.from("volunteer_hours").select("id").eq("project_id", noHours)).data.length, 0, "no pending hours without an offer");
    expectError(await coordinator.rpc("set_hours", { application_ids: [noHoursApp], decision: "confirm" }), "hours_not_offered", "no offer");
  });

  await check("confirming hours completes the application and issues the certificate", async () => {
    assert.ifError((await coordinator.rpc("set_hours", { application_ids: [eventApps[1]], decision: "confirm", hours_values: [3.5] })).error);
    assert.equal((await statusOf(eventApps[1])).status, "completed");
    const { data: hours } = await p3[1].client.from("volunteer_hours").select("status, hours, confirmed_by").eq("project_id", eventProject).single();
    assert.deepEqual({ ...hours, hours: Number(hours.hours) }, { status: "confirmed", hours: 3.5, confirmed_by: coordinatorId });
    const { data: certificates } = await p3[1].client.from("certificates").select("id").eq("project_id", eventProject);
    assert.equal(certificates.length, 1);
  });

  await check("a project with applications cannot be deleted; one without can", async () => {
    const { data } = await coordinator.from("projects").delete().eq("id", eventProject).select("id");
    assert.equal(data.length, 0);
    assert((await admin.from("projects").select("id").eq("id", eventProject).single()).data);
    const empty = await staffProject(coordinator, coordinatorId, "empty", { publish: false });
    const { data: removed } = await colleague.client.from("projects").delete().eq("id", empty).select("id");
    assert.equal(removed.length, 1);
  });

  await check("organization_id and coordinator_id cannot change after insert (not even with the service role)", async () => {
    expectError(await coordinator.from("projects").update({ organization_id: otherOrg }).eq("id", draftProject), "project_owner_locked", "organization_id");
    expectError(await colleague.client.from("projects").update({ coordinator_id: colleague.id }).eq("id", draftProject), "project_owner_locked", "coordinator_id");
    expectError(await admin.from("projects").update({ organization_id: otherOrg }).eq("id", draftProject), "project_owner_locked", "service role");
    const { data } = await admin.from("projects").select("organization_id, coordinator_id").eq("id", draftProject).single();
    assert.deepEqual(data, { organization_id: activeOrg, coordinator_id: coordinatorId });
  });

  await check("a second staff membership for one person is refused", async () => {
    const { error } = await admin.from("organization_members").insert({ organization_id: otherOrg, user_id: coordinatorId, role: "head" });
    assert(error, "second staff membership must fail");
    assert.equal(error.code, "23505");
    assert.ifError((await admin.from("organization_members").insert({ organization_id: otherOrg, user_id: coordinatorId, role: "volunteer" })).error);
    assert.ifError((await admin.from("organization_members").delete().eq("organization_id", otherOrg).eq("user_id", coordinatorId)).error);
  });

  await check("staff of a hidden organization are not staff", async () => {
    const hiddenStaff = await staffUser("hidden-staff", hiddenOrg, "coordinator");
    const { data } = await hiddenStaff.client.rpc("is_org_staff", { target_org: hiddenOrg });
    assert.equal(data, false);
    expectError(await hiddenStaff.client.rpc("organization_volunteers", { target_org: hiddenOrg }), "not_staff", "hidden");
  });

  await check("organization_volunteers lists volunteer members with totals inside the organization only, without contact data", async () => {
    const { data, error } = await colleague.client.rpc("organization_volunteers", { target_org: activeOrg, page_size: 200 });
    assert.ifError(error);
    const ids = data.map((row) => row.id);
    assert(ids.includes(p3[0].id) && ids.includes(member.id));
    assert(!ids.includes(coordinatorId) && !ids.includes(colleague.id), "staff are not listed as volunteers");
    assert(!ids.includes(foreign.id));
    const first = data.find((row) => row.id === p3[0].id);
    assert.equal(Number(first.events_attended), 1);
    assert.equal(Number(first.confirmed_hours), 2);
    for (const key of ["phone", "email"]) assert(!(key in first), `${key} must not be returned`);
    assert.equal(Number(data[0].total_count), data.length);
    const { data: found } = await colleague.client.rpc("organization_volunteers", { target_org: activeOrg, search: "p3-v2" });
    assert.deepEqual(found.map((row) => row.id), [p3[1].id]);
    const { data: wildcard } = await colleague.client.rpc("organization_volunteers", { target_org: activeOrg, search: "%" });
    assert.equal(wildcard.length, 0, "search treats % literally");
  });

  await check("30-person event: 32 apply, 32 refused, 30 approved, 30 checked in, 30 confirmed in one call, 30 certificates", async () => {
    const crowd = [];
    for (let index = 0; index < 32; index += 1) crowd.push(await extraVolunteer(`crowd-${index}`));
    const event = await staffProject(coordinator, coordinatorId, "thirty", { capacity: 30, hours: 4 });
    const applications = [];
    for (const person of crowd) applications.push(await applyAs(person, event));
    expectError(await setStatus(coordinator, applications, "approved"), "project_full", "32 of 30");
    const { data: stillPending } = await admin.from("project_applications").select("id").eq("project_id", event).eq("status", "pending");
    assert.equal(stillPending.length, 32);

    let started = performance.now();
    const approved = await setStatus(coordinator, applications.slice(0, 30), "approved");
    const approvalMs = performance.now() - started;
    assert.ifError(approved.error);
    assert.equal(approved.data, 30);

    const { data: codes } = await coordinator.from("project_applications").select("id, checkin_code").eq("project_id", event).eq("status", "approved");
    assert.equal(codes.length, 30);
    started = performance.now();
    for (const row of codes) {
      const { data, error } = await colleague.client.rpc("check_in", { code: row.checkin_code });
      assert.ifError(error);
      assert.equal(data.outcome, "checked_in");
    }
    const checkinMs = performance.now() - started;

    started = performance.now();
    const confirmed = await coordinator.rpc("set_hours", { application_ids: codes.map((row) => row.id), decision: "confirm" });
    const confirmMs = performance.now() - started;
    assert.ifError(confirmed.error);

    const { data: certificates } = await admin.from("certificates").select("id").eq("project_id", event);
    assert.equal(certificates.length, 30);
    const { data: completed } = await admin.from("project_applications").select("id").eq("project_id", event).eq("status", "completed");
    assert.equal(completed.length, 30);
    console.log(`  30-person event timings: approve 30 in one call ${approvalMs.toFixed(0)} ms; 30 check-ins ${checkinMs.toFixed(0)} ms (${(checkinMs / 30).toFixed(0)} ms each); confirm 30 in one call ${confirmMs.toFixed(0)} ms`);
  });

  // Part 4: closed gaps from the Part 3 review ----------------------------------

  const endProject = async (projectId, { status } = {}) => {
    const start = new Date(Date.now() - 30 * 3_600_000).toISOString();
    const end = new Date(Date.now() - 24 * 3_600_000).toISOString();
    assert.ifError((await admin.from("projects").update({ start_date: start, end_date: end, ...(status ? { status } : {}) }).eq("id", projectId)).error);
  };

  await check("staff cannot delete any application of their organization directly", async () => {
    const project = await staffProject(coordinator, coordinatorId, "nodelete");
    const appId = await applyAs(p3[2], project);
    for (const client of [coordinator, colleague.client]) {
      const { data } = await client.from("project_applications").delete().eq("id", appId).select("id");
      assert.equal(data?.length ?? 0, 0);
    }
    assert.equal((await statusOf(appId)).status, "pending");
  });

  await check("a volunteer cancels own pending or approved applications before the end, never after it", async () => {
    const project = await staffProject(coordinator, coordinatorId, "cancel", { startsInHours: 24 });
    const pendingApp = await applyAs(p3[3], project);
    const approvedApp = await applyAs(p3[4], project);
    assert.ifError((await setStatus(coordinator, [approvedApp], "approved")).error);
    const other = await p3[4].client.from("project_applications").delete().eq("id", pendingApp).select("id");
    assert.equal(other.data?.length ?? 0, 0, "another volunteer's application");
    const own = await p3[3].client.from("project_applications").delete().eq("id", pendingApp).select("id");
    assert.equal(own.data?.length, 1);
    await endProject(project);
    const late = await p3[4].client.from("project_applications").delete().eq("id", approvedApp).select("id");
    assert.equal(late.data?.length ?? 0, 0, "an approved application after the end stays as a no-show");
    assert.equal((await statusOf(approvedApp)).status, "approved");
  });

  await check("approve and reject only while the project is published and has not ended (project_not_open)", async () => {
    const project = await staffProject(coordinator, coordinatorId, "decide", { startsInHours: 24, capacity: 10 });
    const a = await applyAs(p3[0], project);
    const b = await applyAs(p3[1], project);
    await endProject(project);
    expectError(await setStatus(coordinator, [a], "approved"), "project_not_open", "ended approve");
    expectError(await setStatus(coordinator, [b], "rejected"), "project_not_open", "ended reject");
    const draft = await staffProject(coordinator, coordinatorId, "decide-cancelled", { startsInHours: 24 });
    const c = await applyAs(p3[2], draft);
    assert.ifError((await coordinator.from("projects").update({ status: "cancelled" }).eq("id", draft)).error);
    expectError(await setStatus(coordinator, [c], "approved"), "project_not_open", "cancelled approve");
    assert.equal((await statusOf(a)).status, "pending");
  });

  await check("the manual mark and its undo work on a completed project from the start day, never before it", async () => {
    const project = await staffProject(coordinator, coordinatorId, "late-mark", { startsInHours: -2 });
    const appId = await applyAs(p3[5], project);
    assert.ifError((await setStatus(coordinator, [appId], "approved")).error);
    await endProject(project, { status: "completed" });
    assert.ifError((await setStatus(coordinator, [appId], "attended")).error);
    assert.equal((await statusOf(appId)).status, "attended");
    assert.ifError((await setStatus(coordinator, [appId], "approved")).error);
    assert.equal((await statusOf(appId)).status, "approved");
    const future = await staffProject(coordinator, coordinatorId, "early-mark", { startsInHours: 72 });
    const early = await applyAs(p3[5], future);
    assert.ifError((await setStatus(coordinator, [early], "approved")).error);
    expectError(await setStatus(coordinator, [early], "attended"), "checkin_too_early", "before the start day");
  });

  await check("project covers: staff upload; a coordinator profile without a membership cannot", async () => {
    const png = new Blob([Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10])], { type: "image/png" });
    const ok = await coordinator.storage.from("project-covers").upload(`${coordinatorId}/cover-${suffix}.png`, png, { contentType: "image/png" });
    assert.ifError(ok.error);
    const loner = await extraVolunteer("cover-loner");
    assert.ifError((await admin.from("profiles").update({ role: "coordinator" }).eq("id", loner.id)).error);
    const refused = await loner.client.storage.from("project-covers").upload(`${loner.id}/cover-${suffix}.png`, png, { contentType: "image/png" });
    assert(refused.error, "a coordinator profile without staff membership must not upload covers");
    await admin.storage.from("project-covers").remove([`${coordinatorId}/cover-${suffix}.png`]);
  });

  await check("is_coordinator() no longer exists", async () => {
    const { error } = await coordinator.rpc("is_coordinator", {});
    assert(error, "is_coordinator must be gone");
  });

  // Part 4: names and the public profile -----------------------------------------

  const stranger = await extraVolunteer("stranger");
  assert.ifError((await admin.from("profiles").update({ bio: "Stranger bio" }).eq("id", stranger.id)).error);

  await check("a hidden profile: no name, avatar or bio for anon through any table, view or function", async () => {
    const { data: profiles } = await anon.from("profiles").select("full_name").eq("id", stranger.id);
    assert.equal(profiles?.length ?? 0, 0);
    const { data: view } = await anon.from("public_volunteer_profiles").select("full_name, bio").eq("id", stranger.id);
    assert.equal(view?.length ?? 0, 0);
    const { data: all } = await anon.from("public_volunteer_profiles").select("id");
    const { data: publicIds } = await admin.from("profiles").select("id").eq("public_profile", true).eq("role", "volunteer");
    assert.deepEqual(new Set((all ?? []).map((row) => row.id)), new Set((publicIds ?? []).map((row) => row.id)), "only public profiles are listed");
    const old = await anon.from("public_profiles").select("full_name").limit(1);
    assert(old.error, "public_profiles must be gone");
    const people = await anon.rpc("organization_people", { target_org: activeOrg, person_ids: [stranger.id] });
    assert(people.error, "anon must not call organization_people");
    const awards = await anon.from("volunteer_achievements").select("id").eq("volunteer_id", p3[0].id);
    assert.equal(awards.data?.length ?? 0, 0, "achievements of a hidden profile");
    const files = await anon.storage.from("avatars").list("", { limit: 100 });
    assert.equal(files.data?.length ?? 0, 0, "the avatars bucket cannot be listed");
  });

  await check("a volunteer cannot read another volunteer's name", async () => {
    const { data } = await member.client.from("profiles").select("full_name").eq("id", stranger.id);
    assert.equal(data?.length ?? 0, 0);
    const { data: view } = await member.client.from("public_volunteer_profiles").select("full_name").eq("id", stranger.id);
    assert.equal(view?.length ?? 0, 0);
    expectError(await member.client.rpc("organization_people", { target_org: activeOrg, person_ids: [stranger.id] }), "not_staff", "volunteer");
  });

  await check("staff read names of members and applicants only, never of unrelated people", async () => {
    const outsiderProject = await staffProject(coordinator, coordinatorId, "names");
    const outsiderApp = await outsider.client.rpc("apply_to_project", { target: outsiderProject });
    assert.ifError(outsiderApp.error);
    const { data, error } = await coordinator.rpc("organization_people", { target_org: activeOrg, person_ids: [member.id, outsider.id, stranger.id, foreign.id] });
    assert.ifError(error);
    const ids = data.map((row) => row.id).sort();
    assert.deepEqual(ids, [member.id, outsider.id].sort());
    for (const key of ["phone", "email", "bio"]) assert(!(key in data[0]), `${key} must not be returned`);
    const { data: foreignView } = await foreign.client.rpc("organization_people", { target_org: otherOrg, person_ids: [member.id] });
    assert.equal(foreignView.length, 0, "staff of another organization");
    expectError(await foreign.client.rpc("organization_people", { target_org: activeOrg, person_ids: [member.id] }), "not_staff", "foreign staff");
  });

  await check("public_profile: only the owner turns it on, then everyone reads exactly that profile", async () => {
    const { data: forged } = await member.client.from("profiles").update({ public_profile: true }).eq("id", stranger.id).select("id");
    assert.equal(forged?.length ?? 0, 0);
    assert.ifError((await stranger.client.from("profiles").update({ public_profile: true }).eq("id", stranger.id)).error);
    const { data } = await anon.from("public_volunteer_profiles").select("id, full_name, bio").eq("id", stranger.id).single();
    assert.equal(data.full_name, "Access stranger");
    assert.equal(data.bio, "Stranger bio");
    const { data: byVolunteer } = await member.client.from("public_volunteer_profiles").select("id").eq("id", stranger.id);
    assert.equal(byVolunteer.length, 1);
    assert.ifError((await stranger.client.from("profiles").update({ public_profile: false }).eq("id", stranger.id)).error);
    const { data: hidden } = await anon.from("public_volunteer_profiles").select("id").eq("id", stranger.id);
    assert.equal(hidden.length, 0);
    const { data: own } = await stranger.client.from("public_volunteer_profiles").select("id, public_profile").eq("id", stranger.id).single();
    assert.equal(own.public_profile, false, "the owner still sees their own hidden page");
  });

  // Part 4: phone for staff ---------------------------------------------------------

  await check("staff get a phone only for approved, attended or completed applicants of their organization", async () => {
    const people = [];
    for (const label of ["ph-pending", "ph-approved", "ph-rejected", "ph-cancelled", "ph-member"]) {
      const person = await extraVolunteer(label);
      assert.ifError((await admin.from("profiles").update({ phone: `+7700555${String(people.length).padStart(4, "0")}` }).eq("id", person.id)).error);
      assert.ifError((await person.client.rpc("join_organization", { target: activeOrg })).error);
      people.push(person);
    }
    const [pending, approved, rejected, cancelled, plainMember] = people;
    const project = await staffProject(coordinator, coordinatorId, "phones", { startsInHours: 24, capacity: 5 });
    await applyAs(pending, project);
    const approvedApp = await applyAs(approved, project);
    const rejectedApp = await applyAs(rejected, project);
    const cancelledApp = await applyAs(cancelled, project);
    assert.ifError((await setStatus(coordinator, [approvedApp, cancelledApp], "approved")).error);
    assert.ifError((await setStatus(coordinator, [rejectedApp], "rejected")).error);
    assert.equal((await cancelled.client.from("project_applications").delete().eq("id", cancelledApp).select("id")).data.length, 1);

    const ids = people.map((person) => person.id);
    const { data, error } = await coordinator.rpc("organization_phones", { target_org: activeOrg, person_ids: ids });
    assert.ifError(error);
    assert.deepEqual(data.map((row) => row.id), [approved.id], "pending, rejected, cancelled and plain members expose no phone");
    assert.deepEqual(Object.keys(data[0]).sort(), ["id", "phone"], "no e-mail or anything else");
    expectError(await foreign.client.rpc("organization_phones", { target_org: activeOrg, person_ids: ids }), "not_staff", "staff of another organization");
    const { data: foreignOwn } = await foreign.client.rpc("organization_phones", { target_org: otherOrg, person_ids: ids });
    assert.equal(foreignOwn.length, 0);
    expectError(await plainMember.client.rpc("organization_phones", { target_org: activeOrg, person_ids: ids }), "not_staff", "a volunteer");
    expectError(await anon.rpc("organization_phones", { target_org: activeOrg, person_ids: ids }), null, "anon");
    const { data: row } = await coordinator.from("profiles").select("phone").eq("id", approved.id);
    assert.equal(row.length, 0, "profiles stays readable by its owner only");
  });

  await check("no staff function returns an e-mail", async () => {
    const { data: people } = await coordinator.rpc("organization_people", { target_org: activeOrg, person_ids: [member.id] });
    const { data: volunteers } = await coordinator.rpc("organization_volunteers", { target_org: activeOrg, page_size: 5 });
    for (const row of [...people, ...volunteers]) {
      assert(!Object.keys(row).some((key) => key.includes("mail")), "no e-mail column");
      assert(!Object.values(row).some((value) => typeof value === "string" && value.includes("@example.test")), "no e-mail value");
    }
  });

  // Part 4: consent ----------------------------------------------------------------

  await check("sign-up stores the consent time and version from the metadata; without it, no consent", async () => {
    const withConsent = await anon.auth.signUp({ email: `access-consent-${suffix}@example.test`, password, options: { data: { full_name: "Access Consent", consent_version: "2026-12-07" } } });
    assert.ifError(withConsent.error);
    createdUsers.push(withConsent.data.user.id);
    const { data: stored } = await admin.from("profiles").select("consent_at, consent_version").eq("id", withConsent.data.user.id).single();
    assert.equal(stored.consent_version, "2026-12-07");
    assert(stored.consent_at, "consent time is stored");
    const without = await anon.auth.signUp({ email: `access-noconsent-${suffix}@example.test`, password, options: { data: { full_name: "Access No Consent" } } });
    assert.ifError(without.error);
    createdUsers.push(without.data.user.id);
    const { data: none } = await admin.from("profiles").select("consent_at, consent_version").eq("id", without.data.user.id).single();
    assert.deepEqual(none, { consent_at: null, consent_version: null });
  });

  await check("consent is written only through accept_consent, which refuses an empty version", async () => {
    const { error: direct } = await member.client.from("profiles").update({ consent_version: "forged", consent_at: new Date().toISOString() }).eq("id", member.id);
    assert(direct, "direct consent writes must fail");
    expectError(await member.client.rpc("accept_consent", { version: "  " }), "invalid_input", "empty version");
    expectError(await anon.rpc("accept_consent", { version: "2026-12-07" }), null, "anon");
    assert.ifError((await member.client.rpc("accept_consent", { version: "2026-12-07" })).error);
    const { data } = await member.client.from("profiles").select("consent_version, consent_at").eq("id", member.id).single();
    assert.equal(data.consent_version, "2026-12-07");
    assert(data.consent_at);
  });

  // Part 4: deleting an account ---------------------------------------------------

  const platformAdmin = await extraVolunteer("platform-admin");
  assert.ifError((await admin.from("profiles").update({ role: "admin" }).eq("id", platformAdmin.id)).error);

  await check("delete_my_account: staff and admins are refused (staff_cannot_delete_account)", async () => {
    expectError(await coordinator.rpc("delete_my_account"), "staff_cannot_delete_account", "coordinator");
    expectError(await colleague.client.rpc("delete_my_account"), "staff_cannot_delete_account", "head");
    expectError(await platformAdmin.client.rpc("delete_my_account"), "staff_cannot_delete_account", "admin");
    const { data } = await admin.from("profiles").select("id").in("id", [coordinatorId, colleague.id, platformAdmin.id]);
    assert.equal(data.length, 3);
    expectError(await anon.rpc("delete_my_account"), null, "anon");
  });

  await check("a volunteer deletes their account: no row and no file is left, and their place is free again", async () => {
    const leaving = await extraVolunteer("delete-me");
    assert.ifError((await leaving.client.rpc("join_organization", { target: activeOrg })).error);
    const png = new Blob([Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10])], { type: "image/png" });
    const path = `${leaving.id}/avatar-${suffix}.png`;
    assert.ifError((await leaving.client.storage.from("avatars").upload(path, png, { contentType: "image/png" })).error);
    const project = await staffProject(coordinator, coordinatorId, "delete-place", { capacity: 2, startsInHours: -1 });
    const appId = await applyAs(leaving, project);
    assert.ifError((await setStatus(coordinator, [appId], "approved")).error);
    assert.ifError((await setStatus(coordinator, [appId], "attended")).error);
    assert.ifError((await coordinator.rpc("set_hours", { application_ids: [appId], decision: "confirm" })).error);
    const before = (await anon.from("project_public_stats").select("available_places").eq("project_id", project).single()).data.available_places;

    // What the web app does: remove the files with the user's own session, then delete.
    const { data: files } = await leaving.client.storage.from("avatars").list(leaving.id);
    assert.equal(files.length, 1);
    assert.ifError((await leaving.client.storage.from("avatars").remove(files.map((file) => `${leaving.id}/${file.name}`))).error);
    assert.ifError((await leaving.client.rpc("delete_my_account")).error);

    for (const [table, column] of [["profiles", "id"], ["organization_members", "user_id"], ["project_applications", "volunteer_id"], ["volunteer_hours", "volunteer_id"], ["certificates", "volunteer_id"], ["volunteer_achievements", "volunteer_id"]]) {
      const { data } = await admin.from(table).select(column).eq(column, leaving.id);
      assert.equal(data.length, 0, `${table} still has rows`);
    }
    const { data: user } = await admin.auth.admin.getUserById(leaving.id);
    assert.equal(user?.user ?? null, null, "the auth user is gone");
    const { data: left } = await admin.storage.from("avatars").list(leaving.id);
    assert.equal(left.length, 0, "no file is left");
    const after = (await anon.from("project_public_stats").select("available_places").eq("project_id", project).single()).data.available_places;
    assert.equal(Number(after), Number(before) + 1);
  });

  await check("deleting a former coordinator keeps the projects they created", async () => {
    const former = await staffUser("former", activeOrg, "coordinator");
    const project = await staffProject(former.client, former.id, "kept", { publish: false });
    assert.ifError((await admin.from("organization_members").update({ role: "volunteer" }).eq("organization_id", activeOrg).eq("user_id", former.id)).error);
    assert.ifError((await admin.from("profiles").update({ role: "volunteer" }).eq("id", former.id)).error);
    assert.ifError((await former.client.rpc("delete_my_account")).error);
    const { data } = await admin.from("projects").select("id, coordinator_id, organization_id").eq("id", project).single();
    assert.deepEqual(data, { id: project, coordinator_id: null, organization_id: activeOrg });
  });

  // Part 4: admin, organizations and teams -----------------------------------------

  const emailOf = (label) => `access-${label}-${suffix}@example.test`;

  await check("organizations: only the admin creates and edits them, a taken slug answers slug_taken, nobody deletes", async () => {
    expectError(await member.client.from("organizations").insert({ slug: `access-team-forbidden-${suffix}`, name: "Forbidden" }), null, "volunteer insert");
    const { data, error } = await platformAdmin.client.from("organizations").insert({ slug: `access-team-${suffix}`, name: `Access team ${suffix}`, summary: "Temporary", city: "Алматы" }).select("id").single();
    assert.ifError(error);
    createdOrgs.push(data.id);
    expectError(await platformAdmin.client.from("organizations").insert({ slug: `access-team-${suffix}`, name: "Duplicate" }), "slug_taken", "duplicate slug");
    const { data: renamed } = await platformAdmin.client.from("organizations").update({ summary: "Edited" }).eq("id", data.id).select("summary").single();
    assert.equal(renamed.summary, "Edited");
    const { data: deleted } = await platformAdmin.client.from("organizations").delete().eq("id", data.id).select("id");
    assert.equal(deleted?.length ?? 0, 0, "organizations are hidden, never deleted");
  });

  const teamOrg = (await admin.from("organizations").select("id").eq("slug", `access-team-${suffix}`).single()).data.id;
  const future = { head: await extraVolunteer("team-head"), coordinator: await extraVolunteer("team-coordinator"), second: await extraVolunteer("team-second") };

  await check("set_org_staff: the admin appoints a head by e-mail; profile role, membership and onboarding follow; applications stay", async () => {
    const project = await staffProject(coordinator, coordinatorId, "team-apps", { startsInHours: 24 });
    const appId = await applyAs(future.head, project);
    const { error } = await platformAdmin.client.rpc("set_org_staff", { target_org: teamOrg, user_email: emailOf("team-head").toUpperCase(), new_role: "head" });
    assert.ifError(error);
    const { data: membership } = await admin.from("organization_members").select("role").eq("organization_id", teamOrg).eq("user_id", future.head.id).single();
    assert.equal(membership.role, "head");
    const { data: profile } = await admin.from("profiles").select("role, onboarded_at").eq("id", future.head.id).single();
    assert.equal(profile.role, "coordinator");
    assert(profile.onboarded_at, "onboarded_at is set");
    assert.equal((await statusOf(appId)).status, "pending", "existing applications are left alone");
  });

  await check("set_org_staff refuses unknown and unconfirmed e-mails, admins and staff of another organization", async () => {
    expectError(await platformAdmin.client.rpc("set_org_staff", { target_org: teamOrg, user_email: `nobody-${suffix}@example.test`, new_role: "coordinator" }), "user_not_found", "unknown");
    const { data: unconfirmed } = await admin.auth.admin.createUser({ email: emailOf("unconfirmed"), password, email_confirm: false });
    createdUsers.push(unconfirmed.user.id);
    expectError(await platformAdmin.client.rpc("set_org_staff", { target_org: teamOrg, user_email: emailOf("unconfirmed"), new_role: "coordinator" }), "user_not_found", "unconfirmed");
    expectError(await platformAdmin.client.rpc("set_org_staff", { target_org: teamOrg, user_email: emailOf("platform-admin"), new_role: "coordinator" }), "cannot_appoint_admin", "admin");
    expectError(await platformAdmin.client.rpc("set_org_staff", { target_org: teamOrg, user_email: emailOf("foreign"), new_role: "coordinator" }), "already_staff_elsewhere", "staff elsewhere");
    expectError(await platformAdmin.client.rpc("set_org_staff", { target_org: teamOrg, user_email: emailOf("team-second"), new_role: "volunteer" }), "invalid_input", "volunteer role");
  });

  await check("a head appoints coordinators of their own organization only; coordinators and volunteers appoint nobody", async () => {
    assert.ifError((await future.head.client.rpc("set_org_staff", { target_org: teamOrg, user_email: emailOf("team-coordinator"), new_role: "coordinator" })).error);
    const { data } = await admin.from("organization_members").select("role").eq("organization_id", teamOrg).eq("user_id", future.coordinator.id).single();
    assert.equal(data.role, "coordinator");
    expectError(await future.head.client.rpc("set_org_staff", { target_org: teamOrg, user_email: emailOf("team-second"), new_role: "head" }), "not_allowed", "head appoints a head");
    expectError(await future.head.client.rpc("set_org_staff", { target_org: activeOrg, user_email: emailOf("team-second"), new_role: "coordinator" }), "not_allowed", "head of another organization");
    expectError(await future.coordinator.client.rpc("set_org_staff", { target_org: teamOrg, user_email: emailOf("team-second"), new_role: "coordinator" }), "not_allowed", "coordinator");
    expectError(await member.client.rpc("set_org_staff", { target_org: teamOrg, user_email: emailOf("team-second"), new_role: "coordinator" }), "not_allowed", "volunteer");
    expectError(await future.head.client.rpc("set_org_staff", { target_org: teamOrg, user_email: emailOf("team-head"), new_role: "coordinator" }), "not_allowed", "head demotes themselves");
  });

  await check("remove_org_staff: a head removes coordinators only, never a head or themselves; the admin removes anyone", async () => {
    expectError(await future.head.client.rpc("remove_org_staff", { target_org: teamOrg, target_user: future.head.id }), "not_allowed", "head removes themselves");
    expectError(await future.coordinator.client.rpc("remove_org_staff", { target_org: teamOrg, target_user: future.head.id }), "not_allowed", "coordinator removes the head");
    expectError(await future.head.client.rpc("remove_org_staff", { target_org: teamOrg, target_user: member.id }), "not_in_team", "not in the team");
    assert.ifError((await future.head.client.rpc("remove_org_staff", { target_org: teamOrg, target_user: future.coordinator.id })).error);
    const { data: membership } = await admin.from("organization_members").select("role").eq("organization_id", teamOrg).eq("user_id", future.coordinator.id).single();
    assert.equal(membership.role, "volunteer");
    const { data: profile } = await admin.from("profiles").select("role").eq("id", future.coordinator.id).single();
    assert.equal(profile.role, "volunteer");
    assert.equal((await future.coordinator.client.rpc("is_org_staff", { target_org: teamOrg })).data, false);
    // The person can be appointed again, now somewhere else.
    assert.ifError((await platformAdmin.client.rpc("set_org_staff", { target_org: activeOrg, user_email: emailOf("team-coordinator"), new_role: "coordinator" })).error);
    assert.ifError((await platformAdmin.client.rpc("remove_org_staff", { target_org: activeOrg, target_user: future.coordinator.id })).error);
  });

  await check("admin_set_user_role is gone: nothing creates a coordinator without an organization", async () => {
    expectError(await platformAdmin.client.rpc("admin_set_user_role", { target_user_id: member.id, new_role: "coordinator" }), null, "old role switch");
    const { error } = await platformAdmin.client.from("profiles").update({ role: "coordinator" }).eq("id", member.id);
    assert(error, "role is not writable by clients");
  });

  await check("admin_organizations and admin_organization_team: the admin only, numbers and the team, nothing about applications or hours of people", async () => {
    const { data, error } = await platformAdmin.client.rpc("admin_organizations");
    assert.ifError(error);
    const row = data.find((item) => item.id === teamOrg);
    assert.equal(Number(row.team_size), 1);
    assert.deepEqual(Object.keys(row).sort(), ["category", "city", "confirmed_hours", "created_at", "id", "logo_url", "name", "projects", "slug", "status", "summary", "team_size", "volunteers"]);
    const { data: team } = await platformAdmin.client.rpc("admin_organization_team", { target_org: teamOrg });
    assert.deepEqual(team.map((item) => [item.user_id, item.role, item.email]), [[future.head.id, "head", emailOf("team-head")]]);
    expectError(await future.head.client.rpc("admin_organizations"), "not_allowed", "head");
    expectError(await future.head.client.rpc("admin_organization_team", { target_org: teamOrg }), "not_allowed", "head team");
    expectError(await member.client.rpc("admin_list_users"), "not_allowed", "volunteer user list");
    const { data: applications } = await platformAdmin.client.from("project_applications").select("id").limit(5);
    const { data: hours } = await platformAdmin.client.from("volunteer_hours").select("id").limit(5);
    assert.equal((applications?.length ?? 0) + (hours?.length ?? 0), 0, "the admin reads no applications or hours");
  });

  await check("hiding an organization: its projects leave the feed and its head is no longer staff", async () => {
    const project = await staffProject(future.head.client, future.head.id, "hidden-feed", { startsInHours: 24 }).catch(() => null);
    // staffProject inserts into activeOrg; create one in the team organization instead.
    if (project) await admin.from("projects").delete().eq("id", project);
    const { data: own, error } = await future.head.client.from("projects").insert({
      coordinator_id: future.head.id, organization_id: teamOrg, title: `Access hidden ${suffix}`, description: "Temporary project for the hidden organization check.",
      category: "Другое", city: "Алматы", address: "x", start_date: new Date(Date.now() + 86_400_000).toISOString(), end_date: new Date(Date.now() + 90_000_000).toISOString(),
      volunteer_hours: 0, benefits: ["meals"], required_volunteers: 3, status: "draft",
    }).select("id").single();
    assert.ifError(error);
    assert.ifError((await future.head.client.from("project_whatsapp_groups").insert({ project_id: own.id, whatsapp_group_url: "https://chat.whatsapp.com/AccessHidden" })).error);
    assert.ifError((await future.head.client.from("projects").update({ status: "published" }).eq("id", own.id)).error);
    const seen = await future.second.client.rpc("volunteer_feed", { scope: "all", page_size: 100 });
    assert(seen.data.some((item) => item.project_id === own.id));
    assert.ifError((await platformAdmin.client.from("organizations").update({ status: "hidden" }).eq("id", teamOrg)).error);
    const gone = await future.second.client.rpc("volunteer_feed", { scope: "all", page_size: 100 });
    assert(!gone.data.some((item) => item.project_id === own.id));
    assert.equal((await future.head.client.rpc("is_org_staff", { target_org: teamOrg })).data, false);
    const { data: ownRow } = await future.head.client.from("organization_members").select("role, organizations(status)").eq("user_id", future.head.id).eq("role", "head").single();
    assert.equal(ownRow.organizations, null, "the head still sees their membership, not the hidden organization");
  });

  await check("admin_delete_volunteer_user answers with codes and refuses staff", async () => {
    expectError(await member.client.rpc("admin_delete_volunteer_user", { target_user_id: future.second.id }), "not_allowed", "volunteer");
    expectError(await platformAdmin.client.rpc("admin_delete_volunteer_user", { target_user_id: coordinatorId }), "not_a_volunteer", "staff");
    expectError(await platformAdmin.client.rpc("admin_delete_volunteer_user", { target_user_id: crypto.randomUUID() }), "user_not_found", "unknown");
  });

  // Part 4: correcting confirmed hours ------------------------------------------

  const corrected = await extraVolunteer("corrected");
  const correctedEvent = await staffProject(coordinator, coordinatorId, "corrected", { hours: 10 });
  const correctedApp = await applyAs(corrected, correctedEvent);
  assert.ifError((await setStatus(coordinator, [correctedApp], "approved")).error);
  assert.ifError((await setStatus(coordinator, [correctedApp], "attended")).error);
  const otherHead = await extraVolunteer("other-head");
  assert.ifError((await platformAdmin.client.rpc("set_org_staff", { target_org: otherOrg, user_email: emailOf("other-head"), new_role: "head" })).error);
  const achievementsOf = async (id) => {
    const { data } = await admin.from("volunteer_achievements").select("achievements(required_hours)").eq("volunteer_id", id);
    return data.map((row) => Number(row.achievements.required_hours)).sort((a, b) => a - b);
  };

  await check("correct_hours: only confirmed hours, only the head of the project's organization, with a reason of 5 characters or more", async () => {
    expectError(await colleague.client.rpc("correct_hours", { application_id: correctedApp, new_hours: 5, reason: "Ошибка в табеле" }), "hours_not_confirmed", "attended, not confirmed");
    assert.ifError((await coordinator.rpc("set_hours", { application_ids: [correctedApp], decision: "confirm" })).error);
    assert.deepEqual(await achievementsOf(corrected.id), [1, 10]);
    expectError(await coordinator.rpc("correct_hours", { application_id: correctedApp, new_hours: 5, reason: "Ошибка в табеле" }), "not_head", "coordinator");
    expectError(await otherHead.client.rpc("correct_hours", { application_id: correctedApp, new_hours: 5, reason: "Ошибка в табеле" }), "application_not_found", "head of another organization");
    expectError(await corrected.client.rpc("correct_hours", { application_id: correctedApp, new_hours: 5, reason: "Ошибка в табеле" }), "application_not_found", "the volunteer");
    expectError(await anon.rpc("correct_hours", { application_id: correctedApp, new_hours: 5, reason: "Ошибка в табеле" }), null, "anon");
    expectError(await colleague.client.rpc("correct_hours", { application_id: correctedApp, new_hours: 5, reason: " abc " }), "reason_too_short", "short reason");
    expectError(await colleague.client.rpc("correct_hours", { application_id: correctedApp, new_hours: 21, reason: "Ошибка в табеле" }), "hours_out_of_range", "above twice the hours");
    const { error } = await colleague.client.from("hours_corrections").insert({ volunteer_id: corrected.id, project_id: correctedEvent, old_hours: 10, new_hours: 1, reason: "direct write" });
    assert(error, "hours_corrections is written by correct_hours only");
    const { data: hours } = await admin.from("volunteer_hours").select("hours, status").eq("project_id", correctedEvent).eq("volunteer_id", corrected.id).single();
    assert.deepEqual([Number(hours.hours), hours.status], [10, "confirmed"]);
  });

  await check("correct_hours: totals, the certificate and achievements follow a lower and a higher amount; the volunteer and staff read the reason", async () => {
    const lower = await colleague.client.rpc("correct_hours", { application_id: correctedApp, new_hours: 6, reason: "Ушёл раньше на четыре часа" });
    assert.ifError(lower.error);
    assert.equal(Number(lower.data), 6);
    assert.deepEqual(await achievementsOf(corrected.id), [1]);
    assert.equal((await admin.from("certificates").select("id").eq("project_id", correctedEvent).eq("volunteer_id", corrected.id)).data.length, 1);
    const higher = await colleague.client.rpc("correct_hours", { application_id: correctedApp, new_hours: 12, reason: "Остался на уборку" });
    assert.ifError(higher.error);
    assert.equal(Number(higher.data), 12);
    assert.deepEqual(await achievementsOf(corrected.id), [1, 10]);
    const own = await corrected.client.from("hours_corrections").select("old_hours, new_hours, reason, corrected_by").eq("project_id", correctedEvent).order("corrected_at");
    assert.deepEqual(own.data.map((row) => [Number(row.old_hours), Number(row.new_hours), row.reason, row.corrected_by]), [[10, 6, "Ушёл раньше на четыре часа", colleague.id], [6, 12, "Остался на уборку", colleague.id]]);
    assert.equal((await coordinator.from("hours_corrections").select("id").eq("project_id", correctedEvent)).data.length, 2, "staff of the organization read it");
    assert.equal((await otherHead.client.from("hours_corrections").select("id").eq("project_id", correctedEvent)).data.length, 0, "another organization does not");
    assert.equal((await member.client.from("hours_corrections").select("id").eq("project_id", correctedEvent)).data.length, 0, "another volunteer does not");
  });

  await check("correct_hours with 0 cancels: hours rejected, application back to attended, certificate and achievements removed", async () => {
    const cancelled = await colleague.client.rpc("correct_hours", { application_id: correctedApp, new_hours: 0, reason: "Не был на мероприятии" });
    assert.ifError(cancelled.error);
    assert.equal(Number(cancelled.data), 0);
    const { data: hours } = await admin.from("volunteer_hours").select("status").eq("project_id", correctedEvent).eq("volunteer_id", corrected.id).single();
    assert.equal(hours.status, "rejected");
    assert.equal((await statusOf(correctedApp)).status, "attended");
    assert.equal((await admin.from("certificates").select("id").eq("project_id", correctedEvent).eq("volunteer_id", corrected.id)).data.length, 0);
    assert.deepEqual(await achievementsOf(corrected.id), []);
    expectError(await colleague.client.rpc("correct_hours", { application_id: correctedApp, new_hours: 3, reason: "Ещё раз исправить" }), "hours_not_confirmed", "after cancelling");
  });

  for (const name of results) console.log(`  ok  ${name}`);
  console.log(`Organization access checks passed (${results.length}).`);
} finally {
  for (const id of createdUsers) await admin.auth.admin.deleteUser(id);
  if (createdOrgs.length) {
    await admin.from("projects").delete().in("organization_id", createdOrgs);
    await admin.from("organizations").delete().in("id", createdOrgs);
  }
}
