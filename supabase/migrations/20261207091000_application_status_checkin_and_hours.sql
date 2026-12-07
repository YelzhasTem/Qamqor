-- Application status, check-in and hours move behind security definer
-- functions that check the organization, the allowed moves and the capacity.
--
-- After this migration no client role updates project_applications or writes
-- volunteer_hours directly:
--   set_application_status  bulk status changes (approve, reject, mark, undo)
--   check_in / checkin_preview  the QR code, by scanner or by link
--   set_hours               confirm or reject the hours of a whole event
--
-- Error codes (SQLSTATE class QA, see 20261125090000 for the convention):
--
--   invalid_input            QA400   missing ids, unknown decision, mismatched arrays
--   application_not_found    QA424   an id does not exist or belongs to a project the caller does not manage
--   invalid_transition       QA421   this status move is not allowed
--   mixed_projects           QA422   the ids belong to more than one project
--   own_application          QA423   staff cannot decide on their own application
--   project_full             QA410   approving would exceed required_volunteers
--   checkin_not_found        QA430   unknown code, or a code of another organization (same answer)
--   checkin_too_early        QA431   before the Almaty calendar day the project starts
--   checkin_closed           QA432   project cancelled or completed
--   hours_not_offered        QA440   projects.volunteer_hours is zero
--   hours_already_confirmed  QA441   confirmed hours cannot change in this version
--   hours_out_of_range       QA442   hours must be above zero and at most twice the project's hours
--   hours_not_allowed        QA443   the application is not attended or completed

-- Check-in columns ------------------------------------------------------------

alter table public.project_applications
add column checked_in_at timestamptz,
add column checked_in_by uuid references public.profiles(id) on delete set null;

comment on column public.project_applications.checked_in_at is
  'When the application became attended. Set and cleared by trigger only.';
comment on column public.project_applications.checked_in_by is
  'Who marked the volunteer as attended (null when done by the service role). Set by trigger only.';

-- The Part 2 guard keeps its job (pending on insert, check-in code on
-- approval) and now also owns the check-in columns.
create or replace function public.guard_application_row()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.status := 'pending';
    new.checkin_code := null;
    new.checked_in_at := null;
    new.checked_in_by := null;
    return new;
  end if;

  -- Nobody writes these columns directly, not even with the service role.
  new.checkin_code := old.checkin_code;
  new.checked_in_at := old.checked_in_at;
  new.checked_in_by := old.checked_in_by;

  if new.status = 'approved' then
    if new.checkin_code is null then
      new.checkin_code := public.new_checkin_code();
    end if;
    new.checked_in_at := null;
    new.checked_in_by := null;
  elsif new.status = 'attended' then
    if old.status is distinct from 'attended' and old.status is distinct from 'completed' then
      new.checked_in_at := now();
      new.checked_in_by := auth.uid();
    end if;
  elsif new.status = 'completed' then
    -- Kept as they were.
    null;
  else
    -- pending or rejected
    new.checkin_code := null;
    new.checked_in_at := null;
    new.checked_in_by := null;
  end if;

  return new;
end;
$$;

-- Pending hours appear when an application becomes attended (project offers
-- hours), and unconfirmed hours go away when the mark is undone.
create or replace function public.sync_hours_with_attendance()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  offered numeric;
begin
  if new.status = 'attended' and old.status not in ('attended', 'completed') then
    select volunteer_hours into offered from public.projects where id = new.project_id;
    if coalesce(offered, 0) > 0 then
      insert into public.volunteer_hours (volunteer_id, project_id, hours, status)
      values (new.volunteer_id, new.project_id, offered, 'pending')
      on conflict (volunteer_id, project_id) do nothing;
    end if;
  elsif old.status = 'attended' and new.status in ('approved', 'pending', 'rejected') then
    if exists (
      select 1 from public.volunteer_hours
      where volunteer_id = new.volunteer_id and project_id = new.project_id and status = 'confirmed'
    ) then
      raise exception 'hours_already_confirmed' using errcode = 'QA441';
    end if;
    delete from public.volunteer_hours
    where volunteer_id = new.volunteer_id and project_id = new.project_id and status <> 'confirmed';
  end if;
  return new;
end;
$$;

revoke all on function public.sync_hours_with_attendance() from public, anon, authenticated;

create trigger applications_sync_hours
after update of status on public.project_applications
for each row
when (old.status is distinct from new.status)
execute function public.sync_hours_with_attendance();

-- Check-in rules shared by set_application_status (manual mark) and check_in.
create or replace function public.assert_checkin_open(project_row public.projects)
returns void
language plpgsql
stable
security definer set search_path = ''
as $$
begin
  if project_row.status <> 'published' then
    raise exception 'checkin_closed' using errcode = 'QA432';
  end if;
  if (now() at time zone 'Asia/Almaty')::date < (project_row.start_date at time zone 'Asia/Almaty')::date then
    raise exception 'checkin_too_early' using errcode = 'QA431';
  end if;
