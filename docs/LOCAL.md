# Running Qamqor locally

Everything runs on your machine: a local Supabase stack in Docker (Postgres, Auth, Storage, a mail catcher) and the Next.js dev server. No hosted Supabase project and no real data are involved.

## Prerequisites

- **Docker Desktop** (or another Docker engine), running.
- **Node.js 20 or newer** and npm.

The Supabase CLI is a dev dependency of this repository, so `npx supabase …` and the npm scripts below work without a global install.

## Three commands

```bash
npm ci                # 1. install dependencies (includes the Supabase CLI)
npm run db:start      # 2. start the local Supabase stack
npm run demo:reset    # 3. rebuild the database and load the demo data
```

Then create `.env.local` (once) and start the app:

```bash
cp .env.local.example .env.local   # paste the local anon key, see below
npm run dev
```

Open <http://localhost:3000>.

The first `db:start` downloads several container images and can take a few minutes. Later starts take seconds.

## npm scripts

| Command | What it does |
| --- | --- |
| `npm run db:start` | Start the local Supabase stack (`npx supabase start`). |
| `npm run db:stop` | Stop it. Data is kept until the next reset. |
| `npm run db:reset` | Drop the local database, run every migration and `supabase/seed.sql` (reference achievements). Takes no arguments, so `--remote` can never reach a hosted project. |
| `npm run demo:reset` | `db:reset`, then create the demo organizations, accounts, projects, applications and hours (`scripts/seed-demo.mjs`). Same result every time. |
| `npm run types:gen` | Regenerate `src/types/database.ts` from the local database. Run it after adding a migration. |
| `npm run test:supabase` | End-to-end smoke test of the existing RLS workflow on temporary users. |
| `npm run test:access` | Access checks for organizations, membership, applications, check-in codes, `apply_to_project`, `leave_organization`, the volunteer feed, the staff functions of Part 3 (status changes, check-in, hours, the 30-person event with timings), Part 4 (names and public profiles, phones, consent, deleting accounts, organizations and teams, correcting hours) and Part 4b (what an organization coordinator, a project coordinator and the admin may do with projects, applications, check-in, hours, names and phones; assigning and removing project coordinators; the six fields; places never below the places taken). |
| `npm run test:time` | Proves that dates are stored in UTC and shown in Almaty time (UTC+5) whatever the machine time zone: runs under UTC, New York and Kiritimati. Needs the demo data. |
| `npm run test:contrast` | Prints the contrast ratio of every text and background token pair the app uses together. |
| `npm run test:e2e` | Browser checks of the volunteer, organization coordinator, project coordinator, personal data and admin flows, and of Part 5 without stand mode (see below). Needs a server on port 3000 and fresh demo data. |
| `npm run test:e2e:stand` | The Part 5 browser checks with stand mode on. Needs a server built in stand mode (see «Stand mode» below). |
| `npm run test:stand` | The settings filter of `/for-organizations` and `/privacy`, every guard of the seed scripts, and a rehearsal of `stand:seed` and `stand:wipe` on the local stack that must end with the same data as `demo:reset`. Runs `demo:reset` itself and leaves the demo data in place. |
| `npm run stand:rehearse` | The steps of the stand workflow's `reset-and-seed` against the local stack: `stand:wipe`, `db:reset`, `stand:seed`, then `stand:smoke` if an app in stand mode answers on port 3000. Ends with `demo:reset`. |
| `npm run stand:seed`, `stand:wipe`, `stand:smoke` | The stand's own entries, run by `.github/workflows/stand.yml` from GitHub secrets. Locally they only accept `STAND_REHEARSAL=local`; see [STAND.md](STAND.md) and `.env.example`. |

### Browser checks

`npm run test:e2e` runs three scripts in Chromium, one after another. `scripts/e2e/e2e.cjs` drives the volunteer flows of Part 2 and the organization coordinator's flows of Part 3: feed, apply, approve in «Заявки», QR decode, check-in with the scanner (a fake camera that films the volunteer's QR), the `/checkin/<code>` link, manual marks, hours, a project created in the form reaching a member's feed, the organization picker, leave, certificate, admin screens and Almaty time in three languages. `scripts/e2e/e2e-part4.cjs` runs next: consent, sign-up, `/privacy` in three languages, the public profile switch, call buttons, deleting an account, the admin creating an organization, appointing and removing organization coordinators, hiding an organization, correcting hours and the small fixes. `scripts/e2e/e2e-part4b.cjs` runs third: an organization coordinator assigns a volunteer to a project by name and removes them; the project coordinator's feed card and «Координирую»; bulk approve, the scanner, manual marks and hours by a project coordinator; the pages and database calls that stay closed to them; the limited project form with the time warning and the places minimum; a coordinator's own application; the same person as an ordinary volunteer in another organization; the role names in three languages. `scripts/e2e/e2e-stand.cjs` runs last (Part 5): without stand mode nothing of it shows, `/robots.txt` answers 404, `/for-organizations` loads in three languages at 360, 390 and 1280 px with the line «Контакты появятся здесь в ближайшее время.», the header, footer and landing link to it, and `/privacy` keeps its placeholders. `scripts/e2e/shots.cjs`, `shots-part3.cjs`, `shots-part4.cjs` and `shots-part4b.cjs` write the screenshots in `docs/screenshots/part-2`, `part-3`, `part-4` and `part-4b` (`ONLY=ru-390,en-390` limits the variants of the last three); `shots-part5.cjs` writes `docs/screenshots/part-5` (`PHASE=product`, `stand` or `off`, see the file).

