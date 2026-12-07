-- The volunteers of an organization, for its staff.
--
-- Error codes (SQLSTATE class QA, see 20261125090000 for the convention):
--
--   not_staff   QA420   the caller is not staff of this organization
--
-- Returns members with role volunteer: name, avatar, when they joined, the
-- number of events they attended and their confirmed hours, both counted
-- inside this organization only. No phone and no e-mail. total_count is the
-- number of rows matching the search, for paging.

create or replace function public.organization_volunteers(
  target_org uuid,
  search text default null,
  page_size integer default 50,
  page_offset integer default 0
)
returns table (
  id uuid,
  full_name text,
  avatar_url text,
  joined_at timestamptz,
  events_attended bigint,
  confirmed_hours numeric,
  total_count bigint
)
language plpgsql
stable
security definer set search_path = ''
as $$
declare
  pattern text;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = 'QA401';
  end if;
  if not public.is_org_staff(target_org, auth.uid()) then
    raise exception 'not_staff' using errcode = 'QA420';
  end if;

  pattern := nullif(trim(coalesce(search, '')), '');
  if pattern is not null then
    pattern := '%' || replace(replace(replace(pattern, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;

  return query
  select
    pr.id,
    pr.full_name,
    pr.avatar_url,
    m.joined_at,
    (
      select count(*)
      from public.project_applications a
      join public.projects p on p.id = a.project_id
      where a.volunteer_id = pr.id
        and p.organization_id = target_org
        and a.status in ('attended', 'completed')
    ),
    (
      select coalesce(sum(h.hours), 0)
      from public.volunteer_hours h
      join public.projects p on p.id = h.project_id
      where h.volunteer_id = pr.id
        and p.organization_id = target_org
        and h.status = 'confirmed'
    )::numeric,
    count(*) over ()
  from public.organization_members m
  join public.profiles pr on pr.id = m.user_id
  where m.organization_id = target_org
    and m.role = 'volunteer'
    and (pattern is null or pr.full_name ilike pattern)
  order by pr.full_name, pr.id
  limit least(greatest(coalesce(page_size, 50), 1), 200)
  offset greatest(coalesce(page_offset, 0), 0);
end;
$$;

revoke all on function public.organization_volunteers(uuid, text, integer, integer) from public, anon;
grant execute on function public.organization_volunteers(uuid, text, integer, integer) to authenticated;

comment on function public.organization_volunteers(uuid, text, integer, integer) is
  'Volunteer members of an organization with events attended and confirmed hours inside it. Staff of that organization only.';