end;
$$;

revoke all on function public.assert_checkin_open(public.projects) from public, anon, authenticated;

-- d) Application status ---------------------------------------------------------

-- No client role updates applications directly any more.
revoke update on table public.project_applications from anon, authenticated;
drop policy if exists "coordinators_update_applications" on public.project_applications;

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
    -- Same answer as an unknown id: nothing about other organizations leaks.
    raise exception 'application_not_found' using errcode = 'QA424';
  end if;

  -- Serialises approvals of one project, so capacity cannot be overrun.
  select * into project_row from public.projects where id = target_project for update;

  -- Lock the rows and check every move before changing anything.
  for item in
    select a.id, a.status, a.volunteer_id
    from public.project_applications a
    where a.id = any(ids)
    for update
  loop
    if item.volunteer_id = caller then
      raise exception 'own_application' using errcode = 'QA423';
    end if;
    if not (
      (item.status = 'pending' and new_status in ('approved', 'rejected'))
      or (item.status = 'approved' and new_status in ('rejected', 'attended'))
      or (item.status = 'rejected' and new_status = 'approved')
      or (item.status = 'attended' and new_status = 'approved')
    ) then
      raise exception 'invalid_transition' using errcode = 'QA421',
        detail = format('%s -> %s', item.status, new_status);
    end if;
  end loop;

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
  elsif new_status = 'attended' then
    perform public.assert_checkin_open(project_row);
  end if;

  -- The undo (attended -> approved) is refused by the hours trigger once the
  -- volunteer's hours for this project are confirmed; the whole call rolls back.
  update public.project_applications
  set status = new_status
  where id = any(ids);

  return cardinality(ids);
end;
$$;

revoke all on function public.set_application_status(uuid[], public.application_status) from public, anon;
grant execute on function public.set_application_status(uuid[], public.application_status) to authenticated;

comment on function public.set_application_status(uuid[], public.application_status) is
  'Changes the status of applications of one project managed by the caller, all or nothing. Returns the number changed.';

-- e) Check-in ------------------------------------------------------------------

-- What the scanner, the /checkin page and the attendance list show. outcome:
--   checked_in          check_in just marked the volunteer
--   already_checked_in  attended or completed before this call
--   ready               (preview) approved and can be checked in now
--   too_early           (preview) before the Almaty day the project starts
--   closed              (preview) project cancelled or completed
create type public.checkin_result as (
  outcome text,
  application_id uuid,
  application_status public.application_status,
  volunteer_id uuid,
  volunteer_name text,
  volunteer_avatar_url text,
  project_id uuid,
  project_title text,
  project_status public.project_status,
  start_date timestamptz,
  end_date timestamptz,
  address text,
  checked_in_at timestamptz
);

-- Finds the application behind a code for staff of its organization only.
-- An unknown code and a code of another organization raise the same error.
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
  join public.projects p on p.id = a.project_id
  where a.checkin_code = trim(code)
    and p.organization_id is not null
    and public.is_org_staff(p.organization_id, caller);

  if application.id is null then
    raise exception 'checkin_not_found' using errcode = 'QA430';
  end if;
  return application;
end;
$$;

revoke all on function public.find_checkin_application(text, uuid) from public, anon, authenticated;

create or replace function public.checkin_result_for(application_id uuid, outcome text)
returns public.checkin_result
language sql
stable
security definer set search_path = ''
as $$
  select
    outcome,
    a.id,
    a.status,
    a.volunteer_id,
    pr.full_name,
    pr.avatar_url,
    p.id,
    p.title,
    p.status,
    p.start_date,
    p.end_date,
    p.address,
    a.checked_in_at
  from public.project_applications a
  join public.projects p on p.id = a.project_id
  join public.profiles pr on pr.id = a.volunteer_id
  where a.id = application_id;
$$;

revoke all on function public.checkin_result_for(uuid, text) from public, anon, authenticated;

create or replace function public.checkin_preview(code text)
returns public.checkin_result
language plpgsql
stable
security definer set search_path = ''
as $$
declare
  application public.project_applications;
  project_row public.projects;
  outcome text;
begin
  application := public.find_checkin_application(code, auth.uid());
  select * into project_row from public.projects where id = application.project_id;

  if application.status in ('attended', 'completed') then
    outcome := 'already_checked_in';
  elsif project_row.status <> 'published' then
    outcome := 'closed';
  elsif (now() at time zone 'Asia/Almaty')::date < (project_row.start_date at time zone 'Asia/Almaty')::date then
    outcome := 'too_early';
  else
    outcome := 'ready';
  end if;
  return public.checkin_result_for(application.id, outcome);
end;
$$;

create or replace function public.check_in(code text)
returns public.checkin_result
language plpgsql
security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  application public.project_applications;
  project_row public.projects;
