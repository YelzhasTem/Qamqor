-- Read models for the staff screens: per-project counts and organization
-- totals, computed in the database so the screens never page through raw
-- rows. Staff of the organization only (not_staff, QA420, otherwise).

create or replace function public.organization_project_stats(target_org uuid)
returns table (
  project_id uuid,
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
begin
  if not public.is_org_staff(target_org, auth.uid()) then
    raise exception 'not_staff' using errcode = 'QA420';
  end if;

  return query
  select
    p.id,
    count(a.id) filter (where a.status = 'pending'),
    count(a.id) filter (where a.status = 'approved'),
    count(a.id) filter (where a.status = 'attended'),
    count(a.id) filter (where a.status = 'completed'),
    count(a.id) filter (where a.status = 'rejected'),
    (select count(*) from public.volunteer_hours h where h.project_id = p.id and h.status = 'pending')
  from public.projects p
  left join public.project_applications a on a.project_id = p.id
  where p.organization_id = target_org
  group by p.id;
end;
$$;

create or replace function public.organization_summary(target_org uuid)
returns table (
  volunteers bigint,
  events_held bigint,
  confirmed_hours numeric
)
language plpgsql
stable
security definer set search_path = ''
as $$
begin
  if not public.is_org_staff(target_org, auth.uid()) then
    raise exception 'not_staff' using errcode = 'QA420';
  end if;

  return query
  select
    (select count(*) from public.organization_members m where m.organization_id = target_org and m.role = 'volunteer'),
    (
      select count(*) from public.projects p
      where p.organization_id = target_org
        and (p.status = 'completed' or (p.status = 'published' and p.end_date < now()))
    ),
    (
      select coalesce(sum(h.hours), 0)::numeric
      from public.volunteer_hours h
      join public.projects p on p.id = h.project_id
      where p.organization_id = target_org and h.status = 'confirmed'
    );
end;
$$;

revoke all on function public.organization_project_stats(uuid) from public, anon;
revoke all on function public.organization_summary(uuid) from public, anon;
grant execute on function public.organization_project_stats(uuid) to authenticated;
grant execute on function public.organization_summary(uuid) to authenticated;

comment on function public.organization_project_stats(uuid) is
  'Application counts by status and pending hours per project of an organization. Staff of that organization only.';
comment on function public.organization_summary(uuid) is
  'Volunteer members, events held and confirmed hours of an organization. Staff of that organization only.';
