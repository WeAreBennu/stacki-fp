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

## Current Status (2026-09-23)

- **Milestone 1 (Foundation & Infrastructure)**: complete.
- **Milestone 2 (Admin & Permissions)**: complete. RLS, user management, audit log viewer, hybrid auth, and Sentry error tracking (#17) are shipped.
- **Milestone 3 (Multi-Step Forms & Form Builder)**: multi-step framework, visual form builder with conditional logic, unit conversion, server-side submission validation, form access permissions (clients see only forms they are granted), file uploads to Supabase Storage, and staff submission editing with optimistic concurrency, audit trail and version history (#10, #45) are shipped. Remaining: the manufacturing business-logic engines and sheet types (#26-#30, #44), and the client-facing submission history (#13).
- **Manual QA pass (2026-09-23)**: found and fixed a fresh-volume DB init failure and broken magic-link URLs (PR #89), checkbox-group conditions never matching (PR #90), and admin list flashing plus narrow detail dialogs (PR #91). Open: submissions are not locked against client changes at the RLS layer, and clients need an edit-request flow instead (#88).
- **796 unit and integration tests** pass locally with the Docker stack running.

See the [wiki](https://github.com/WeAreBennu/stacki-fp/wiki) for full architecture, schema, and history.
