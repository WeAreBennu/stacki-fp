# QP Build Sheet Portal

Manufacturing build-sheet portal for QP Technologies customers and internal staff. It replaces the fillable PDF build sheets with web forms: clients fill in and submit build sheets, and staff review, edit and export them.

## Quick start

```bash
# Start local Supabase
cp .env.example .env
docker compose up -d

# Start the frontend
cd frontend
bun install
bun run dev
```

- Frontend: http://localhost:4321
- Supabase Studio: http://localhost:3000
- MailHog (magic links and other auth email): http://localhost:8025

Use bun for everything (never npm/npx).

### Test accounts and seeding

There is no public signup: an admin creates accounts. From the repository root, seed the 10 local QA accounts (3 developers, 3 admins, 4 clients) and the build-sheet flow plus its 15 module rows:

```bash
bun run scripts/seed-qa-users.ts
bun run scripts/seed-build-sheet-modules.ts
```

Run `seed-qa-users.ts` first on a local database because `seed-build-sheet-modules.ts` defaults to `dev1@qp.local` as the creator when `SUPABASE_URL` is unset or localhost. Both scripts are safe to re-run (see [LOCAL_DEVELOPMENT.md](LOCAL_DEVELOPMENT.md)).

Staff sign in with a password. Clients use a password too while `client_sign_in_mode` is `password` (the default), or a magic link from MailHog in `email_link` mode. The accounts and passwords are on the wiki's [Manual QA](https://github.com/WeAreBennu/stacki-fp/wiki/Manual-QA) page.

### After pulling new migrations

Migrations in `supabase/migrations/` run only when the database volume is first created, so an existing local database does not pick up new files. To rebuild it (deletes all local data):

```bash
docker compose down -v
docker compose up -d
```

If the `storage` container exits on a cold start (it can race Postgres), run `docker compose start storage`.

## Repository layout

| Path | What it holds |
|------|---------------|
| `frontend/` | Astro + React app, unit/integration tests (Vitest) and E2E tests (Playwright) |
| `supabase/` | Migrations, local Supabase config and Kong routes |
| `scripts/` | Local and admin helpers such as QA user and build-sheet module seeders |
| `docs/` | Agent guides, API reference, auth and hosted setup, and build-sheet docs |

## Stack

- **Frontend**: Astro (Server Islands) + React + Tailwind + shadcn/ui, styled with the QP design system
- **Database**: Supabase (PostgreSQL with Row Level Security, Storage for uploads and submission PDFs)
- **Auth**: Supabase Auth: password for staff; password or magic link (`client_sign_in_mode`) for admin-provisioned client accounts
- **Hosting**: Cloudflare Workers via `@astrojs/cloudflare`
- **Testing**: Vitest (100% coverage enforced) + Playwright + axe-core
- **Monitoring**: Sentry

## Status (as of 2026-12-17)

The latest tagged release is `v0.1.0` (2026-12-01), with subsequent changes on `main` tracked under `[Unreleased]` in [CHANGELOG.md](CHANGELOG.md).

What is built:

- **Accounts and permissions**: roles enforced by RLS, admin user management (`/admin/users`), company and contact management (`/admin/companies`), and an audit log viewer (`/admin/audit`). Public signup is off; staff sign in with a password, and clients sign in with a password or magic link depending on `auth_settings.client_sign_in_mode`. Self-service account management covers profile completion on first sign-in, password change, and forgot-password. Cookie sessions and server-side guards protect `/forms`, `/admin`, and `/dev`.
- **Build sheet and module builder**: one unified build sheet (`/forms/<slug>`) composed from 15 versioned modules mapped to QP forms FM015, FM013, FM046, and FM183. Covers wafer prep (back grinding and dicing), standard assembly, overmold, and BGA / flip chip / COB, laid out one page per service or build with service selection so only selected sections appear. The builder (`/dev/forms`) edits the build sheet modules with version history, conditional logic, unit-aware fields and a default unit setting in Start, repeatable row groups, cross-sheet validation, linked fields, calculated fields parsed without `eval`, a visual Pin 1 corner and marking orientation selector, QP-only internal fields, company contact prefill, sales rep contact, quote-stage optional fields, server-side validation, file uploads, and slug URLs. Per-form access grants (`form_permissions`) and arbitrary form creation were removed.
- **Submissions and PDFs**: draft autosave and resume, live drafts in portal views, customer submission history (`/submissions`) with duplicating a past submission into a new draft, client-initiated edit requests (with admin editing of approved requests), and adding Wafer IDs after submission. Staff review, search, and edit submissions with optimistic concurrency, an audit trail, and version history. On submit, the portal generates and stores customer and internal PDF copies in the private `submission-pdfs` bucket, rendering on demand if a stored copy is missing or stale.
- **REST API**: read-only v1 REST API (`/api/v1`) for QP systems, authenticated by SHA-256-hashed API keys managed in `/admin/api-keys`, with an OpenAPI 3.1 schema at `/api/v1/openapi.json`.
- **Operations**: health check endpoints (`/api/health`, `/api/health/detailed`) and Sentry error monitoring.

Open work is tracked in GitHub Issues. See [docs/BUILD_SHEET_FIGMA_GAP.md](docs/BUILD_SHEET_FIGMA_GAP.md) for differences from the Figma file and [docs/source-form-coverage.md](docs/source-form-coverage.md) for step-level mapping to FM015, FM013, FM046, and FM183.

Out of scope: ITAR-controlled data (removed on 2026-10-21; clients send it to QP separately, outside the app) and SharePoint integration.

## Documentation

- [Wiki](https://github.com/WeAreBennu/stacki-fp/wiki): end-to-end guides and QA coverage for QP admins, developers, and agents, plus architecture, database and RLS, CI, deploy, and manual QA. Check it with `bun scripts/check-wiki.ts wiki`
- [CHANGELOG.md](CHANGELOG.md): release notes written for QP
- [docs/api.md](docs/api.md): read-only REST API (`/api/v1`), API keys, and examples
- [docs/auth-setup.md](docs/auth-setup.md): staff and client sign-in modes (`password` and `email_link`)
- [docs/companies.md](docs/companies.md): client companies and contacts
- [docs/hosted-supabase-runbook.md](docs/hosted-supabase-runbook.md): hosted migrations, seeding, and Cloudflare Worker deployment
- [AGENTS.md](AGENTS.md): project rules and conventions
- [LOCAL_DEVELOPMENT.md](LOCAL_DEVELOPMENT.md): local services, seeding, auth and storage testing, and writing migrations
- [frontend/TESTING_README.md](frontend/TESTING_README.md): testing guide
- [frontend/tests/MANUAL_QA_CHECKLIST.md](frontend/tests/MANUAL_QA_CHECKLIST.md): manual QA checklist (automated as `bun run test:e2e:qa`, opt-in, needs the local stack)
- [SECURITY.md](SECURITY.md): security policy
