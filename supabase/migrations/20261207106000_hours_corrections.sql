-- Correcting confirmed hours.
--
-- Only the head of the project's organization corrects confirmed hours, with a
-- written reason; every correction is recorded in hours_corrections.
--
-- Error codes (SQLSTATE class QA, see 20261125090000 and 20261207091000):
--   not_authenticated       QA401
--   invalid_input           QA400   missing or negative hours
--   application_not_found   QA424   unknown id, or a project the caller does not manage
--   own_application         QA423   a head cannot correct their own hours
--   hours_out_of_range      QA442   above twice the project's hours
--   not_head                QA466   the caller is staff but not the head of the organization
--   reason_too_short        QA467   the reason has fewer than 5 characters
--   hours_not_confirmed     QA468   the application is not completed with confirmed hours

create table public.hours_corrections (
  id uuid primary key default gen_random_uuid(),
  volunteer_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  old_hours numeric(6, 2) not null,
  new_hours numeric(6, 2) not null,
  reason text not null,
  corrected_by uuid references public.profiles(id) on delete set null,
  corrected_at timestamptz not null default now(),
  constraint hours_corrections_reason_length check (char_length(trim(reason)) between 5 and 500),
  constraint hours_corrections_hours_range check (old_hours >= 0 and new_hours >= 0)
);

create index hours_corrections_project_idx on public.hours_corrections (project_id, corrected_at desc);
create index hours_corrections_volunteer_idx on public.hours_corrections (volunteer_id, corrected_at desc);

alter table public.hours_corrections enable row level security;

-- Staff of the project's organization and the volunteer concerned read it.
create policy "hours_corrections_read"
on public.hours_corrections
for select
to authenticated
using (volunteer_id = auth.uid() or public.manages_project(project_id));

-- Written only by public.correct_hours.
revoke all on table public.hours_corrections from anon, authenticated;
grant select on table public.hours_corrections to authenticated;

comment on table public.hours_corrections is
  'Every correction of confirmed hours: who, which project, old and new hours, the reason, who corrected and when. Written by correct_hours only.';

-- The certificate is issued when hours become confirmed, not again when a
-- head changes the amount of hours that are already confirmed (the PDF reads
-- the hours live).
create or replace function public.process_confirmed_hours()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  total_hours numeric;
  certificate_id uuid;
begin
  if new.status = 'confirmed' then
    new.confirmed_at := coalesce(new.confirmed_at, now());

    select coalesce(sum(hours), 0) into total_hours
    from public.volunteer_hours
    where volunteer_id = new.volunteer_id
      and status = 'confirmed'
      and id <> new.id;
    total_hours := total_hours + new.hours;

    insert into public.volunteer_achievements (volunteer_id, achievement_id)
    select new.volunteer_id, id
    from public.achievements
    where required_hours <= total_hours
    on conflict (volunteer_id, achievement_id) do nothing;

    if tg_op = 'INSERT' or old.status is distinct from 'confirmed' then
      certificate_id := gen_random_uuid();
      insert into public.certificates (id, volunteer_id, project_id, certificate_url)
      values (certificate_id, new.volunteer_id, new.project_id, '/api/certificates/' || certificate_id::text)
      on conflict (volunteer_id, project_id)
      do update set issued_at = now();
    end if;
  else
    new.confirmed_at := null;
  end if;
  return new;
end;
$$;

create or replace function public.correct_hours(application_id uuid, new_hours numeric, reason text)
returns numeric
language plpgsql
security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  application public.project_applications;
  project_row public.projects;
  hours_row public.volunteer_hours;
  cleaned text := trim(coalesce(reason, ''));
  total numeric;
begin
  if caller is null then
    raise exception 'not_authenticated' using errcode = 'QA401';
  end if;
  if application_id is null or new_hours is null or new_hours < 0 then
    raise exception 'invalid_input' using errcode = 'QA400';
  end if;

  select * into application from public.project_applications a where a.id = application_id for update;
  if application.id is null or not public.manages_project(application.project_id, caller) then
    raise exception 'application_not_found' using errcode = 'QA424';
  end if;

  select * into project_row from public.projects where id = application.project_id;
  if project_row.organization_id is null or not public.is_org_head(project_row.organization_id, caller) then
    raise exception 'not_head' using errcode = 'QA466';
  end if;
  if application.volunteer_id = caller then
    raise exception 'own_application' using errcode = 'QA423';
  end if;
  if char_length(cleaned) < 5 or char_length(cleaned) > 500 then
    raise exception 'reason_too_short' using errcode = 'QA467';
  end if;

  select * into hours_row
  from public.volunteer_hours
  where volunteer_id = application.volunteer_id and project_id = application.project_id
  for update;
  if application.status <> 'completed' or hours_row.id is null or hours_row.status <> 'confirmed' then
    raise exception 'hours_not_confirmed' using errcode = 'QA468';
  end if;
  if new_hours > project_row.volunteer_hours * 2 then
    raise exception 'hours_out_of_range' using errcode = 'QA442',
      detail = format('hours must be at most %s', project_row.volunteer_hours * 2);
  end if;

  if new_hours > 0 then
    -- The certificate stays; achievements follow the new total below.
    update public.volunteer_hours set hours = new_hours, confirmed_by = caller where id = hours_row.id;
  else
    -- Cancelled: the hours are rejected, the application goes back to
    -- attended and the certificate is removed.
    update public.volunteer_hours set status = 'rejected', confirmed_by = caller where id = hours_row.id;
    update public.project_applications set status = 'attended' where id = application.id;
    delete from public.certificates
    where volunteer_id = application.volunteer_id and project_id = application.project_id;
  end if;

  -- Achievements the new total no longer reaches go away.
  select coalesce(sum(h.hours), 0) into total
  from public.volunteer_hours h
  where h.volunteer_id = application.volunteer_id and h.status = 'confirmed';

  delete from public.volunteer_achievements va
  using public.achievements a
  where va.achievement_id = a.id
    and va.volunteer_id = application.volunteer_id
    and a.required_hours > total;

  insert into public.hours_corrections (volunteer_id, project_id, old_hours, new_hours, reason, corrected_by)
  values (application.volunteer_id, application.project_id, hours_row.hours, new_hours, cleaned, caller);

  return total;
end;
$$;

revoke all on function public.correct_hours(uuid, numeric, text) from public, anon;
grant execute on function public.correct_hours(uuid, numeric, text) to authenticated;

comment on function public.correct_hours(uuid, numeric, text) is
  'The head of the project''s organization corrects confirmed hours (0 cancels them: hours rejected, application back to attended, certificate removed). Recorded in hours_corrections. Returns the volunteer''s new confirmed total.';
