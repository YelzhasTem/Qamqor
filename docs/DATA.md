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
| Memberships | `organization_members` (roles `volunteer` and `head`; the team role `coordinator` is retired and cannot be stored) | the person (join, leave); the platform admin through `set_org_staff`, `remove_org_staff` for organization coordinators |
| Project coordinators | `project_coordinators` (project, person, who assigned, when) | an organization coordinator through `assign_project_coordinator`, `unassign_project_coordinator`; removed with the membership, and when the person is appointed organization coordinator |
| Applications, check-ins | `project_applications` | the person (apply, cancel); whoever manages the project through `set_application_status` and `check_in` |
| Hours, certificates, achievements | `volunteer_hours`, `certificates`, `volunteer_achievements` | whoever manages the project through `set_hours`; an organization coordinator through `correct_hours`; triggers |
| Hours corrections | `hours_corrections` (old and new hours, reason, who, when) | `correct_hours` only |

## Who sees what

Three roles work with other people's data. An **organization coordinator** is
the database role `head` in `organization_members` (`is_org_staff`). A
**project coordinator** is a volunteer with a row in `project_coordinators`
for one project. `project_access(project)` answers `organization`, `project`
or nothing for the caller, and `manages_project` is true for the first two.

| Who | Name and avatar | Phone | E-mail | Applications, attendance, hours |
| --- | --- | --- | --- | --- |
| The person | everything | yes | yes | all of their own |
| Organization coordinator | of the organization's members and of people who applied to its projects (`organization_people`, `organization_volunteers`) | only while the person has an approved, attended or completed application in that organization (`organization_phones`) | never | every project of that organization; corrects confirmed hours with a reason (`correct_hours`) |
| Project coordinator | of people who applied to the assigned project (`project_people`); no list of the organization's volunteers | only while the person's application to that project is approved, attended or completed (`project_phones`) | never | the assigned project only; never their own application, check-in or hours; cannot correct confirmed hours |
| Other volunteers and visitors | only if the person turned on the public profile (`public_volunteer_profiles`) | never | never | public profile: confirmed hours and completed projects only |
| Platform admin | everyone (`admin_list_users`, with the number of projects a person coordinates) | no | yes, in the user list and the team block | no (no policy lets the admin read applications or hours of people) |

Who coordinates a project is itself data about a person: the rows of
`project_coordinators` are readable by the assigned person and by the
organization coordinators of that project; `project_coordinators_of` also
gives the names of fellow coordinators to a coordinator of the same project.
Nobody else sees them.

## Who may do what with a project

| Action | Volunteer | Project coordinator (assigned project) | Organization coordinator (own organization) | Platform admin |
| --- | --- | --- | --- | --- |
| Read a draft project | no | yes | yes | no |
| Create, publish, complete, cancel, delete | no | no | yes | no |
| Change description, requirements, start, end, address, places | no | yes | yes | no |
| Change title, category, city, format, hours, benefits, cover, chat link | no | no (`field_not_allowed`) | yes | no |
| Set places below the places taken | no | no | no (`capacity_below_taken`, for every caller) | no |
| Assign and remove project coordinators | no | no | yes | no |
| Approve, reject, check in, mark by hand, confirm or reject hours | no | yes, except their own application | yes, except their own application | no |
| Correct confirmed hours | no | no (`not_head`) | yes, with a reason | no |
| See phones of approved participants | no | this project | the organization | no |
| Appoint and remove organization coordinators | no | no | no | yes |

The six open fields are checked by the trigger `projects_guard_fields`; every
other row follows from RLS on `projects`, `project_whatsapp_groups` and
`project_coordinators`, and from the functions named above. `npm run
test:access` proves each line, including the refused ones.

Avatar files are readable by their owner through the storage API; the app shows
other people's avatars only through the URLs the functions above return.

## Consent

- Sign-up needs the checkbox; the policy version from `src/config/legal.ts`
  is sent with the sign-up and stored with the time by `handle_new_user`.
- `src/middleware.ts` sends a signed-in person whose `consent_version` differs
  from `legal.policyVersion` to `/consent` before any app page. Agreeing calls
  `accept_consent(version)`.
- To ask everyone again after the policy text changes, bump
  `legal.policyVersion` (the date of the text, with a revision after a dot
  when it changes twice on one day; `legal.policyDate` is what `/privacy`
  shows). Part 4b set `2026-12-07.2` for the three roles.

## Deleting

- A volunteer deletes their account in the profile: the app removes their
  avatar files, then `delete_my_account()` deletes the `auth.users` row, and
  every row that belongs to them goes with it (cascades), their project
  coordinator assignments included. Projects they created while they were an
  organization coordinator stay, with `coordinator_id` set to null.
- A project coordinator is a volunteer and deletes the account the same way.
- Organization coordinators and admins cannot delete themselves
  (`staff_cannot_delete_account`): the admin removes an organization
  coordinator from the team first.
- The admin can delete volunteer accounts (`admin_delete_volunteer_user`),
  never organization coordinators.
- Organizations are never deleted, only hidden.

## Placeholders the owner still has to give

`src/config/legal.ts`: `operatorName`, `operatorContact`, `dataLocation`
(shown in square brackets on `/privacy`), and `reviewedByLawyer` (the draft
banner goes away when it is `true`).
