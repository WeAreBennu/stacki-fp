# Local Development Setup

## Prerequisites

- Docker Desktop installed and running
- Bun installed
- Git

## Quick Start

### 1. Start Local Supabase

```bash
# Copy environment file
cp .env.example .env

# Start all services
docker compose up -d

# Check status
docker compose ps
```

### 2. Access Services

- **Supabase Studio**: http://localhost:3000
- **API Gateway**: http://localhost:8000
- **MailHog (Email Testing)**: http://localhost:8025
- **PostgreSQL**: localhost:5432

### 3. Start Frontend

The frontend uses Astro with the Cloudflare Worker adapter (`@astrojs/cloudflare`, configured in `frontend/astro.config.mjs` and `frontend/wrangler.jsonc`). Use Bun for all commands (never npm or npx).

```bash
cd frontend
cp .env.example .env
bun install
bun run dev
```

`bun run dev` runs `astro dev` and serves the app at http://localhost:4321.

### 4. Seed Local QA Accounts and Build Sheet Modules

Run both scripts from the repository root. They read `SERVICE_ROLE_KEY` from the environment (falling back to the root `.env`) and default `SUPABASE_URL` to `http://localhost:8000`.

```bash
# 1. Seed the 10 local QA accounts (3 developers, 3 admins, 4 clients) and QA companies
bun run scripts/seed-qa-users.ts

# 2. Seed the build-sheet flow row and its 15 module rows into form_schemas
bun run scripts/seed-build-sheet-modules.ts
```

Run `seed-qa-users.ts` first: `seed-build-sheet-modules.ts` needs an existing `admin` or `developer` creator profile, and on a local Supabase (`SUPABASE_URL` unset or localhost) it defaults to `dev1@qp.local`. Pass `--creator <email>` or set `SEED_CREATOR_EMAIL` to use a different account. `seed-build-sheet-modules.ts` is safe to re-run: it only inserts rows whose slug is missing and leaves existing or soft-deleted rows untouched.

## Services Overview

### Supabase Studio (Port 3000)
Web UI for managing your database, auth, and storage.

**Login Credentials:**
- URL: http://localhost:8000
- Anon Key: (from .env)
- Service Role Key: (from .env)

### MailHog (Port 8025)
Catches all emails sent by the application for testing.

- View emails at: http://localhost:8025
- SMTP server: localhost:1025

### PostgreSQL (Port 5432)
Direct database access for migrations and queries.

```bash
# Connect via psql
psql -h localhost -p 5432 -U postgres -d postgres

# Or use your favorite database client
# Host: localhost
# Port: 5432
# User: postgres
# Password: postgres (from .env)
# Database: postgres
```

## Testing Auth Flows

Public signup is disabled. Every account is created by an admin in `/admin/users` (or seeded locally with `scripts/seed-qa-users.ts`). Staff (`admin`, `developer`) always sign in with a password. Clients sign in with a password by default (`public.auth_settings.client_sign_in_mode = 'password'`), or with a magic link from MailHog when set to `email_link`. See [docs/auth-setup.md](docs/auth-setup.md) for details.

### Magic Link Authentication

When `client_sign_in_mode` is `email_link`:

1. Start the frontend: `bun run dev`
2. Navigate to: http://localhost:4321/auth/login
3. Enter a seeded or admin-created client email address
4. Check MailHog at http://localhost:8025 for the magic link
5. Click the link to authenticate

### Email Confirmation

All emails are auto-confirmed in local development (`ENABLE_EMAIL_AUTOCONFIRM=true`).

To test real confirmation flows:
1. Set `ENABLE_EMAIL_AUTOCONFIRM=false` in `.env`
2. Restart services: `docker compose restart auth`
3. Check MailHog for confirmation emails

## Testing File Storage

The `build-sheets` bucket and its RLS policies are created automatically by
`supabase/migrations/20260923000000_build_sheets_storage_bucket_and_policies.sql`
when the `db` container starts - no manual Studio setup needed. Each user is
scoped to their own `<user_id>/...` folder; admin/developer can read across
all folders. Files are stored at `<user_id>/<form_id>/<field_id>/<filename>`
(see `frontend/src/lib/storage/buildSheetUploads.ts`).

