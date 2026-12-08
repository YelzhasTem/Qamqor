-- Read models for whoever manages a project (organization coordinator or
-- project coordinator). The organization-wide functions of Parts 3 and 4
-- (organization_people, organization_phones, organization_project_stats,
-- organization_volunteers, organization_summary) stay for organization
-- coordinators only; a project coordinator gets exactly this:
--
--   project_people(project)         names, avatars and platform confirmed hours of the
--                                   people who applied to that project
--   project_phones(project)         phones of those whose application to that project is
--                                   approved, attended or completed; never e-mail
--   managed_project_stats()         the per-project counts of organization_project_stats
--                                   for every project the caller manages, across organizations
--   project_coordinators_of(ids)    who coordinates the given projects, with names
--
-- Error codes: not_authenticated QA401, not_staff QA420 (the caller does not
-- manage the project).

create or replace function public.project_people(target_project uuid)
returns table (
  id uuid,
  full_name text,
  avatar_url text,
  confirmed_hours numeric
)
language plpgsql
stable
security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = 'QA401';
  end if;
  if not public.manages_project(target_project, auth.uid()) then
    raise exception 'not_staff' using errcode = 'QA420';
  end if;

  return query
  select
    pr.id,
    pr.full_name,
    pr.avatar_url,
    coalesce((
      select sum(h.hours) from public.volunteer_hours h
      where h.volunteer_id = pr.id and h.status = 'confirmed'
    ), 0)::numeric
  from public.profiles pr
  where exists (
    select 1 from public.project_applications a
    where a.project_id = target_project and a.volunteer_id = pr.id
  );
end;
$$;

revoke all on function public.project_people(uuid) from public, anon;
grant execute on function public.project_people(uuid) to authenticated;

comment on function public.project_people(uuid) is
  'Names, avatars and platform confirmed hours of the people who applied to the project. For whoever manages it; no phone, no e-mail.';

create or replace function public.project_phones(target_project uuid)
returns table (
  id uuid,
  phone text
)
language plpgsql
stable
security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = 'QA401';
  end if;
  if not public.manages_project(target_project, auth.uid()) then
    raise exception 'not_staff' using errcode = 'QA420';
  end if;

  return query
  select pr.id, pr.phone
  from public.profiles pr
  where pr.phone is not null
    and exists (
      select 1
      from public.project_applications a
      where a.project_id = target_project
        and a.volunteer_id = pr.id
        and a.status in ('approved', 'attended', 'completed')
    );
end;
$$;

revoke all on function public.project_phones(uuid) from public, anon;
grant execute on function public.project_phones(uuid) to authenticated;

comment on function public.project_phones(uuid) is
  'Phones of the people whose application to this project is approved, attended or completed. For whoever manages the project; never e-mail.';

create or replace function public.managed_project_stats()
returns table (
  project_id uuid,
  access text,
  pending bigint,
  approved bigint,
  attended bigint,
  completed bigint,
  rejected bigint,
  pending_hours bigint
)
language plpgsql
stable
security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'not_authenticated' using errcode = 'QA401';
  end if;

  return query
  with led as (
    select m.organization_id
    from public.organization_members m
    join public.organizations o on o.id = m.organization_id
    where m.user_id = caller and m.role = 'head' and o.status = 'active'
  ),
  mine as (
    select p.id, 'organization'::text as access
    from public.projects p
    where p.organization_id in (select led.organization_id from led)
      or (p.organization_id is null and p.coordinator_id = caller)
    union
    select p.id, 'project'::text
    from public.project_coordinators c
    join public.projects p on p.id = c.project_id
    join public.organizations o on o.id = p.organization_id
    where c.user_id = caller
      and o.status = 'active'
      and not exists (select 1 from led where led.organization_id = p.organization_id)
  )
  select
    mine.id,
    mine.access,
    count(a.id) filter (where a.status = 'pending'),
    count(a.id) filter (where a.status = 'approved'),
    count(a.id) filter (where a.status = 'attended'),
    count(a.id) filter (where a.status = 'completed'),
    count(a.id) filter (where a.status = 'rejected'),
    (select count(*) from public.volunteer_hours h where h.project_id = mine.id and h.status = 'pending')
  from mine
  left join public.project_applications a on a.project_id = mine.id
  group by mine.id, mine.access;
end;
$$;

revoke all on function public.managed_project_stats() from public, anon;
grant execute on function public.managed_project_stats() to authenticated;

comment on function public.managed_project_stats() is
  'Application and pending-hours counts for every project the caller manages, across organizations, with the kind of access (organization or project).';

-- The coordinators of the given projects with names and avatars, only for the
-- projects the caller manages; other ids are silently left out.
create or replace function public.project_coordinators_of(project_ids uuid[])
returns table (
  project_id uuid,
  user_id uuid,
  full_name text,
  avatar_url text,
  assigned_at timestamptz
)
language sql
stable
security definer set search_path = ''
as $$
  select c.project_id, c.user_id, pr.full_name, pr.avatar_url, c.assigned_at
  from public.project_coordinators c
  join public.profiles pr on pr.id = c.user_id
  where c.project_id = any(coalesce(project_ids, '{}'))
    and public.manages_project(c.project_id, auth.uid())
  order by pr.full_name, c.user_id;
$$;

revoke all on function public.project_coordinators_of(uuid[]) from public, anon;
grant execute on function public.project_coordinators_of(uuid[]) to authenticated;

comment on function public.project_coordinators_of(uuid[]) is
  'Project coordinators of the given projects with names and avatars. Only projects the caller manages are answered.';
