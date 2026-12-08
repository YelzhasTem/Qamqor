-- Admin: organizations and teams.
--
-- The platform admin creates organizations and appoints heads and
-- coordinators; a head adds and removes coordinators of their own
-- organization. Appointment is by the e-mail of an existing, confirmed
-- account. A person is staff in at most one organization. Nothing creates a
-- coordinator without an organization any more (admin_set_user_role is gone).
--
-- Error codes (SQLSTATE class QA, see 20261125090000 for the convention):
--   not_authenticated         QA401
--   invalid_input             QA400   empty e-mail or a role other than head or coordinator
--   organization_not_found    QA404   no such organization
--   not_allowed               QA460   the caller may not do this (not an admin, or a head acting beyond their rights)
--   user_not_found            QA461   no confirmed account with this e-mail
--   cannot_appoint_admin      QA462   the account is a platform admin
--   already_staff_elsewhere   QA463   the account is staff of another organization
--   not_in_team               QA464   the person is not staff of this organization
--   slug_taken                QA465   another organization already uses this slug (also the unique index name, for direct writes)

-- Helpers ---------------------------------------------------------------------------

create or replace function public.is_org_head(target_org uuid, target_user uuid default auth.uid())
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

revoke all on function public.is_org_head(uuid, uuid) from public, anon;
grant execute on function public.is_org_head(uuid, uuid) to authenticated;

comment on function public.is_org_head(uuid, uuid) is
  'True when the user is the head of the organization and the organization is active.';

-- Appoint -----------------------------------------------------------------------------

create or replace function public.set_org_staff(target_org uuid, user_email text, new_role public.org_role)
returns uuid
language plpgsql
security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  caller_is_admin boolean;
  target uuid;
  target_profile_role public.user_role;
  member_role public.org_role;
  cleaned text := lower(trim(coalesce(user_email, '')));
begin
  if caller is null then
    raise exception 'not_authenticated' using errcode = 'QA401';
  end if;
  if cleaned = '' or new_role is null or new_role not in ('head', 'coordinator') then
    raise exception 'invalid_input' using errcode = 'QA400';
  end if;
  if not exists (select 1 from public.organizations where id = target_org) then
    raise exception 'organization_not_found' using errcode = 'QA404';
  end if;

  caller_is_admin := public.is_admin(caller);
  -- A head appoints coordinators of their own (active) organization only.
  if not caller_is_admin and not (new_role = 'coordinator' and public.is_org_head(target_org, caller)) then
    raise exception 'not_allowed' using errcode = 'QA460';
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
    where user_id = target and organization_id <> target_org and role in ('coordinator', 'head')
  ) then
    raise exception 'already_staff_elsewhere' using errcode = 'QA463';
  end if;

  select role into member_role
  from public.organization_members
  where organization_id = target_org and user_id = target;

  -- A head never changes another head (or themselves) into a coordinator.
  if not caller_is_admin and member_role = 'head' then
    raise exception 'not_allowed' using errcode = 'QA460';
  end if;

  insert into public.organization_members (organization_id, user_id, role)
  values (target_org, target, new_role)
  on conflict (organization_id, user_id) do update set role = excluded.role;

  update public.profiles
  set role = 'coordinator', onboarded_at = coalesce(onboarded_at, now())
  where id = target;

  -- The person's existing applications are left alone.
  return target;
end;
$$;

revoke all on function public.set_org_staff(uuid, text, public.org_role) from public, anon;
grant execute on function public.set_org_staff(uuid, text, public.org_role) to authenticated;

comment on function public.set_org_staff(uuid, text, public.org_role) is
  'Makes the confirmed account with this e-mail a head or coordinator of the organization. Admins: any organization, both roles. Heads: coordinators of their own organization.';

-- Remove ------------------------------------------------------------------------------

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

  select role into member_role
  from public.organization_members
  where organization_id = target_org and user_id = target_user;

  if not public.is_admin(caller) then
    if not public.is_org_head(target_org, caller) then
      raise exception 'not_allowed' using errcode = 'QA460';
    end if;
    if member_role is null or member_role not in ('coordinator', 'head') then
      raise exception 'not_in_team' using errcode = 'QA464';
    end if;
    -- A head removes coordinators only: never a head and never themselves.
    if target_user = caller or member_role <> 'coordinator' then
      raise exception 'not_allowed' using errcode = 'QA460';
    end if;
  end if;

  if member_role is null or member_role not in ('coordinator', 'head') then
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

revoke all on function public.remove_org_staff(uuid, uuid) from public, anon;
grant execute on function public.remove_org_staff(uuid, uuid) to authenticated;