### Upload Files

```typescript
import { supabase } from '@/lib/db/supabase';

// Upload a file
const { data, error } = await supabase.storage
  .from('build-sheets')
  .upload(`${userId}/${formId}/${fieldId}/test.pdf`, file);

// Download a file
const { data } = supabase.storage
  .from('build-sheets')
  .getPublicUrl(`${userId}/${formId}/${fieldId}/test.pdf`);
```

If you need a different bucket for something else, either add a new
migration (preferred, so it's reproducible for every environment) or create
one ad hoc via Supabase Studio at http://localhost:3000 → Storage.

## Database Migrations

All database migrations live in `supabase/migrations/`, which is the source of truth for the schema (the older `docs/DATABASE_MIGRATIONS.md` was removed in #179).

### Create a Migration

```bash
# Create migration file
mkdir -p supabase/migrations
touch supabase/migrations/$(date +%Y%m%d%H%M%S)_create_build_sheets.sql
```

### Example Migration

```sql
-- supabase/migrations/20260902000000_create_build_sheets.sql

-- Create customers table
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  company_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create build_sheets table
CREATE TABLE IF NOT EXISTS build_sheets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  sheet_type TEXT NOT NULL CHECK (sheet_type IN ('air_cavity', 'solid_state', 'hybrid', 'custom')),
  form_data JSONB NOT NULL,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'quoted', 'approved')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE build_sheets ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Customers can view own data"
ON customers FOR SELECT
TO authenticated
USING (auth.uid() = id);

CREATE POLICY "Customers can view own build sheets"
ON build_sheets FOR SELECT
TO authenticated
USING (customer_id = auth.uid());

CREATE POLICY "Customers can create own build sheets"
ON build_sheets FOR INSERT
TO authenticated
WITH CHECK (customer_id = auth.uid());

-- Indexes
CREATE INDEX idx_build_sheets_customer ON build_sheets(customer_id);
CREATE INDEX idx_build_sheets_status ON build_sheets(status);
```

### Apply Migrations

`docker-compose.yml` mounts each migration file in `supabase/migrations/` individually into `/docker-entrypoint-initdb.d/migrations/` (not the whole directory, to avoid shadowing the image's own bootstrap scripts). Migrations run only when the database volume is first created.

When you add a new migration, also add its volume mount line under `services.db.volumes` in `docker-compose.yml`.

To rebuild the local database from scratch (deletes all local data):
```bash
docker compose down -v
docker compose up -d
```

To apply a single file manually to a running database:
```bash
psql -h localhost -p 5432 -U postgres -d postgres -f supabase/migrations/YOUR_MIGRATION.sql
```

## Environment Variables

### Setup

1. Copy the example environment file:
```bash
cd frontend
cp .env.example .env
```

2. Update `.env` with your local values (defaults work for Docker setup)

### Required Variables

The application validates these environment variables on startup:

- `PUBLIC_SUPABASE_URL` - Supabase API URL (local: http://localhost:8000)
- `PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key (public, safe to expose)

### Server-Side Only Variables

These variables are only used server-side and never exposed to the client:

- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key (bypasses RLS)

### Optional Variables

- `PUBLIC_SITE_URL` - Application URL (default: http://localhost:4321)
- `NODE_ENV` - Environment (development, production)
- `PUBLIC_SENTRY_DSN` - Sentry DSN (optional locally)
- `SENTRY_AUTH_TOKEN` - Sentry auth token for source-map uploads during `bun run build` (unset is fine for `bun run dev`)

### Local Development Values

For local Docker Supabase, use these values in your `.env`:

```bash
PUBLIC_SUPABASE_URL=http://localhost:8000
PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU
PUBLIC_SITE_URL=http://localhost:4321
NODE_ENV=development
```

### Environment Validation

The application automatically validates required environment variables on startup. If any required variables are missing, you'll see a clear error message:

```
Error: Missing required environment variables: PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY
```

### Production vs Local

Use environment-specific files:
- `.env` - Local development (gitignored)
- `.env.example` - Template with placeholders (committed)
- Cloudflare Worker - Set build-time `PUBLIC_*` variables in GitHub Actions environments and runtime secrets (such as `SUPABASE_SERVICE_ROLE_KEY`) with `bunx wrangler secret put` (see [docs/hosted-supabase-runbook.md](docs/hosted-supabase-runbook.md))

### Security

- Never commit `.env` files with real secrets
- `.env` is in `.gitignore` by default
- Only `.env.example` should be committed (with placeholders)
- Use Gitleaks to scan for accidentally committed secrets

## Common Commands

### Frontend and Cloudflare Worker

Run from `frontend/`:

```bash
# Dev server (astro dev, http://localhost:4321)
bun run dev

# Type check
bun run check

# Unit/integration tests and 100% coverage run
bun run test
bun run test:coverage

# E2E tests (Playwright)
bun run test:e2e

# Production build (outputs dist/server/wrangler.json)
bun run build

# Full verification pipeline
bun run verify

# Test the built Worker locally (put SUPABASE_SERVICE_ROLE_KEY in frontend/dist/server/.dev.vars)
bunx wrangler dev -c dist/server/wrangler.json
```

### Docker

```bash
# Start services
docker compose up -d

# Stop services
docker compose down

# View logs
docker compose logs -f

# View specific service logs
docker compose logs -f auth
docker compose logs -f storage

# Restart a service
docker compose restart auth

# Rebuild and restart
docker compose up -d --build

# Clean everything (WARNING: deletes data)
docker compose down -v
```

### Database

```bash
# Connect to database
psql -h localhost -p 5432 -U postgres -d postgres

# Dump database
pg_dump -h localhost -p 5432 -U postgres postgres > backup.sql

# Restore database
psql -h localhost -p 5432 -U postgres -d postgres < backup.sql

# Reset database (WARNING: deletes all data)
docker compose down -v
docker compose up -d
```

## Troubleshooting

### Services won't start

```bash
# Check if ports are already in use
netstat -ano | findstr :3000
netstat -ano | findstr :8000
netstat -ano | findstr :5432

# Stop conflicting services or change ports in docker-compose.yml
```

### Database connection errors

```bash
# Check if database is healthy
docker compose ps

# View database logs
docker compose logs db

# Restart database
docker compose restart db
```

### Auth not working

```bash
# Check auth service logs
docker compose logs auth

# Verify JWT secret matches in .env
# Restart auth service
docker compose restart auth
```

### Storage not working

If `storage` exits on a cold start (it can race Postgres), run `docker compose start storage`.

```bash
# Check storage logs
docker compose logs storage

# Verify storage volume
docker volume ls | grep storage

# Restart storage
docker compose restart storage
```

### Emails not appearing in MailHog

```bash
# Check MailHog logs
docker compose logs mailhog

# Verify SMTP settings in .env
# Check auth service is using correct SMTP host
docker compose logs auth | grep SMTP
```

## Production Deployment

When ready for production:

1. Create a Supabase project at https://supabase.com
2. Push migrations in `supabase/migrations/` and seed the build-sheet modules
3. Configure hosted auth settings (Site URL, redirect URLs, access-token hook, signups off)
4. Build and deploy the Astro app as a Cloudflare Worker (`frontend/wrangler.jsonc`, deployed from `dist/server/wrangler.json`)
5. Configure build-time variables in GitHub Actions and runtime secrets (such as `SUPABASE_SERVICE_ROLE_KEY`) on the Worker

See [docs/hosted-supabase-runbook.md](docs/hosted-supabase-runbook.md) for detailed deployment instructions.

## Security Notes

- **Never commit .env files** to version control
- Local keys are safe for development only
- Generate new JWT secrets for production
- Use strong passwords for production databases
- Enable RLS on all tables
- Test RLS policies thoroughly before production
