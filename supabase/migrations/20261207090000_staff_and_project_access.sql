-- Staff of an organization and organization-based access to projects.
--
-- Staff are the members of an organization with role coordinator or head.
-- All staff of an organization manage all of its projects. A person is staff
-- in at most one organization. profiles.role no longer grants any right over
-- projects: only the membership does.
--
-- Error codes (SQLSTATE class QA, see 20261125090000 for the convention):
--
--   organization_required   QA450   a new project must name an organization
--   project_owner_locked    QA451   organization_id and coordinator_id never change after insert

-- a) Staff helpers -------------------------------------------------------------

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
      and m.role in ('coordinator', 'head')
      and o.status = 'active'
  );
$$;

comment on function public.is_org_staff(uuid, uuid) is
  'True when the user is a coordinator or head of the organization and the organization is active.';

create or replace function public.manages_project(target_project uuid, target_user uuid default auth.uid())
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.projects p
    where p.id = target_project
      and (
        (p.organization_id is not null and public.is_org_staff(p.organization_id, target_user))
        -- Legacy rows created before organizations existed.
        or (p.organization_id is null and p.coordinator_id = target_user)
      )
  );
$$;

comment on function public.manages_project(uuid, uuid) is
  'True when the user is staff of the project''s organization, or the coordinator of a legacy project without an organization.';

-- Every existing policy built on owns_project (applications, hours,
-- certificates, WhatsApp groups) becomes organization-based in one step.
create or replace function public.owns_project(target_project_id uuid, user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select public.manages_project(target_project_id, user_id);
$$;

comment on function public.owns_project(uuid, uuid) is
  'Kept for existing policies; returns exactly what manages_project returns.';

revoke all on function public.is_org_staff(uuid, uuid) from public, anon;
revoke all on function public.manages_project(uuid, uuid) from public, anon;
grant execute on function public.is_org_staff(uuid, uuid) to authenticated;
grant execute on function public.manages_project(uuid, uuid) to authenticated;

-- One staff membership per person.
create unique index organization_members_one_staff_membership
on public.organization_members (user_id)
where role in ('coordinator', 'head');

-- b) Projects ------------------------------------------------------------------

drop policy if exists "projects_public_read" on public.projects;
drop policy if exists "coordinators_create_projects" on public.projects;
drop policy if exists "coordinators_update_own_projects" on public.projects;
drop policy if exists "coordinators_delete_own_projects" on public.projects;

-- Published and completed projects stay public exactly as before.
create policy "projects_public_read"
on public.projects
for select
to anon, authenticated
using (status in ('published', 'completed'));

-- Drafts and cancelled projects: staff of the organization, and the owner of a
-- legacy project without an organization.
create policy "projects_staff_read"
on public.projects
for select
to authenticated
using (
  (organization_id is not null and public.is_org_staff(organization_id))
  or (organization_id is null and coordinator_id = auth.uid())
);

create policy "projects_staff_insert"
on public.projects
for insert
to authenticated
with check (
  organization_id is not null
  and public.is_org_staff(organization_id)
  and coordinator_id = auth.uid()
  and status = 'draft'
);

create policy "projects_staff_update"
on public.projects
for update
to authenticated
using (public.manages_project(id))
with check (public.manages_project(id));

create or replace function public.project_has_applications(target_project uuid)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (select 1 from public.project_applications where project_id = target_project);
$$;

revoke all on function public.project_has_applications(uuid) from public, anon;
grant execute on function public.project_has_applications(uuid) to authenticated;

-- Only a project without any application can be deleted; everything else is cancelled.
create policy "projects_staff_delete"
on public.projects
for delete
to authenticated
using (public.manages_project(id) and not public.project_has_applications(id));

-- Every new row names an organization (whoever inserts it), and who owns a
-- project never changes afterwards.
create or replace function public.guard_project_owner()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.organization_id is null then
      raise exception 'organization_required' using errcode = 'QA450',
        detail = 'Every project belongs to an organization';
    end if;
    return new;
  end if;

  if new.organization_id is distinct from old.organization_id
    or new.coordinator_id is distinct from old.coordinator_id
  then
    raise exception 'project_owner_locked' using errcode = 'QA451',
      detail = 'organization_id and coordinator_id cannot change after insert';
  end if;
  return new;
end;
$$;

revoke all on function public.guard_project_owner() from public, anon, authenticated;

create trigger projects_guard_owner
before insert or update on public.projects
for each row execute function public.guard_project_owner();

-- c) Membership rows -----------------------------------------------------------

-- Staff read every membership row of their own organization. Nobody else gains
-- any read access.
create policy "organization_members_staff_read"
on public.organization_members
for select
to authenticated
using (public.is_org_staff(organization_id));