comment on function public.remove_org_staff(uuid, uuid) is
  'Turns a head or coordinator back into a volunteer member (membership and profiles.role). Admins: anyone of the team. Heads: coordinators only, never themselves.';

-- No coordinator without an organization: the old role switch goes.
drop function if exists public.admin_set_user_role(uuid, public.user_role);

-- Organizations ---------------------------------------------------------------------

-- Hidden, never deleted.
drop policy if exists "organizations_admin_delete" on public.organizations;
revoke delete on table public.organizations from authenticated;

-- A taken slug answers with a code, whoever writes the row.
create or replace function public.guard_organization_slug()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.organizations where slug = new.slug and id <> new.id) then
    raise exception 'slug_taken' using errcode = 'QA465';
  end if;
  return new;
end;
$$;

revoke all on function public.guard_organization_slug() from public, anon, authenticated;

create trigger organizations_guard_slug
before insert or update of slug on public.organizations
for each row execute function public.guard_organization_slug();

-- Admin reads: every organization with its numbers.
create or replace function public.admin_organizations()
returns table (
  id uuid,
  name text,
  slug text,
  summary text,
  category text,
  city text,
  status text,
  logo_url text,
  created_at timestamptz,
  volunteers bigint,
  team_size bigint,
  projects bigint,
  confirmed_hours numeric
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
    o.id, o.name, o.slug, o.summary, o.category, o.city, o.status, o.logo_url, o.created_at,
    (select count(*) from public.organization_members m where m.organization_id = o.id and m.role = 'volunteer'),
    (select count(*) from public.organization_members m where m.organization_id = o.id and m.role in ('coordinator', 'head')),
    (select count(*) from public.projects p where p.organization_id = o.id),
    (
      select coalesce(sum(h.hours), 0)::numeric
      from public.volunteer_hours h
      join public.projects p on p.id = h.project_id
      where p.organization_id = o.id and h.status = 'confirmed'
    )
  from public.organizations o
  order by o.name, o.id;
end;
$$;

create or replace function public.admin_organization_team(target_org uuid)
returns table (
  user_id uuid,
  full_name text,
  email text,
  role public.org_role,
  joined_at timestamptz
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
  select m.user_id, p.full_name, u.email::text, m.role, m.joined_at
  from public.organization_members m
  join public.profiles p on p.id = m.user_id
  join auth.users u on u.id = m.user_id
  where m.organization_id = target_org
    and m.role in ('coordinator', 'head')
  order by (m.role = 'head') desc, p.full_name, m.user_id;
end;
$$;

revoke all on function public.admin_organizations() from public, anon;
revoke all on function public.admin_organization_team(uuid) from public, anon;
grant execute on function public.admin_organizations() to authenticated;
grant execute on function public.admin_organization_team(uuid) to authenticated;

comment on function public.admin_organizations() is
  'Every organization with volunteers, team size, projects and confirmed hours. Platform admins only; no data about individual people.';
comment on function public.admin_organization_team(uuid) is
  'Name, e-mail, role and joined date of an organization''s staff. Platform admins only.';

-- The user list gains the organization and the team role (read-only).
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
  org_role public.org_role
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
  select p.id, u.email::text, p.full_name, p.avatar_url, p.role, p.created_at, staff.organization_id, staff.name, staff.role
  from public.profiles p
  join auth.users u on u.id = p.id
  left join lateral (
    select m.organization_id, o.name, m.role
    from public.organization_members m
    join public.organizations o on o.id = m.organization_id
    where m.user_id = p.id and m.role in ('coordinator', 'head')
    limit 1
  ) staff on true
  order by p.created_at desc;
end;
$$;

revoke all on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;

-- Deleting a volunteer account stays an admin action; it now answers with codes.
--   not_allowed      QA460   the caller is not a platform admin
--   user_not_found   QA461   no such account
--   not_a_volunteer  QA403   the account is staff or an admin (staff are removed from their team first)
create or replace function public.admin_delete_volunteer_user(target_user_id uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  target_role public.user_role;
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'not_allowed' using errcode = 'QA460';
  end if;

  select role into target_role from public.profiles where id = target_user_id;
  if target_role is null then
    raise exception 'user_not_found' using errcode = 'QA461';
  end if;
  if target_role <> 'volunteer' or exists (
    select 1 from public.organization_members where user_id = target_user_id and role in ('coordinator', 'head')
  ) then
    raise exception 'not_a_volunteer' using errcode = 'QA403';
  end if;

  delete from auth.users where id = target_user_id;
end;
$$;

revoke all on function public.admin_delete_volunteer_user(uuid) from public, anon;
grant execute on function public.admin_delete_volunteer_user(uuid) to authenticated;
