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
| `npm run db:reset` | Drop the local database, run every migration and `supabase/seed.sql` (reference achievements). |
| `npm run demo:reset` | `db:reset`, then create the demo organizations, accounts, projects, applications and hours (`scripts/seed-demo.mjs`). Same result every time. |
| `npm run types:gen` | Regenerate `src/types/database.ts` from the local database. Run it after adding a migration. |
| `npm run test:supabase` | End-to-end smoke test of the existing RLS workflow on temporary users. |
| `npm run test:access` | Access checks for organizations, membership, applications, check-in codes, `apply_to_project`, `leave_organization`, the volunteer feed the staff functions of Part 3 (status changes, check-in, hours, the 30-person event with timings) and Part 4 (names and public profiles, phones, consent, deleting accounts, organizations and teams, correcting hours). |
| `npm run test:time` | Proves that dates are stored in UTC and shown in Almaty time (UTC+5) whatever the machine time zone: runs under UTC, New York and Kiritimati. Needs the demo data. |
| `npm run test:contrast` | Prints the contrast ratio of every text and background token pair the app uses together. |
| `npm run test:e2e` | Browser checks of the volunteer, staff, personal data and admin flows (see below). Needs a server on port 3000 and fresh demo data. |

### Browser checks

`npm run test:e2e` (`scripts/e2e/e2e.cjs`) drives the volunteer flows of Part 2 and the staff flows of Part 3 in Chromium: feed, apply, approve in «Заявки», QR decode, check-in with the scanner (a fake camera that films the volunteer's QR), the `/checkin/<code>` link, manual marks, hours, a project created in the form reaching a member's feed, the organization picker, leave, certificate, admin screens and Almaty time in three languages. `scripts/e2e/e2e-part4.cjs` runs next: consent, sign-up, `/privacy` in three languages, the public profile switch, call buttons, deleting an account, the admin creating an organization and appointing a head, the head adding and removing a coordinator, hiding an organization, correcting hours and the small fixes. `scripts/e2e/shots.cjs`, `shots-part3.cjs` and `shots-part4.cjs` write the screenshots in `docs/screenshots/part-2`, `part-3` and `part-4` (`ONLY=ru-390,en-390` limits the variants of the last two).

Playwright is a dev dependency, so `npm ci` installs it; download its browser once with `npx playwright install chromium`:

```bash
npm run demo:reset && npm run dev   # in another terminal (or npm run build && npm run start)
npm run test:e2e
```

They change demo data; run `npm run demo:reset` again afterwards. They sign in with the demo password from docs/DEMO.md (or `DEMO_PASSWORD`).

The seed and test scripts read the local URL and keys from `npx supabase status` automatically, and refuse to run when the Supabase URL is anything other than `127.0.0.1` or `localhost`.

## Local keys

```bash
npx supabase status
```

prints the local **API URL** (`http://127.0.0.1:54321`), the **anon key** (also shown as the publishable key), the **service_role key** (also shown as the secret key), the Studio URL and the mail catcher URL. Put only the API URL and the anon key in `.env.local`. These keys belong to your local stack and are not secret, but never paste keys of a hosted project into any env file in this repository.

## Demo accounts

`npm run demo:reset` creates a platform admin, a head and a coordinator for each of three demo organizations, and about forty volunteers. The full list and the shared demo password are in [DEMO.md](DEMO.md). Sign in at <http://localhost:3000/auth/login>.

## Volunteer app

Volunteers get their own shell: a tab bar on phones and a side rail on wide screens, with **Лента** (`/dashboard`), **Заявки** (`/applications`), **Мой QR** (`/qr`), **Часы** (`/hours`) and **Профиль** (`/profile`). The project page `/projects/[id]` and `/qr` are full-screen. Old links still work: `/my-projects` redirects to `/applications`, and `/cabinet` sends volunteers to `/hours`.

## Staff app (coordinators and heads)

Staff are people with the role `coordinator` or `head` in `organization_members`; all staff of an organization manage all of its projects. On phones they get a tab bar (**Сегодня** `/cabinet`, **Заявки**, the QR scanner, **Волонтёры**, **Ещё**); from 1024px a web cabinet with a sidebar that also lists **Проекты** and **Организация**. A coordinator account without an organization sees a calm "not added yet" page. Admins keep their own screens.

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

A platform admin then creates organizations and appoints their heads and coordinators by e-mail on **Организации**. There is no role switch: a person becomes staff only by being added to a team, and goes back to being a volunteer when removed.

## Personal data and consent

What is stored and who sees it is in [DATA.md](DATA.md). Sign-up asks for consent and stores the policy version from `src/config/legal.ts`; when `policyVersion` changes, every signed-in user is sent to `/consent` once. The privacy page `/privacy` is a draft with placeholders.

## CI

`.github/workflows/ci.yml` runs on every pull request and every push to `main`. Each of its two jobs starts its own local Supabase stack inside the GitHub runner (`npx supabase start` without the services the app does not use) and writes `.env.local` from `npx supabase status`; no hosted project, key or secret is involved.

1. **Lint, types, build and database tests**: `npm ci`, lint, typecheck, start the stack, build, `demo:reset`, `test:supabase`, `test:access`, `test:time`, `test:contrast`.
2. **End-to-end**: `npm ci`, Chromium for Playwright, start the stack, `demo:reset`, build, `npm run start`, `test:e2e`.

The build runs after the stack starts because the app needs the local URL and anon key at build time.

## Troubleshooting

- **`supabase start` cannot pull images** (for example `Forbidden` from a CDN behind a corporate proxy): pull from Docker Hub instead with `SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io npm run db:start`.
- **`npm run dev` answers 500 with a `next/font` error after `npm run build`**: stop the server, `rm -rf .next`, start it again.
- **Ports already in use**: another Supabase project is running. Stop it with `npx supabase stop --project-id <name>` or change the ports in `supabase/config.toml`.
- **Signed in but every page sends you to the organization picker**: that account has not finished onboarding yet. Pick organizations (or none) and press **Продолжить**.
