-- Consent to data processing.
--
-- The moment and the version of the privacy policy someone agreed to. Clients
-- never write the columns directly (they are not in the update grant of
-- profiles): sign-up stores them from the sign-up metadata, and
-- public.accept_consent() stores them for people who signed up earlier or
-- when the policy version changes.
--
-- Error codes (SQLSTATE class QA, see 20261125090000 for the convention):
--   not_authenticated   QA401
--   invalid_input       QA400   empty version

alter table public.profiles
add column consent_at timestamptz,
add column consent_version text;

alter table public.profiles
add constraint profiles_consent_version_length check (consent_version is null or char_length(consent_version) between 1 and 40);

comment on column public.profiles.consent_at is 'When the person last agreed to the privacy policy. Written by handle_new_user and accept_consent only.';
comment on column public.profiles.consent_version is 'Version (a date) of the privacy policy the person agreed to. Written by handle_new_user and accept_consent only.';

create or replace function public.accept_consent(version text)
returns timestamptz
language plpgsql
security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  cleaned text := nullif(trim(coalesce(version, '')), '');
  stored timestamptz;
begin
  if caller is null then
    raise exception 'not_authenticated' using errcode = 'QA401';
  end if;
  if cleaned is null or char_length(cleaned) > 40 then
    raise exception 'invalid_input' using errcode = 'QA400';
  end if;

  update public.profiles
  set consent_at = now(), consent_version = cleaned
  where id = caller
  returning consent_at into stored;
  return stored;
end;
$$;

revoke all on function public.accept_consent(text) from public, anon;
grant execute on function public.accept_consent(text) to authenticated;

comment on function public.accept_consent(text) is
  'Stores now() and the given policy version as the caller''s consent.';

-- Sign-up: the version travels in the metadata (consent_version). A sign-up
-- without it still creates the profile, with no consent; the web app then
-- sends the person to /consent before anything else.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  version text := nullif(trim(coalesce(new.raw_user_meta_data ->> 'consent_version', '')), '');
begin
  if version is not null and char_length(version) > 40 then
    version := null;
  end if;

  insert into public.profiles (id, role, full_name, phone, consent_at, consent_version)
  values (
    new.id,
    'volunteer'::public.user_role,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    nullif(trim(new.raw_user_meta_data ->> 'phone'), ''),
    case when version is null then null else now() end,
    version
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

comment on function public.handle_new_user() is
  'Creates a volunteer profile at sign-up, with the consent version from the sign-up metadata when present. Any role in the metadata is ignored.';
