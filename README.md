# QP Build Sheet Portal

Manufacturing build-sheet portal for QP Technologies customers and internal staff.

## Quick Start

```bash
# Start local Supabase
cp .env.example .env
docker compose up -d

# Start frontend
cd frontend
bun install
bun run dev
```

- Frontend: http://localhost:4321
- Supabase Studio: http://localhost:3000
- MailHog (magic links and other auth email): http://localhost:8025

### Test accounts

There is no public signup: accounts are created by an admin. Seed the 10 local QA accounts (3 developers, 3 admins, 4 clients) with:

```bash
bun run scripts/seed-qa-users.ts
```

Staff sign in with a password; clients sign in with a magic link from MailHog. The accounts and passwords are listed on the wiki's [Manual QA](https://github.com/WeAreBennu/stacki-fp/wiki/Manual-QA) page. Sessions are kept in a cookie until you sign out.

### After pulling new migrations

Project migrations run only when the database volume is first created, so an existing local database does not pick up new files in `supabase/migrations/`. To rebuild it (deletes all local data):

```bash
docker compose down -v
docker compose up -d
```

If the `storage` container exits on a cold start (it can race Postgres), run `docker compose start storage`.

## Documentation

- [Wiki](https://github.com/WeAreBennu/stacki-fp/wiki) - architecture, database schema, auth model, CI/CD, manual QA (most detailed, kept current)
- [AGENTS.md](AGENTS.md) - Project rules and conventions
- [LOCAL_DEVELOPMENT.md](LOCAL_DEVELOPMENT.md) - Local development setup
- [frontend/TESTING_README.md](frontend/TESTING_README.md) - Testing guide
- [frontend/tests/MANUAL_QA_CHECKLIST.md](frontend/tests/MANUAL_QA_CHECKLIST.md) - Manual QA checklist

## Stack

- **Frontend**: Astro (Server Islands) + React + Tailwind + shadcn/ui
- **Database**: Supabase (PostgreSQL with Row Level Security)
- **Auth**: Supabase Auth - hybrid password (staff) / magic-link (customer accounts, admin-provisioned)
- **Hosting**: Cloudflare Pages (deployment adapter not yet configured - issue #18)
- **Testing**: Vitest + Playwright + axe-core
- **Monitoring**: Sentry (error tracking and performance)

## Current Status (2026-09-25)

- **Milestone 1 (Foundation & Infrastructure)**: complete.
- **Milestone 2 (Admin & Permissions)**: complete. RLS, user management, audit log viewer, Sentry (#17). Auth: password for staff, magic link for clients, with cookie sessions that last until Sign out and server-side page guards on `/forms`, `/admin` and `/dev` (#110).
- **Account completion**: `/auth/signup` is not a public signup. A client fills in their name, company and job title after their first magic-link sign-in, and `/forms` waits until they do (#110).
- **Milestone 3 (Multi-Step Forms & Form Builder)**: multi-step framework, visual form builder with conditional logic, unit conversion, server-side submission validation, form access permissions, file uploads to Supabase Storage, and staff submission editing with optimistic concurrency, audit trail and version history. Forms are routed by name (`/forms/<slug>`; page URLs never contain database ids, and old id links redirect), and builder field ids fill in from the label and are unique per form (#111). Remaining: the manufacturing business-logic engines and sheet types (#26-#30, #44), and client submission history (#13).
- **Confidential (ITAR controlled) fields**: a builder field can be marked confidential. Its values and uploaded files are encrypted on the server before they reach Supabase, controlled submissions are visible only to their submitter and admin-verified US persons (RLS and API), every read is audited, and forms and submissions carry an admin-editable ITAR marking (`/admin/settings`). Needs `CONFIDENTIAL_DATA_KEY` in `frontend/.env` (see `frontend/.env.example`). Hosting for ITAR (GovCloud or key management) is still open.
- **SharePoint integration**: dropped from Phase 1 (2026-09-25).
- **QA**: the manual checklist is automated in Playwright (`cd frontend && bun run test:e2e:qa`, opt-in, needs the local stack). Known bugs run on every pass as `test.fail` and are tracked as #88 and #95-#108.
- **CI**: failures now fail the build (no `continue-on-error` or `|| true`). E2E, accessibility and build run on push to `main` and are red until #61, #62 and #18 are fixed.
- **1058 unit and integration tests** pass locally with the Docker stack running.

See the [wiki](https://github.com/WeAreBennu/stacki-fp/wiki) for full architecture, schema, and history.
