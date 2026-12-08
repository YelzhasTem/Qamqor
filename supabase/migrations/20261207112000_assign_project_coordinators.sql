-- Assigning project coordinators, and who appoints organization coordinators.
--
-- An organization coordinator picks project coordinators from the volunteers
-- who are members of the organization. Only the platform admin appoints and
-- removes organization coordinators; a head can no longer appoint or remove
-- anyone, and set_org_staff accepts the role head only.
--
-- Error codes (SQLSTATE class QA, see 20261125090000 for the convention):
--   not_allowed      QA460   the caller is not an organization coordinator of the
--                            project's organization (or, for teams, not the platform admin)
--   not_a_member     QA413   the person is not a volunteer member of the project's
--                            organization with a volunteer account
--   not_assigned     QA469   the person is not a coordinator of this project

create or replace function public.assign_project_coordinator(target_project uuid, target_user uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  project_org uuid;
begin
  if caller is null then
    raise exception 'not_authenticated' using errcode = 'QA401';
  end if;
  if target_project is null or target_user is null then
    raise exception 'invalid_input' using errcode = 'QA400';
  end if;

  select p.organization_id into project_org from public.projects p where p.id = target_project;
  -- The same answer for an unknown project and for one the caller does not lead.
  if project_org is null or not public.is_org_staff(project_org, caller) then
    raise exception 'not_allowed' using errcode = 'QA460';
  end if;

  if not exists (
    select 1
    from public.organization_members m
    join public.profiles pr on pr.id = m.user_id
    where m.organization_id = project_org
      and m.user_id = target_user
      and m.role = 'volunteer'
      and pr.role = 'volunteer'
  ) then
    raise exception 'not_a_member' using errcode = 'QA413';
  end if;

  -- Assigning twice changes nothing.
  insert into public.project_coordinators (project_id, user_id, assigned_by)
  values (target_project, target_user, caller)
  on conflict (project_id, user_id) do nothing;
end;
$$;

revoke all on function public.assign_project_coordinator(uuid, uuid) from public, anon;
grant execute on function public.assign_project_coordinator(uuid, uuid) to authenticated;

comment on function public.assign_project_coordinator(uuid, uuid) is
  'An organization coordinator puts a volunteer member of the organization in charge of one of its projects.';

create or replace function public.unassign_project_coordinator(target_project uuid, target_user uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  project_org uuid;
  removed integer;
begin
  if caller is null then
    raise exception 'not_authenticated' using errcode = 'QA401';
  end if;
  if target_project is null or target_user is null then
    raise exception 'invalid_input' using errcode = 'QA400';
  end if;

  select p.organization_id into project_org from public.projects p where p.id = target_project;
  if project_org is null or not public.is_org_staff(project_org, caller) then
    raise exception 'not_allowed' using errcode = 'QA460';
  end if;

  delete from public.project_coordinators
  where project_id = target_project and user_id = target_user;
  get diagnostics removed = row_count;
  if removed = 0 then
    raise exception 'not_assigned' using errcode = 'QA469';
  end if;
end;
$$;

revoke all on function public.unassign_project_coordinator(uuid, uuid) from public, anon;
grant execute on function public.unassign_project_coordinator(uuid, uuid) to authenticated;

comment on function public.unassign_project_coordinator(uuid, uuid) is
  'An organization coordinator takes a project coordinator off one of the organization''s projects. The access ends at once.';

-- A membership that ends, whichever way, takes the person's assignments in the
-- projects of that organization with it (leave_organization, an admin delete,
-- a deleted account).
create or replace function public.drop_assignments_with_membership()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  delete from public.project_coordinators c
  using public.projects p
  where c.project_id = p.id
    and p.organization_id = old.organization_id
    and c.user_id = old.user_id;
  return old;
end;
$$;

revoke all on function public.drop_assignments_with_membership() from public, anon, authenticated;

create trigger organization_members_drop_assignments
after delete on public.organization_members
for each row execute function public.drop_assignments_with_membership();

-- Leaving an organization: as before, plus the caller's assignments in the
-- projects of that organization.
create or replace function public.leave_organization(target uuid)
returns integer
language plpgsql
security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  member_role public.org_role;
  cancelled integer := 0;
begin
  if caller is null then
    raise exception 'not_authenticated' using errcode = 'QA401';
  end if;

  select role into member_role
  from public.organization_members
  where organization_id = target and user_id = caller;

  if member_role is null then
    return 0;
  end if;

  if member_role <> 'volunteer' then
    -- Same SQLSTATE as before (the organization picker relies on it).
    raise exception 'staff_cannot_leave' using errcode = '42501',
      detail = 'Organization coordinators (head) cannot leave their organization here; ask a platform admin';
  end if;

  delete from public.project_coordinators c
  using public.projects p
  where c.project_id = p.id
    and p.organization_id = target
    and c.user_id = caller;

  delete from public.project_applications a
  using public.projects p
  where a.project_id = p.id
    and p.organization_id = target
    and p.end_date > now()
    and a.volunteer_id = caller
    and a.status in ('pending', 'approved');
  get diagnostics cancelled = row_count;

  delete from public.organization_members
  where organization_id = target and user_id = caller and role = 'volunteer';

  return cancelled;
end;
$$;

comment on function public.leave_organization(uuid) is
  'Removes the caller''s volunteer membership, their project coordinator assignments in that organization and their upcoming pending and approved applications there. Returns the number of applications cancelled.';

-- Organization coordinators: the platform admin only, role head only ---------------

create or replace function public.set_org_staff(target_org uuid, user_email text, new_role public.org_role)
returns uuid
language plpgsql
security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  target uuid;
  target_profile_role public.user_role;
  cleaned text := lower(trim(coalesce(user_email, '')));
begin
  if caller is null then
    raise exception 'not_authenticated' using errcode = 'QA401';
  end if;
  -- Only the platform admin appoints organization coordinators.
  if not public.is_admin(caller) then
    raise exception 'not_allowed' using errcode = 'QA460';
  end if;
  -- The team role coordinator is retired; the only role to appoint is head.
  if cleaned = '' or new_role is distinct from 'head' then
    raise exception 'invalid_input' using errcode = 'QA400';
  end if;
  if not exists (select 1 from public.organizations where id = target_org) then
    raise exception 'organization_not_found' using errcode = 'QA404';
  end if;

  select u.id into target
  from auth.users u
  where lower(u.email) = cleaned
    and u.email_confirmed_at is not null
    and u.deleted_at is null;
  if target is null then
    raise exception 'user_not_found' using errcode = 'QA461';
  end if;

  select role into target_profile_role from public.profiles where id = target;
  if target_profile_role is null then
    raise exception 'user_not_found' using errcode = 'QA461';
  end if;
  if target_profile_role = 'admin' then
    raise exception 'cannot_appoint_admin' using errcode = 'QA462';
  end if;
  if exists (
    select 1 from public.organization_members
    where user_id = target and organization_id <> target_org and role = 'head'
  ) then
    raise exception 'already_staff_elsewhere' using errcode = 'QA463';
  end if;

  insert into public.organization_members (organization_id, user_id, role)
  values (target_org, target, 'head')
  on conflict (organization_id, user_id) do update set role = excluded.role;

  update public.profiles
  set role = 'coordinator', onboarded_at = coalesce(onboarded_at, now())
  where id = target;

  -- An organization coordinator is not a project coordinator: the account is
  -- no longer a volunteer account, so its assignments go, in this organization
  -- and in any other. The person's existing applications are left alone.
  delete from public.project_coordinators where user_id = target;

  return target;
end;
$$;

comment on function public.set_org_staff(uuid, text, public.org_role) is
  'Platform admins only: makes the confirmed account with this e-mail an organization coordinator (role head) of the organization and removes its project coordinator assignments.';

create or replace function public.remove_org_staff(target_org uuid, target_user uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  member_role public.org_role;
begin
  if caller is null then
    raise exception 'not_authenticated' using errcode = 'QA401';
  end if;
  -- Only the platform admin removes organization coordinators.
  if not public.is_admin(caller) then
    raise exception 'not_allowed' using errcode = 'QA460';
  end if;

  select role into member_role
  from public.organization_members
  where organization_id = target_org and user_id = target_user;

  if member_role is distinct from 'head' then
    raise exception 'not_in_team' using errcode = 'QA464';
  end if;

  update public.organization_members
  set role = 'volunteer'
  where organization_id = target_org and user_id = target_user;

  update public.profiles
  set role = 'volunteer'
  where id = target_user and role = 'coordinator';
end;
$$;

comment on function public.remove_org_staff(uuid, uuid) is
  'Platform admins only: turns an organization coordinator back into a volunteer member (membership and profiles.role).';

-- The admin user list also says how many projects a volunteer coordinates.
drop function if exists public.admin_list_users();
create function public.admin_list_users()
returns table (
  id uuid,
  email text,
  full_name text,
  avatar_url text,
  role public.user_role,
  created_at timestamptz,
  organization_id uuid,
  organization_name text,
  org_role public.org_role,
  coordinated_projects bigint
)
language plpgsql
stable
security definer set search_path = ''
as $$
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'not_allowed' using errcode = 'QA460';
  end if;

  return query
  select
    p.id, u.email::text, p.full_name, p.avatar_url, p.role, p.created_at,
    staff.organization_id, staff.name, staff.role,
    (select count(*) from public.project_coordinators c where c.user_id = p.id)
  from public.profiles p
  join auth.users u on u.id = p.id
  left join lateral (
    select m.organization_id, o.name, m.role
    from public.organization_members m
    join public.organizations o on o.id = m.organization_id
    where m.user_id = p.id and m.role = 'head'
    limit 1
  ) staff on true
  order by p.created_at desc;
end;
$$;

revoke all on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;