Playwright is a dev dependency, so `npm ci` installs it; download its browser once with `npx playwright install chromium`:

```bash
npm run demo:reset && npm run dev   # in another terminal (or npm run build && npm run start)
npm run test:e2e
```

They change demo data; run `npm run demo:reset` again afterwards. They sign in with the demo password from docs/DEMO.md (or `DEMO_PASSWORD`).

The seed and test scripts read the local URL and keys from `npx supabase status` automatically. Every script that writes to a database here (`db:reset`, `demo:reset`, `demo:seed`, the test suites and the browser checks) goes through one guard, `scripts/lib/local-only.cjs`: it refuses to run, with one message, when the Supabase address in the environment, in `.env.local` or in `supabase status` is anything other than `127.0.0.1` or `localhost`.

## Stand mode

The public demo stand is this app with `NEXT_PUBLIC_STAND_MODE=demo` (the owner's steps are in [STAND.md](STAND.md)). It shows a slim bar «Демо-стенд…» at the top of every page except `/qr` and the scanner, a notice above the sign-up button and under the draft banner of `/privacy`, a `noindex, nofollow` robots meta tag and `X-Robots-Tag` header on every page, and a `/robots.txt` that disallows everything. Without the variable none of it shows and `/robots.txt` answers 404. Local development and CI run without it.

Three more public variables change pages without code: `NEXT_PUBLIC_ORG_CONTACT_URL` (the button «Обсудить пилот» on `/for-organizations`; `https:`, `mailto:` and `tel:` only), and `NEXT_PUBLIC_OPERATOR_NAME`, `NEXT_PUBLIC_OPERATOR_CONTACT` and `NEXT_PUBLIC_DATA_LOCATION` (the placeholders of `/privacy`). Every variable the app reads is listed in `.env.example`. Public variables are built into the pages, so rebuild after changing one.

To try stand mode locally with the values the browser checks expect:

```bash
(set -a; eval "$(node scripts/e2e/e2e-stand.cjs --print-env)"; set +a; npm run build)
npm run start
npm run test:e2e:stand     # the stand-mode browser checks
npm run stand:rehearse     # wipe, reset, stand:seed and the smoke checks, on the local stack
```

Build again without those variables (`npm run build`) before `npm run test:e2e`.

## Local keys

```bash
npx supabase status
```

prints the local **API URL** (`http://127.0.0.1:54321`), the **anon key** (also shown as the publishable key), the **service_role key** (also shown as the secret key), the Studio URL and the mail catcher URL. Put only the API URL and the anon key in `.env.local`. These keys belong to your local stack and are not secret, but never paste keys of a hosted project into any env file in this repository.

## Demo accounts

`npm run demo:reset` creates a platform admin, an organization coordinator and a project coordinator for each of three demo organizations, and about forty volunteers. The full list and the shared demo password are in [DEMO.md](DEMO.md). Sign in at <http://localhost:3000/auth/login>.

## Volunteer app

Volunteers get their own shell: a tab bar on phones and a side rail on wide screens, with **Лента** (`/dashboard`), **Заявки** (`/applications`), **Мой QR** (`/qr`), **Часы** (`/hours`) and **Профиль** (`/profile`). The project page `/projects/[id]` and `/qr` are full-screen. Old links still work: `/my-projects` redirects to `/applications`, and `/cabinet` sends volunteers to `/hours`.

## Organization coordinators and project coordinators

There are three roles besides the platform admin (the full table is in [DATA.md](DATA.md)):

- A **volunteer** applies to projects and shows a QR code.
- An **organization coordinator** («Координатор организации», the role `head` in `organization_members`) is appointed by the platform admin, in at most one organization. They create and publish projects, see every project and volunteer of the organization, assign project coordinators and correct confirmed hours. On phones they get a tab bar (**Сегодня** `/cabinet`, **Заявки**, the QR scanner, **Волонтёры**, **Ещё**); from 1024px a web cabinet with a sidebar that also lists **Проекты** and **Организация**.
- A **project coordinator** («Координатор проекта», a row in `project_coordinators`) is a volunteer member whom an organization coordinator put in charge of one project, by name, in the block «Координаторы проекта» on the project page. They keep the volunteer app with its five tabs and get a card on the feed, the screen **Координирую** (`/coordinating`) and a row in the profile. For their project they handle applications, check-in, attendance and hours and may edit the description, requirements, start, end, address and places. Every other staff page answers «Страница не найдена» or sends them back to `/coordinating`.

Nobody decides on their own application, check-in or hours: the row shows a note instead of buttons and the database refuses the call. An organization coordinator account without an organization sees a calm "not added yet" page. Admins keep their own screens.

**The scanner needs a camera and https.** Browsers only open the camera on `https://` pages or on `localhost`. On the laptop that runs `npm run dev`, `http://localhost:3000/coordinator/scan` works. A real phone opening `http://<your-laptop-ip>:3000` gets «Камера недоступна по http»; use an https tunnel or `next dev --experimental-https` (and accept the certificate on the phone), or mark people by hand on the project page. The QR links point to `NEXT_PUBLIC_APP_URL`, so set it to the address the phones use.

All dates are stored in UTC and shown in Almaty time (`Asia/Almaty`, UTC+5) on every screen, in every language, whatever the device time zone. The coordinator form reads and writes Almaty time.

## Reading local e-mails

Sign-up confirmation and password-reset e-mails are not sent anywhere. They land in the local mail catcher (Mailpit) at <http://127.0.0.1:54324>; `npx supabase status` prints the same address. The links inside point back to `http://localhost:3000`.

## Making a user a platform admin

Public sign-up always creates a volunteer. To make an existing local account a platform admin, run this in Supabase Studio (<http://127.0.0.1:54323>, SQL editor) or with `psql postgresql://postgres:postgres@127.0.0.1:54322/postgres`:

```sql
update public.profiles p
set role = 'admin', updated_at = now()
from auth.users u
where p.id = u.id
  and lower(u.email) = lower('someone@example.com');
```

A platform admin then creates organizations and appoints their organization coordinators by e-mail on **Организации**. There is no role switch: a person becomes an organization coordinator only by being appointed there, and goes back to being a volunteer when removed. Project coordinators are assigned by an organization coordinator on the project page.

## Personal data and consent

What is stored and who sees it is in [DATA.md](DATA.md). Sign-up asks for consent and stores the policy version from `src/config/legal.ts`; when `policyVersion` changes, every signed-in user is sent to `/consent` once. The privacy page `/privacy` is a draft with placeholders.

## CI

`.github/workflows/ci.yml` runs on every pull request and every push to `main`. Each of its three jobs starts its own local Supabase stack inside the GitHub runner (`npx supabase start` without the services the app does not use) and writes `.env.local` from `npx supabase status`; no hosted project, key or secret is involved.

1. **Lint, types, build and database tests**: `npm ci`, lint, typecheck, start the stack, build (with the Google Fonts hosts pointed at `127.0.0.1`), `demo:reset`, `test:supabase`, `test:access`, `test:time`, `test:contrast`, `test:stand`.
2. **End-to-end**: `npm ci`, Chromium for Playwright, start the stack, `demo:reset`, build, `npm run start`, `test:e2e`.
3. **Stand mode and the stand rehearsal**: the same, but built in stand mode; `test:e2e:stand`, then `stand:rehearse`.

The stand itself is never touched by CI. Its workflows, `stand.yml` (started by hand) and `stand-keepalive.yml`, are described in [STAND.md](STAND.md).

The build runs after the stack starts because the app needs the local URL and anon key at build time. The first job points `fonts.googleapis.com` and `fonts.gstatic.com` at `127.0.0.1` before it builds, which proves the build downloads no font. Before starting the stack, each job reserves the ports 54320 to 54329 (`net.ipv4.ip_local_reserved_ports`): they lie inside the range Linux uses for outgoing connections, and without the reservation a download running at the same moment can hold one, so `supabase start` fails with "address already in use".

## Troubleshooting

- **`supabase start` cannot pull images** (for example `Forbidden` from a CDN behind a corporate proxy): pull from Docker Hub instead with `SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io npm run db:start`.
- **The brand font**: Onest is kept in the repository (`src/assets/fonts/onest`, loaded with `next/font/local`), so neither the build nor the dev server downloads anything from Google Fonts. Earlier versions loaded it from Google Fonts and failed about one build in ten.
- **Ports already in use**: another Supabase project is running. Stop it with `npx supabase stop --project-id <name>` or change the ports in `supabase/config.toml`.
- **Signed in but every page sends you to the organization picker**: that account has not finished onboarding yet. Pick organizations (or none) and press **Продолжить**.
