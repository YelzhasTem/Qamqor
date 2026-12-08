-- Names and the public profile.
--
-- A person's name and avatar are visible to the person; to the staff of an
-- organization, for its members and for applicants to its projects; to the
-- platform admin; and to everyone only when the volunteer has turned on a
-- public profile (off by default).
--
-- Error codes (SQLSTATE class QA, see 20261125090000 for the convention):
--   not_staff   QA420   the caller is not staff of this organization

-- a) The switch ------------------------------------------------------------------

alter table public.profiles
add column public_profile boolean not null default false;

comment on column public.profiles.public_profile is
  'When true, the volunteer''s name, avatar, bio, hours and completed projects are readable by everyone at /volunteers/[id]. Off by default; only the owner changes it.';

-- The owner changes it through the existing profiles_update_own policy.
grant update (public_profile) on public.profiles to authenticated;

create or replace function public.has_public_profile(target_user uuid)
returns boolean
language sql
stable
security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = target_user and public_profile);
$$;

revoke all on function public.has_public_profile(uuid) from public;
grant execute on function public.has_public_profile(uuid) to anon, authenticated;

-- b) Public read models: public volunteers only, plus the owner's own row -------

drop view if exists public.public_volunteer_profiles;
create view public.public_volunteer_profiles
with (security_invoker = false, security_barrier = true)
as
select
  p.id,
  p.full_name,
  p.avatar_url,
  p.bio,
  p.created_at,
  p.public_profile,
  coalesce((
    select sum(vh.hours)
    from public.volunteer_hours vh
    where vh.volunteer_id = p.id and vh.status = 'confirmed'
  ), 0)::numeric(10, 2) as confirmed_hours,
  coalesce((
    select count(distinct pa.project_id)
    from public.project_applications pa
    where pa.volunteer_id = p.id and pa.status = 'completed'
  ), 0)::bigint as completed_projects
from public.profiles p
where p.role = 'volunteer'
  and (p.public_profile or p.id = auth.uid());

drop view if exists public.public_volunteer_projects;
create view public.public_volunteer_projects
with (security_invoker = false, security_barrier = true)
as
select
  pa.volunteer_id,
  p.id as project_id,
  p.title,
  p.cover_url,
  p.category,
  p.city,
  p.start_date,
  p.end_date,
  coalesce(vh.hours, p.volunteer_hours)::numeric(8, 2) as hours
from public.project_applications pa
join public.profiles pr on pr.id = pa.volunteer_id
join public.projects p on p.id = pa.project_id
left join public.volunteer_hours vh
  on vh.project_id = p.id
  and vh.volunteer_id = pa.volunteer_id
  and vh.status = 'confirmed'
where pa.status = 'completed'
  and p.status = 'completed'
  and pr.role = 'volunteer'
  and (pr.public_profile or pr.id = auth.uid());

grant select on public.public_volunteer_profiles, public.public_volunteer_projects to anon, authenticated;

comment on view public.public_volunteer_profiles is
  'Volunteers with a public profile (and the caller''s own row): name, avatar, bio and confirmed activity. No phone, e-mail or role.';
comment on view public.public_volunteer_projects is
  'Completed projects of volunteers with a public profile (and the caller''s own).';

-- Awarded achievements: the owner, and everyone for a public profile.
drop policy if exists "volunteer_achievements_public_read" on public.volunteer_achievements;
create policy "volunteer_achievements_read"
on public.volunteer_achievements
for select
to anon, authenticated
using (volunteer_id = auth.uid() or public.has_public_profile(volunteer_id));

-- c) public_profiles is gone ----------------------------------------------------

drop view if exists public.public_profiles;

-- Avatars: the files of the public bucket stay reachable by their (random)
-- URL, but the bucket can no longer be listed: only the owner lists their own
-- folder (needed to remove the files when the account is deleted).
drop policy if exists "public_read_avatars" on storage.objects;
create policy "users_read_own_avatars" on storage.objects for select to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- d) Names for staff -------------------------------------------------------------

-- Name, avatar and total confirmed hours on the platform of the given people,
-- only for those who are members of the organization (any role) or have an
-- application to one of its projects. Everyone else is left out silently.
create or replace function public.organization_people(target_org uuid, person_ids uuid[])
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
  if not public.is_org_staff(target_org, auth.uid()) then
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
  where pr.id = any(coalesce(person_ids, '{}'))
    and (
      exists (
        select 1 from public.organization_members m
        where m.organization_id = target_org and m.user_id = pr.id
      )
      or exists (
        select 1 from public.project_applications a
        join public.projects p on p.id = a.project_id
        where a.volunteer_id = pr.id and p.organization_id = target_org
      )
    );
end;
$$;

revoke all on function public.organization_people(uuid, uuid[]) from public, anon;
grant execute on function public.organization_people(uuid, uuid[]) to authenticated;

comment on function public.organization_people(uuid, uuid[]) is
  'Names, avatars and platform confirmed hours of members of an organization and of applicants to its projects. Staff of that organization only. No phone, no e-mail.';
