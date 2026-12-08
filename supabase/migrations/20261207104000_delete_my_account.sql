-- A volunteer deletes their own account.
--
-- Error codes (SQLSTATE class QA, see 20261125090000 for the convention):
--   not_authenticated             QA401
--   staff_cannot_delete_account   QA470   the caller is staff of an organization or not a volunteer account
--
-- Deleting the auth user cascades to everything that belongs to the person:
-- profile, memberships, applications (their places become free), hours,
-- certificates, achievements and hours corrections. The web app removes the
-- person's files in the avatars bucket with their own session first.

-- projects.coordinator_id used to cascade on delete, so deleting a former
-- coordinator (now a volunteer) would have deleted the projects they created
-- for their organization, with every application in them. The column becomes
-- nullable and is set to null instead; the project stays with its organization.
alter table public.projects alter column coordinator_id drop not null;
alter table public.projects drop constraint if exists projects_coordinator_id_fkey;
alter table public.projects
add constraint projects_coordinator_id_fkey
foreign key (coordinator_id) references public.profiles(id) on delete set null;

-- The owner guard lets coordinator_id become null (account deleted), nothing else.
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
    or (new.coordinator_id is distinct from old.coordinator_id and new.coordinator_id is not null)
  then
    raise exception 'project_owner_locked' using errcode = 'QA451',
      detail = 'organization_id and coordinator_id cannot change after insert';
  end if;
  return new;
end;
$$;

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'not_authenticated' using errcode = 'QA401';
  end if;

  if not exists (select 1 from public.profiles where id = caller and role = 'volunteer')
    or exists (
      select 1 from public.organization_members
      where user_id = caller and role in ('coordinator', 'head')
    )
  then
    raise exception 'staff_cannot_delete_account' using errcode = 'QA470';
  end if;

  delete from auth.users where id = caller;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

comment on function public.delete_my_account() is
  'Deletes the caller''s account and, by cascade, everything that belongs to them. Volunteer accounts without a staff membership only.';
