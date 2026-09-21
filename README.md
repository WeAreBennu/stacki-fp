# QP Build Sheet Portal

Manufacturing build-sheet portal for QP Technologies customers and internal staff.

## Quick Start

```bash
# Start local Supabase
cp .env.local .env
docker-compose up -d

# Start frontend
cd frontend
bun install
bun run dev
```

- Frontend: http://localhost:4321
- Supabase Studio: http://localhost:3000
- MailHog: http://localhost:8025

## Documentation

- [Wiki](https://github.com/WeAreBennu/stacki-fp/wiki) - architecture, database schema, auth model, CI/CD (most detailed, kept current)
- [AGENTS.md](AGENTS.md) - Project rules and conventions
- [LOCAL_DEVELOPMENT.md](LOCAL_DEVELOPMENT.md) - Local development setup
- [frontend/TESTING_README.md](frontend/TESTING_README.md) - Testing guide

## Stack

- **Frontend**: Astro (Server Islands) + React + Tailwind + shadcn/ui
- **Database**: Supabase (PostgreSQL with Row Level Security)
- **Auth**: Supabase Auth - hybrid password (staff) / magic-link (customer accounts, admin-provisioned)
- **Hosting**: Cloudflare Pages (deployment adapter not yet configured - issue #18)
- **Testing**: Vitest + Playwright + axe-core

## Current Status (2026-09-21)

- **Milestone 1 (Foundation & Infrastructure)**: complete.
- **Milestone 2 (Admin & Permissions)**: nearly complete - RLS policies, user management UI, audit log viewer, and hybrid auth are all shipped. Every admin/data API route is authenticated and role-gated. Remaining: issue #17 (error tracking/monitoring).
- **Milestone 3 (Multi-Step Forms & Form Builder)**: core multi-step framework, visual form builder with conditional logic, unit conversion, and full server-side submission validation are all shipped. Remaining: the manufacturing business-logic engines and sheet types (issues #25-#30).
- **Security**: a full manual security review's findings - RLS gaps, audit-log forgery, diagnostic-output hygiene, non-atomic writes, and missing server-side input validation - have all been fixed.
- **682 tests** (650 unit, the rest integration tests run against a real local Supabase stack in CI).

See the [wiki](https://github.com/WeAreBennu/stacki-fp/wiki) for full architecture, schema, and history.
