-- Phone numbers for staff.
--
-- Staff see a volunteer's phone only while that volunteer has an approved,
-- attended or completed application to a project of their organization.
-- profiles stays readable by its owner only; this function is the one way in.
-- E-mail is never returned by any staff function.
--
-- Error codes (SQLSTATE class QA, see 20261125090000 for the convention):
--   not_authenticated   QA401
--   not_staff           QA420   the caller is not staff of this organization

create or replace function public.organization_phones(target_org uuid, person_ids uuid[])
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
  if not public.is_org_staff(target_org, auth.uid()) then
    raise exception 'not_staff' using errcode = 'QA420';
  end if;

  return query
  select pr.id, pr.phone
  from public.profiles pr
  where pr.id = any(coalesce(person_ids, '{}'))
    and pr.phone is not null
    and exists (
      select 1
      from public.project_applications a
      join public.projects p on p.id = a.project_id
      where a.volunteer_id = pr.id
        and p.organization_id = target_org
        and a.status in ('approved', 'attended', 'completed')
    );
end;
$$;

revoke all on function public.organization_phones(uuid, uuid[]) from public, anon;
grant execute on function public.organization_phones(uuid, uuid[]) to authenticated;

comment on function public.organization_phones(uuid, uuid[]) is
  'Phone numbers of the given people who have an approved, attended or completed application to a project of the organization. Staff of that organization only.';
