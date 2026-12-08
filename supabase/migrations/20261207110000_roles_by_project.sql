-- Roles by project.
--
-- Three roles from here on:
--   volunteer
--   project coordinator       a volunteer member whom an organization coordinator
--                             put in charge of one project (public.project_coordinators)
--   organization coordinator  organization_members.role = 'head'; appointed by the
--                             platform admin only, in at most one organization
--
-- The team role 'coordinator' is retired: no membership may store it any more
-- (the enum value stays). public.is_org_staff and public.is_org_head now mean
-- the same thing, so every function and policy that asks is_org_staff is for
-- organization coordinators only: organization_volunteers, organization_summary,
-- organization_people, organization_phones, organization_project_stats, the
-- membership read policy, the project insert policy and the cover policies.
--
-- New error codes (SQLSTATE class QA, see 20261125090000 for the convention):
--   field_not_allowed       QA452   a project coordinator changed a field outside
--                                   description, requirements, start_date, end_date,
--                                   address and required_volunteers
--   capacity_below_taken    QA453   required_volunteers below the approved, attended
--                                   and completed applications (anyone, any path)

-- a) Retire the team role coordinator ----------------------------------------------

-- People who were team coordinators become ordinary volunteer accounts. Admins
-- and people who are head of an organization are never touched.
update public.profiles p
set role = 'volunteer'
where p.role = 'coordinator'
  and exists (
    select 1 from public.organization_members m
    where m.user_id = p.id and m.role = 'coordinator'
  )
  and not exists (
    select 1 from public.organization_members m
    where m.user_id = p.id and m.role = 'head'
  );

update public.organization_members
set role = 'volunteer'
where role = 'coordinator';

alter table public.organization_members
add constraint organization_members_no_team_coordinator check (role <> 'coordinator');

comment on constraint organization_members_no_team_coordinator on public.organization_members is
  'The team role coordinator is retired. A membership is volunteer or head; project coordinators are rows of public.project_coordinators.';

-- b) Project coordinators -------------------------------------------------------------

create table public.project_coordinators (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  assigned_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create index project_coordinators_user_idx on public.project_coordinators (user_id);

comment on table public.project_coordinators is
  'Volunteers in charge of one project each. Written only by assign_project_coordinator and unassign_project_coordinator; rows go with the project, the person or the membership.';

alter table public.project_coordinators enable row level security;
revoke all on table public.project_coordinators from anon, authenticated;
grant select on table public.project_coordinators to authenticated;

-- c) Helpers ----------------------------------------------------------------------------

-- Organization coordinator of an active organization (the same as is_org_head).
create or replace function public.is_org_staff(target_org uuid, target_user uuid default auth.uid())
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members m
    join public.organizations o on o.id = m.organization_id
    where m.organization_id = target_org
      and m.user_id = target_user
      and m.role = 'head'
      and o.status = 'active'
  );
$$;

comment on function public.is_org_staff(uuid, uuid) is
  'True when the user is an organization coordinator (role head) of the organization and the organization is active. Same as is_org_head.';
comment on function public.is_org_head(uuid, uuid) is
  'True when the user is an organization coordinator (role head) of the organization and the organization is active.';

create or replace function public.is_staff_anywhere(target_user uuid default auth.uid())
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members m
    join public.organizations o on o.id = m.organization_id
    where m.user_id = target_user
      and m.role = 'head'
      and o.status = 'active'
  );
$$;

comment on function public.is_staff_anywhere(uuid) is
  'True when the user is an organization coordinator of some active organization.';

-- The two kinds of access to a project, in one answer:
--   organization  organization coordinator of the project's organization
--                 (or the owner of a legacy project without an organization)
--   project       assigned in project_coordinators while the organization is active
--   null          neither
create or replace function public.project_access_for(target_project uuid, target_user uuid)
returns text
language sql
stable
security definer set search_path = ''
as $$
  select case
    when p.organization_id is not null and public.is_org_staff(p.organization_id, target_user) then 'organization'
    -- Legacy rows created before organizations existed.
    when p.organization_id is null and p.coordinator_id = target_user then 'organization'
    when p.organization_id is not null and exists (
      select 1
      from public.project_coordinators c
      join public.organizations o on o.id = p.organization_id
      where c.project_id = p.id
        and c.user_id = target_user
        and o.status = 'active'
    ) then 'project'
  end
  from public.projects p
  where p.id = target_project;
$$;

revoke all on function public.project_access_for(uuid, uuid) from public, anon, authenticated;

create or replace function public.project_access(target_project uuid)
returns text
language sql
stable
security definer set search_path = ''
as $$
  select public.project_access_for(target_project, auth.uid());
$$;

revoke all on function public.project_access(uuid) from public, anon;
grant execute on function public.project_access(uuid) to authenticated;

comment on function public.project_access(uuid) is
  'How the caller manages the project: organization (organization coordinator), project (project coordinator) or null (not at all).';

-- For the read policy of projects: the caller is assigned to this project and
-- its organization is active.
create or replace function public.is_project_coordinator(target_project uuid)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select public.project_access_for(target_project, auth.uid()) = 'project';
$$;

revoke all on function public.is_project_coordinator(uuid) from public, anon;
grant execute on function public.is_project_coordinator(uuid) to authenticated;

