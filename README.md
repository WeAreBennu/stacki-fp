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

### Test accounts

There is no public signup: an admin creates accounts. Seed the 10 local QA accounts (3 developers, 3 admins, 4 clients) with:

```bash
bun run scripts/seed-qa-users.ts
```

Staff sign in with a password. Clients use a password too while the client sign-in mode is `password` (the default), or a magic link from MailHog in `email_link` mode. The accounts and passwords are on the wiki's [Manual QA](https://github.com/WeAreBennu/stacki-fp/wiki/Manual-QA) page.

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
| `scripts/` | Local helpers such as the QA user seeder |
| `docs/` | Agent guides and the build sheet vs Figma gap analysis |

## Stack

- **Frontend**: Astro (Server Islands) + React + Tailwind + shadcn/ui, styled with the QP design system
- **Database**: Supabase (PostgreSQL with Row Level Security, Storage for uploads)
- **Auth**: Supabase Auth: password for staff, magic link for admin-provisioned client accounts
- **Hosting**: Cloudflare Workers via `@astrojs/cloudflare`
- **Testing**: Vitest (100% coverage enforced) + Playwright + axe-core
- **Monitoring**: Sentry

## What's built

- **Accounts and permissions**: roles enforced by RLS, admin user management, audit log viewer, cookie sessions with server-side guards on `/forms`, `/admin` and `/dev`. A client completes their profile after the first magic-link sign-in.
- **Forms**: multi-step forms, a visual form builder with conditional logic, unit conversion, server-side validation, per-form access, file uploads and slug URLs (`/forms/<slug>`).
- **Build sheet**: composed from modules synced with the FigJam board, laid out one page per service as in the Figma file, with calculated fields parsed without `eval`.
- **Submissions**: staff editing with optimistic concurrency, an audit trail and version history, plus a PDF for each submitted build sheet.

Still to do: cross-field validation (#26), the remaining calculated-field work (#27), the backgrind/dicing, standard assembly and overmold sections (#28, #29, #44), and client submission history (#13). [docs/BUILD_SHEET_FIGMA_GAP.md](docs/BUILD_SHEET_FIGMA_GAP.md) tracks where the build sheet still differs from Figma.

Out of scope: ITAR-controlled data (clients send it to QP separately, outside the app) and SharePoint integration.

## Documentation

- [Wiki](https://github.com/WeAreBennu/stacki-fp/wiki): how each process works from start to finish and how it is tested, for QP admins, developers and agents; plus architecture, database and RLS, CI, deploy and manual QA. Check it with `bun scripts/check-wiki.ts wiki` (see its Maintaining this Wiki page)
- [docs/api.md](docs/api.md): the read-only REST API (`/api/v1`) for QP systems, API keys and examples
- [AGENTS.md](AGENTS.md): project rules and conventions
- [LOCAL_DEVELOPMENT.md](LOCAL_DEVELOPMENT.md): local services, auth and storage testing, writing migrations
- [frontend/TESTING_README.md](frontend/TESTING_README.md): testing guide
- [frontend/tests/MANUAL_QA_CHECKLIST.md](frontend/tests/MANUAL_QA_CHECKLIST.md): manual QA checklist (automated as `bun run test:e2e:qa`, opt-in, needs the local stack)
- [SECURITY.md](SECURITY.md): security policy