begin
  application := public.find_checkin_application(code, caller);

  if application.volunteer_id = caller then
    raise exception 'own_application' using errcode = 'QA423';
  end if;

  -- Lock the application so two scanners at the door cannot both check it in.
  select * into application from public.project_applications where id = application.id for update;

  if application.status in ('attended', 'completed') then
    return public.checkin_result_for(application.id, 'already_checked_in');
  end if;

  select * into project_row from public.projects where id = application.project_id;
  perform public.assert_checkin_open(project_row);

  update public.project_applications set status = 'attended' where id = application.id;
  return public.checkin_result_for(application.id, 'checked_in');
end;
$$;

revoke all on function public.checkin_preview(text) from public, anon;
revoke all on function public.check_in(text) from public, anon;
grant execute on function public.checkin_preview(text) to authenticated;
grant execute on function public.check_in(text) to authenticated;

comment on function public.check_in(text) is
  'Checks in the volunteer behind a QR code (approved -> attended). Staff of the project''s organization only.';
comment on function public.checkin_preview(text) is
  'What check_in would show for a code, without changing anything. Same access rule as check_in.';

-- f) Hours ---------------------------------------------------------------------

-- No client role writes hours directly any more.
revoke insert, update, delete on table public.volunteer_hours from anon, authenticated;
drop policy if exists "coordinators_add_hours" on public.volunteer_hours;
drop policy if exists "coordinators_update_hours" on public.volunteer_hours;

-- decision: 'confirm' or 'reject'. hours_values is optional and parallel to
-- application_ids; a null entry (or no array) means the pending value.
create or replace function public.set_hours(
  application_ids uuid[],
  decision text,
  hours_values numeric[] default null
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
  item record;
  existing public.volunteer_hours;
  amount numeric;
  idx integer;
begin
  if caller is null then
    raise exception 'not_authenticated' using errcode = 'QA401';
  end if;
  if decision is null or decision not in ('confirm', 'reject') then
    raise exception 'invalid_input' using errcode = 'QA400';
  end if;
  if application_ids is null or cardinality(application_ids) = 0
    or array_position(application_ids, null) is not null
    or (select count(distinct id) from unnest(application_ids) as id) <> cardinality(application_ids)
    or (hours_values is not null and cardinality(hours_values) <> cardinality(application_ids))
  then
    raise exception 'invalid_input' using errcode = 'QA400';
  end if;
  ids := application_ids;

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
  if coalesce(project_row.volunteer_hours, 0) <= 0 then
    raise exception 'hours_not_offered' using errcode = 'QA440';
  end if;

  for item in
    select a.id, a.status, a.volunteer_id
    from public.project_applications a
    where a.id = any(ids)
    for update
  loop
    if item.volunteer_id = caller then
      raise exception 'own_application' using errcode = 'QA423';
    end if;
    if item.status not in ('attended', 'completed') then
      raise exception 'hours_not_allowed' using errcode = 'QA443';
    end if;

    select * into existing
    from public.volunteer_hours
    where volunteer_id = item.volunteer_id and project_id = target_project
    for update;
    if existing.status = 'confirmed' then
      raise exception 'hours_already_confirmed' using errcode = 'QA441';
    end if;

    idx := array_position(ids, item.id);
    amount := coalesce(hours_values[idx], existing.hours, project_row.volunteer_hours);

    if decision = 'confirm' then
      if amount <= 0 or amount > project_row.volunteer_hours * 2 then
        raise exception 'hours_out_of_range' using errcode = 'QA442',
          detail = format('hours must be above 0 and at most %s', project_row.volunteer_hours * 2);
      end if;
      -- process_confirmed_hours awards achievements and issues the certificate.
      insert into public.volunteer_hours (volunteer_id, project_id, hours, status, confirmed_by)
      values (item.volunteer_id, target_project, amount, 'confirmed', caller)
      on conflict (volunteer_id, project_id)
      do update set hours = excluded.hours, status = 'confirmed', confirmed_by = caller;

      update public.project_applications set status = 'completed'
      where id = item.id and status <> 'completed';
    else
      insert into public.volunteer_hours (volunteer_id, project_id, hours, status, confirmed_by)
      values (item.volunteer_id, target_project, coalesce(existing.hours, project_row.volunteer_hours), 'rejected', caller)
      on conflict (volunteer_id, project_id)
      do update set status = 'rejected', confirmed_by = caller;
    end if;
  end loop;

  return cardinality(ids);
end;
$$;

revoke all on function public.set_hours(uuid[], text, numeric[]) from public, anon;
grant execute on function public.set_hours(uuid[], text, numeric[]) to authenticated;

comment on function public.set_hours(uuid[], text, numeric[]) is
  'Confirms or rejects the hours of attended or completed applications of one project managed by the caller, all or nothing.';
