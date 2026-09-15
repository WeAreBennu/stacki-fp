# Local Development Setup

## Prerequisites

- Docker Desktop installed and running
- Bun installed
- Git

## Quick Start

### 1. Start Local Supabase

```bash
# Copy environment file
cp .env.local .env

# Start all services
docker-compose up -d

# Check status
docker-compose ps
```

### 2. Access Services

- **Supabase Studio**: http://localhost:3000
- **API Gateway**: http://localhost:8000
- **MailHog (Email Testing)**: http://localhost:8025
- **PostgreSQL**: localhost:5432

### 3. Start Frontend

```bash
cd frontend
bun install
bun run dev
```

Frontend will be available at: http://localhost:4321

## Services Overview

### Supabase Studio (Port 3000)
Web UI for managing your database, auth, and storage.

**Login Credentials:**
- URL: http://localhost:8000
- Anon Key: (from .env.local)
- Service Role Key: (from .env.local)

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
# Password: postgres (from .env.local)
# Database: postgres
```

## Testing Auth Flows

### Magic Link Authentication

1. Start the frontend: `bun run dev`
2. Navigate to: http://localhost:4321/auth/login
3. Enter an email address
4. Check MailHog at http://localhost:8025 for the magic link
5. Click the link to authenticate

### Email Confirmation

All emails are auto-confirmed in local development (`ENABLE_EMAIL_AUTOCONFIRM=true`).

To test real confirmation flows:
1. Set `ENABLE_EMAIL_AUTOCONFIRM=false` in `.env.local`
2. Restart services: `docker-compose restart auth`
3. Check MailHog for confirmation emails

## Testing File Storage

### Upload Files

```typescript
import { supabase } from '@/lib/db/supabase';

// Upload a file
const { data, error } = await supabase.storage
  .from('build-sheets')
  .upload('public/test.pdf', file);

// Download a file
const { data } = supabase.storage
  .from('build-sheets')
  .getPublicUrl('public/test.pdf');
```

### Storage Buckets

Create buckets via Supabase Studio:
1. Go to http://localhost:3000
2. Navigate to Storage
3. Create a new bucket (e.g., `build-sheets`)
4. Set policies (public or private)

### Storage Policies

Example RLS policy for customer-only access:

```sql
-- Allow customers to upload to their own folder
CREATE POLICY "Customers can upload to own folder"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'build-sheets' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- Allow customers to read their own files
CREATE POLICY "Customers can read own files"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'build-sheets' AND
  (storage.foldername(name))[1] = auth.uid()::text
);
```

## Database Migrations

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

Migrations in `supabase/migrations/` are automatically applied when the database container starts.

To apply manually:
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
- Cloudflare Pages - Set environment variables in dashboard

### Security

- Never commit `.env` files with real secrets
- `.env` is in `.gitignore` by default
- Only `.env.example` should be committed (with placeholders)
- Use Gitleaks to scan for accidentally committed secrets

## Common Commands

### Docker

```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f auth
docker-compose logs -f storage

# Restart a service
docker-compose restart auth

# Rebuild and restart
docker-compose up -d --build

# Clean everything (WARNING: deletes data)
docker-compose down -v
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
docker-compose down -v
docker-compose up -d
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
docker-compose ps

# View database logs
docker-compose logs db

# Restart database
docker-compose restart db
```

### Auth not working

```bash
# Check auth service logs
docker-compose logs auth

# Verify JWT secret matches in .env.local
# Restart auth service
docker-compose restart auth
```

### Storage not working

```bash
# Check storage logs
docker-compose logs storage

# Verify storage volume
docker volume ls | grep storage

# Restart storage
docker-compose restart storage
```

### Emails not appearing in MailHog

```bash
# Check MailHog logs
docker-compose logs mailhog

# Verify SMTP settings in .env.local
# Check auth service is using correct SMTP host
docker-compose logs auth | grep SMTP
```

## Production Deployment

When ready for production:

1. Create a Supabase project at https://supabase.com
2. Update frontend/.env with production credentials
3. Run migrations against production database
4. Deploy to Cloudflare Pages
5. Configure environment variables in Cloudflare

See `INFRASTRUCTURE.md` for detailed deployment instructions.

## Security Notes

- **Never commit .env files** to version control
- Local keys are safe for development only
- Generate new JWT secrets for production
- Use strong passwords for production databases
- Enable RLS on all tables
- Test RLS policies thoroughly before production
