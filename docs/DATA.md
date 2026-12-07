# Personal data: what is stored and who sees it

This is the technical companion of the `/privacy` page (a draft until a lawyer
has read it). Every rule below lives in the database, as row level security or
as `security definer` functions with an empty `search_path`; the screens only
show what the database returns.

## What is stored

| Data | Where | Written by |
| --- | --- | --- |
| Name, avatar, bio | `profiles.full_name`, `avatar_url`, `bio`; avatar files in the `avatars` bucket under the user's id | the person |
| Phone | `profiles.phone` | the person (sign-up, profile) |
| E-mail, password hash | `auth.users` (Supabase Auth) | the person |
| Public profile switch | `profiles.public_profile`, off by default | the person |
| Consent | `profiles.consent_at`, `consent_version` | `handle_new_user` at sign-up, `accept_consent()` later |
| Memberships | `organization_members` | the person (join, leave); `set_org_staff`, `remove_org_staff` for staff |
| Applications, check-ins | `project_applications` | the person (apply, cancel); staff through `set_application_status` and `check_in` |
| Hours, certificates, achievements | `volunteer_hours`, `certificates`, `volunteer_achievements` | staff through `set_hours`; the head through `correct_hours`; triggers |
| Hours corrections | `hours_corrections` (old and new hours, reason, who, when) | `correct_hours` only |

## Who sees what

| Who | Name and avatar | Phone | E-mail | Applications, attendance, hours |
| --- | --- | --- | --- | --- |
| The person | everything | yes | yes | all of their own |
| Staff of an organization (head, coordinator) | of its members and of people who applied to its projects (`organization_people`) | only while the person has an approved, attended or completed application in that organization (`organization_phones`) | never | inside that organization only |
| Other volunteers and visitors | only if the person turned on the public profile (`public_volunteer_profiles`) | never | never | public profile: confirmed hours and completed projects only |
| Platform admin | everyone (`admin_list_users`) | no | yes, in the user list and the team block | no (no policy lets the admin read applications or hours of people) |

Avatar files are readable by their owner through the storage API; the app shows
other people's avatars only through the URLs the functions above return.

## Consent

- Sign-up needs the checkbox; the policy version from `src/config/legal.ts`
  is sent with the sign-up and stored with the time by `handle_new_user`.
- `src/middleware.ts` sends a signed-in person whose `consent_version` differs
  from `legal.policyVersion` to `/consent` before any app page. Agreeing calls
  `accept_consent(version)`.
- To ask everyone again after the policy text changes, bump
  `legal.policyVersion`.

## Deleting

- A volunteer deletes their account in the profile: the app removes their
  avatar files, then `delete_my_account()` deletes the `auth.users` row, and
  every row that belongs to them goes with it (cascades). Projects they created
  while they were staff stay, with `coordinator_id` set to null.
- Staff and admins cannot delete themselves (`staff_cannot_delete_account`):
  a head or the admin removes them from the team first.
- The admin can delete volunteer accounts (`admin_delete_volunteer_user`), never staff.
- Organizations are never deleted, only hidden.

## Placeholders the owner still has to give

`src/config/legal.ts`: `operatorName`, `operatorContact`, `dataLocation`
(shown in square brackets on `/privacy`), and `reviewedByLawyer` (the draft
banner goes away when it is `true`).
