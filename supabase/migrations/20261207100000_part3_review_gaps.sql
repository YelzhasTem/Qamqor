-- Gaps found in the Part 3 review.
--
-- a) Staff never delete applications; a volunteer cancels (deletes) only their
--    own pending or approved application to a project that has not ended.
-- b) set_application_status: decisions only while the project is open; the
--    manual mark and its undo on published or completed projects from the
--    Almaty start day.
-- c) project-covers storage policies use the staff membership.
-- d) profiles.role coordinator gives no right anywhere: is_coordinator() goes.
--
-- Error codes are listed in 20261125090000 and 20261207091000.

-- Helpers ----------------------------------------------------------------------

-- True when the user is a coordinator or head of any active organization.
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
      and m.role in ('coordinator', 'head')
      and o.status = 'active'
  );
$$;

revoke all on function public.is_staff_anywhere(uuid) from public, anon;
grant execute on function public.is_staff_anywhere(uuid) to authenticated;

comment on function public.is_staff_anywhere(uuid) is
  'True when the user is a coordinator or head of an active organization.';

-- True when the account is a plain volunteer account (profiles.role volunteer).
create or replace function public.is_volunteer_account(target_user uuid default auth.uid())
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = target_user and role = 'volunteer');
$$;

revoke all on function public.is_volunteer_account(uuid) from public, anon;
grant execute on function public.is_volunteer_account(uuid) to authenticated;

-- True when the project exists and its end is still ahead. Security definer so
-- that the answer does not depend on whether the caller can read the project.
create or replace function public.project_not_ended(target_project uuid)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (select 1 from public.projects where id = target_project and end_date > now());
$$;

revoke all on function public.project_not_ended(uuid) from public, anon;
grant execute on function public.project_not_ended(uuid) to authenticated;

-- a) Deleting applications -----------------------------------------------------

drop policy if exists "coordinators_delete_applications" on public.project_applications;
drop policy if exists "volunteers_cancel_applications" on public.project_applications;

-- After the end an approved application stays as the record of a no-show.
create policy "volunteers_cancel_applications"
on public.project_applications
for delete
to authenticated
using (
  volunteer_id = auth.uid()
  and status in ('pending', 'approved')
  and public.project_not_ended(project_id)
);

-- The insert policy no longer reads profiles.role through is_coordinator():
-- the same rule (only volunteer accounts apply) through is_volunteer_account().
drop policy if exists "volunteers_apply" on public.project_applications;
create policy "volunteers_apply"
on public.project_applications
for insert
to authenticated
with check (volunteer_id = auth.uid() and public.is_volunteer_account());

-- b) set_application_status ----------------------------------------------------

-- The manual mark (approved -> attended) and its undo (attended -> approved):
-- published or completed project, from the Almaty day it starts. The QR
-- check-in keeps public.assert_checkin_open (published only).
create or replace function public.assert_mark_open(project_row public.projects)
returns void
language plpgsql
stable
security definer set search_path = ''
as $$
begin
  if project_row.status not in ('published', 'completed') then
    raise exception 'checkin_closed' using errcode = 'QA432';
  end if;
  if (now() at time zone 'Asia/Almaty')::date < (project_row.start_date at time zone 'Asia/Almaty')::date then
    raise exception 'checkin_too_early' using errcode = 'QA431';
  end if;
end;
$$;

revoke all on function public.assert_mark_open(public.projects) from public, anon, authenticated;

create or replace function public.set_application_status(
  application_ids uuid[],
  new_status public.application_status
)
returns integer
language plpgsql
security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  ids uuid[];
  target_project uuid;
  project_row public.projects;
  row_count integer;
  project_count integer;
  taken integer;
  adding integer;
  item record;
  has_decision boolean := false;
  has_mark boolean := false;
begin
  if caller is null then
    raise exception 'not_authenticated' using errcode = 'QA401';
  end if;

  select coalesce(array_agg(distinct id), '{}') into ids from unnest(application_ids) as id where id is not null;
  if cardinality(ids) = 0 or new_status is null then
    raise exception 'invalid_input' using errcode = 'QA400';
  end if;

  select count(*), count(distinct project_id), min(project_id::text)::uuid
  into row_count, project_count, target_project
  from public.project_applications
  where id = any(ids);

  if row_count <> cardinality(ids) then
    raise exception 'application_not_found' using errcode = 'QA424';
  end if;
  if project_count > 1 then
    raise exception 'mixed_projects' using errcode = 'QA422';
  end if;
  if not public.manages_project(target_project, caller) then
    raise exception 'application_not_found' using errcode = 'QA424';
  end if;

  select * into project_row from public.projects where id = target_project for update;

  for item in
    select a.id, a.status, a.volunteer_id
    from public.project_applications a
    where a.id = any(ids)
    for update
  loop
    if item.volunteer_id = caller then
      raise exception 'own_application' using errcode = 'QA423';
    end if;
    if (item.status = 'pending' and new_status in ('approved', 'rejected'))
      or (item.status = 'approved' and new_status = 'rejected')
      or (item.status = 'rejected' and new_status = 'approved')
    then
      has_decision := true;
    elsif (item.status = 'approved' and new_status = 'attended')
      or (item.status = 'attended' and new_status = 'approved')
    then
      has_mark := true;
    else
      raise exception 'invalid_transition' using errcode = 'QA421',
        detail = format('%s -> %s', item.status, new_status);
    end if;
  end loop;

  -- Decisions (approve, reject) only while the project is published and has
  -- not ended.
  if has_decision and (project_row.status <> 'published' or project_row.end_date <= now()) then
    raise exception 'project_not_open' using errcode = 'QA409';
  end if;
  if has_mark then
    perform public.assert_mark_open(project_row);
  end if;

  if new_status = 'approved' then
    select count(*) into taken
    from public.project_applications
    where project_id = target_project and status in ('approved', 'attended', 'completed');
    select count(*) into adding
    from public.project_applications
    where id = any(ids) and status in ('pending', 'rejected');
    if taken + adding > project_row.required_volunteers then
      raise exception 'project_full' using errcode = 'QA410';
    end if;
  end if;

  update public.project_applications
  set status = new_status
  where id = any(ids);

  return cardinality(ids);
end;
$$;

revoke all on function public.set_application_status(uuid[], public.application_status) from public, anon;
grant execute on function public.set_application_status(uuid[], public.application_status) to authenticated;

-- c) Storage: project covers ---------------------------------------------------

drop policy if exists "coordinators_upload_project_covers" on storage.objects;
drop policy if exists "coordinators_update_project_covers" on storage.objects;
drop policy if exists "coordinators_delete_project_covers" on storage.objects;

create policy "staff_upload_project_covers" on storage.objects for insert to authenticated
with check (bucket_id = 'project-covers' and (storage.foldername(name))[1] = auth.uid()::text and public.is_staff_anywhere());
create policy "staff_update_project_covers" on storage.objects for update to authenticated
using (bucket_id = 'project-covers' and owner_id = auth.uid()::text and public.is_staff_anywhere())
with check (bucket_id = 'project-covers' and owner_id = auth.uid()::text and public.is_staff_anywhere());
create policy "staff_delete_project_covers" on storage.objects for delete to authenticated
using (bucket_id = 'project-covers' and owner_id = auth.uid()::text and public.is_staff_anywhere());

-- d) is_coordinator ------------------------------------------------------------

-- No policy, view or function uses it any more.
drop function if exists public.is_coordinator(uuid);
