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

- [AGENTS.md](AGENTS.md) - Project rules and conventions
- [LOCAL_DEVELOPMENT.md](LOCAL_DEVELOPMENT.md) - Local development setup
- [frontend/TESTING_README.md](frontend/TESTING_README.md) - Testing guide

## Stack

- **Frontend**: Astro + React + Tailwind + shadcn/ui
- **Database**: Supabase (PostgreSQL)
- **Auth**: Supabase Auth (magic link)
- **Storage**: Supabase Storage
- **Hosting**: Cloudflare Pages
- **Testing**: Vitest + Playwright + axe-core

## Current Status

**Form Components: 100% Test Coverage**
- 89 tests passing
- FormField, FormInput, FormSelect, FormCheckbox, FormRadioGroup, FormFileUpload
- All components fully tested and accessible

**Infrastructure: Complete**
- Local Supabase with Docker
- CI/CD pipeline (GitHub Actions)
- Pre-commit hooks (Husky)
- 100% coverage enforcement

**Ready for**: Multi-step form development (Issue #1)
