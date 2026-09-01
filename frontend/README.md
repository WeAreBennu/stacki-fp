# QP Build Sheet Portal

Manufacturing build sheet portal for QP Technologies. Secure web forms replacing fillable PDFs.

## Stack

- **Frontend**: Astro with Server Islands + React
- **UI**: shadcn/ui (Radix UI + Tailwind CSS)
- **Database**: Supabase (PostgreSQL + Auth + Storage)
- **Hosting**: Cloudflare Pages
- **Validation**: Zod
- **Testing**: Vitest + Playwright + axe-core
- **Package Manager**: Bun (never npm/npx)

## Development

**Primary package manager: bun** (never use npm/npx for development)

```bash
# Install dependencies
bun install

# Start dev server (command line)
bun run dev

# For Stacki IDE preview: use the built-in preview feature
# (Stacki uses npm internally, package-lock.json is maintained for this)

# Type check
bun run check

# Run tests
bun run test

# Run tests with coverage (100% required)
bun run test:coverage

# Run E2E tests
bun run test:e2e

# Run accessibility tests
bun run test:a11y

# Security scan
bun run security:scan

# Full verification (pre-commit)
bun run verify

# Build for production
bun run build

# Preview production build
bun run preview
```

## Project Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── ui/          # shadcn components
│   │   ├── forms/       # Form field components
│   │   └── islands/     # Astro Server Islands
│   ├── layouts/         # Page layouts
│   ├── pages/
│   │   ├── auth/        # Authentication pages
│   │   ├── portal/      # Customer portal
│   │   └── sheets/      # Build sheet forms
│   ├── lib/
│   │   ├── db/          # Supabase client
│   │   ├── validation/  # Zod schemas
│   │   ├── pdf/         # PDF generation
│   │   └── utils/       # Utilities
│   └── styles/          # Global styles
├── tests/
│   ├── unit/            # Unit tests
│   ├── integration/     # Integration tests
│   └── e2e/             # E2E tests
└── public/              # Static assets
```

## Critical Requirements

- **TDD mandatory** - red-green-refactor cycle for all features
- **100% test coverage** - enforced by CI/CD
- **WCAG 2.1 Level AA** - accessibility compliance required
- **No secrets in code** - pre-commit hook blocks credentials
- **Maximum 100 lines per file** - maintain readability

## Security

- Never commit secrets (use .env files, gitignored)
- Pre-commit hook scans for credentials
- Supabase service role key server-side only
- Row Level Security on all database tables

## Environment Variables

Copy `.env.example` to `.env.local` and fill in values:

```bash
cp .env.example .env.local
```

See Bitwarden for credentials (never commit these).

## Git Hooks

Install git hooks:

```bash
git config core.hooksPath .githooks
chmod +x .githooks/pre-commit
```

## Documentation

- Project rules: `../AGENTS.md`
- Database schema: `docs/database-schema.md` (TBD)
- API documentation: `docs/api.md` (TBD)