comment on function public.is_project_coordinator(uuid) is
  'True when the caller is a project coordinator of this project (and not an organization coordinator of its organization).';

-- Whoever manages the project in either capacity. owns_project keeps delegating
-- to this, so the read policies of applications, hours, certificates and the
-- chat link follow it.
create or replace function public.manages_project(target_project uuid, target_user uuid default auth.uid())
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select public.project_access_for(target_project, target_user) is not null;
$$;

comment on function public.manages_project(uuid, uuid) is
  'True when the user is an organization coordinator of the project''s active organization, a project coordinator of this project, or the owner of a legacy project without an organization.';

-- d) Projects ---------------------------------------------------------------------------

-- Read: drafts and cancelled projects are for whoever manages them. The
-- organization part reads the row's own columns, because the policy also
-- checks a row that is being inserted (insert ... returning), which
-- manages_project cannot see yet.
drop policy "projects_staff_read" on public.projects;
create policy "projects_staff_read"
on public.projects
for select
to authenticated
using (
  (organization_id is not null and public.is_org_staff(organization_id))
  or (organization_id is null and coordinator_id = auth.uid())
  or public.is_project_coordinator(id)
);

-- Insert stays as it was (projects_staff_insert asks is_org_staff, which is
-- the organization coordinator now). Delete: organization coordinators only.
drop policy "projects_staff_delete" on public.projects;
create policy "projects_staff_delete"
on public.projects
for delete
to authenticated
using (public.project_access(id) = 'organization' and not public.project_has_applications(id));

-- Update stays open to whoever manages the project (projects_staff_update);
-- the trigger below decides which fields a project coordinator may touch and
-- keeps the places above the places taken for everyone.
create or replace function public.guard_project_fields()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  open_fields constant text[] := array['description', 'requirements', 'start_date', 'end_date', 'address', 'required_volunteers', 'updated_at'];
  before_row jsonb;
  after_row jsonb;
  taken bigint;
begin
  -- Service-role and migration writes have no caller; a signed-in caller who
  -- is not an organization coordinator of the project may change the open
  -- fields only. Unknown future columns are closed by default.
  if caller is not null and public.project_access_for(new.id, caller) is distinct from 'organization' then
    before_row := to_jsonb(old) - open_fields;
    after_row := to_jsonb(new) - open_fields;
    -- Deleting the account of the person who created the project empties
    -- coordinator_id (on delete set null); that is not the caller's edit.
    if new.coordinator_id is null and old.coordinator_id is not null
      and not exists (select 1 from public.profiles where id = old.coordinator_id)
    then
      before_row := before_row - 'coordinator_id';
      after_row := after_row - 'coordinator_id';
    end if;
    if before_row is distinct from after_row then
      raise exception 'field_not_allowed' using errcode = 'QA452',
        detail = 'A project coordinator may change description, requirements, start_date, end_date, address and required_volunteers only';
    end if;
  end if;

  if new.required_volunteers is distinct from old.required_volunteers then
    select count(*) into taken
    from public.project_applications a
    where a.project_id = new.id
      and a.status in ('approved', 'attended', 'completed');
    if new.required_volunteers < taken then
      raise exception 'capacity_below_taken' using errcode = 'QA453',
        detail = format('%s places are taken', taken);
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.guard_project_fields() from public, anon, authenticated;

create trigger projects_guard_fields
before update on public.projects
for each row execute function public.guard_project_fields();

-- The chat link is written by organization coordinators only (it is still read
-- by whoever manages the project and by volunteers with a current application).
drop policy "project_whatsapp_groups_create_own" on public.project_whatsapp_groups;
create policy "project_whatsapp_groups_create_own"
on public.project_whatsapp_groups
for insert
to authenticated
with check (public.project_access(project_id) = 'organization');

drop policy "project_whatsapp_groups_update_own" on public.project_whatsapp_groups;
create policy "project_whatsapp_groups_update_own"
on public.project_whatsapp_groups
for update
to authenticated
using (public.project_access(project_id) = 'organization')
with check (public.project_access(project_id) = 'organization');

drop policy "project_whatsapp_groups_delete_own" on public.project_whatsapp_groups;
create policy "project_whatsapp_groups_delete_own"
on public.project_whatsapp_groups
for delete
to authenticated
using (public.project_access(project_id) = 'organization');

-- The assignments are read by the organization coordinators of the project's
-- organization and by the assigned person; nobody writes the table directly.
create policy "project_coordinators_read"
on public.project_coordinators
for select
to authenticated
using (user_id = auth.uid() or public.project_access(project_id) = 'organization');

-- Check-in by code follows manages_project: a code of a project the caller
-- does not manage answers checkin_not_found, same organization or not.
create or replace function public.find_checkin_application(code text, caller uuid)
returns public.project_applications
language plpgsql
stable
security definer set search_path = ''
as $$
declare
  application public.project_applications;
begin
  if caller is null then
    raise exception 'not_authenticated' using errcode = 'QA401';
  end if;

  select a.* into application
  from public.project_applications a
  where a.checkin_code = trim(code)
    and public.manages_project(a.project_id, caller);

  if application.id is null then
    raise exception 'checkin_not_found' using errcode = 'QA430';
  end if;
  return application;
end;
$$;

revoke all on function public.find_checkin_application(text, uuid) from public, anon, authenticated;
