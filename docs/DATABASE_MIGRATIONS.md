# Database Migrations Guide

## Overview

This project uses Supabase migrations for database schema management. All migrations are stored in `supabase/migrations/` and are version-controlled.

## Migration System

### Local Development (Docker)

Migrations are automatically applied when the Docker database container starts via the volume mount in `docker-compose.yml`:

```yaml
volumes:
  - ./supabase/migrations:/docker-entrypoint-initdb.d
```

### Migration File Naming

Migrations follow the Supabase naming convention:

```
YYYYMMDDHHMMSS_description.sql
```

Example: `20260915000001_create_build_sheets_table.sql`

## Current Schema

### Tables

#### build_sheets
Stores form submissions with flexible JSONB data structure.

**Columns:**
- `id` (UUID, PK) - Auto-generated unique identifier
- `user_id` (UUID, NOT NULL) - References auth.users (Milestone 2)
- `form_id` (TEXT, NOT NULL) - Form type identifier
- `form_data` (JSONB, NOT NULL) - Flexible form field data
- `status` (TEXT, NOT NULL) - Status: 'draft' or 'submitted'
- `created_at` (TIMESTAMPTZ, NOT NULL) - Auto-set on insert
- `updated_at` (TIMESTAMPTZ, NOT NULL) - Auto-updated on change

**Indexes:**
- `idx_build_sheets_user_id` - Query by user
- `idx_build_sheets_status` - Filter by status
- `idx_build_sheets_created_at` - Sort by creation date

**Triggers:**
- `update_build_sheets_updated_at` - Auto-updates `updated_at` on row modification

**RLS Policies:**
- Milestone 1: Allow all operations (placeholder)
- Milestone 2: Restrict to `user_id = auth.uid()`

#### audit_log
Immutable audit trail for all data modifications (append-only).

**Columns:**
- `id` (UUID, PK) - Auto-generated unique identifier
- `user_id` (UUID) - User who performed the action
- `action` (TEXT, NOT NULL) - Action type: 'INSERT', 'UPDATE', or 'DELETE'
- `resource_type` (TEXT, NOT NULL) - Type of resource modified
- `resource_id` (UUID) - ID of the modified resource
- `old_data` (JSONB) - Previous state (NULL for INSERT)
- `new_data` (JSONB) - New state (NULL for DELETE)
- `created_at` (TIMESTAMPTZ, NOT NULL) - Auto-set on insert

**Indexes:**
- `idx_audit_log_user_id` - Query by user
- `idx_audit_log_resource` - Query by resource type and ID
- `idx_audit_log_created_at` - Sort by creation date
- `idx_audit_log_action` - Filter by action type

**Triggers:**
- `prevent_audit_log_update` - Prevents UPDATE operations
- `prevent_audit_log_delete` - Prevents DELETE operations

**RLS Policies:**
- Milestone 1: Allow read and insert for all
- Milestone 2: Restrict based on roles and ownership

### Database Roles

#### anon
Anonymous/unauthenticated users. Read-only access to public tables.

#### authenticated
Logged-in users. Can SELECT, INSERT, UPDATE, DELETE on tables (subject to RLS).

#### service_role
Server-side operations with elevated privileges. Bypasses RLS.

## Creating Migrations

### Using Supabase CLI

```bash
# Create a new migration
bunx supabase migration new <description>

# Example
bunx supabase migration new add_user_preferences_table
```

This creates a file: `supabase/migrations/YYYYMMDDHHMMSS_add_user_preferences_table.sql`

### Manual Creation

Create a file in `supabase/migrations/` with the naming convention:

```sql
-- supabase/migrations/20260915000004_add_column.sql

ALTER TABLE build_sheets ADD COLUMN new_field TEXT;

COMMENT ON COLUMN build_sheets.new_field IS 'Description of the new field';
```

## Applying Migrations

### Local Docker (Automatic)

Migrations are automatically applied when Docker starts:

```bash
docker-compose up -d
```

### Local Docker (Manual)

Apply a specific migration:

```bash
docker exec -i qp-buildsheet-db psql -U postgres -d postgres < supabase/migrations/YYYYMMDDHHMMSS_migration.sql
```

### Verify Applied Migrations

Check tables:

```bash
docker exec qp-buildsheet-db psql -U postgres -d postgres -c "\dt"
```

Check table structure:

```bash
docker exec qp-buildsheet-db psql -U postgres -d postgres -c "\d build_sheets"
```

## Rolling Back Migrations

### Manual Rollback

Since migrations are SQL files without automatic rollback, you must manually reverse changes:

1. Create a rollback SQL script:

```sql
-- rollback_20260915000004.sql
ALTER TABLE build_sheets DROP COLUMN IF EXISTS new_field;
```

2. Apply the rollback:

```bash
docker exec -i qp-buildsheet-db psql -U postgres -d postgres < rollback_20260915000004.sql
```

3. Remove the migration file:

```bash
rm supabase/migrations/20260915000004_add_column.sql
```

### Reset Database (Nuclear Option)

Reset the entire database to a clean state:

```bash
# WARNING: This deletes ALL data
docker-compose down -v
docker-compose up -d
```

This will:
- Delete all data
- Drop all tables
- Reapply all migrations from scratch

## Testing Migrations

### Integration Tests

Integration tests verify the schema structure against local Docker Supabase:

```bash
cd frontend
bun run test tests/integration/db/schema.test.ts
```

Tests verify:
- Table structure and columns
- Check constraints
- Indexes
- RLS policies
- Triggers
- Append-only behavior (audit_log)

### Test Environment

Tests use environment variables from `frontend/tests/setup.ts`:

```typescript
process.env.PUBLIC_SUPABASE_URL = 'http://localhost:8000';
process.env.PUBLIC_SUPABASE_ANON_KEY = '<local-anon-key>';
process.env.SUPABASE_SERVICE_ROLE_KEY = '<local-service-role-key>';
```

## Migration Best Practices

### 1. Always Use Transactions

Wrap complex migrations in transactions:

```sql
BEGIN;

-- Migration steps
ALTER TABLE build_sheets ADD COLUMN new_field TEXT;
UPDATE build_sheets SET new_field = 'default_value';
ALTER TABLE build_sheets ALTER COLUMN new_field SET NOT NULL;

COMMIT;
```

### 2. Make Migrations Idempotent

Use `IF EXISTS` and `IF NOT EXISTS`:

```sql
CREATE TABLE IF NOT EXISTS my_table (...);
ALTER TABLE my_table ADD COLUMN IF NOT EXISTS my_column TEXT;
DROP TABLE IF EXISTS old_table;
```

### 3. Add Comments

Document your schema:

```sql
COMMENT ON TABLE build_sheets IS 'Stores form submissions';
COMMENT ON COLUMN build_sheets.form_data IS 'JSONB storage for flexible form fields';
```

### 4. Test Before Committing

1. Apply migration locally
2. Run integration tests
3. Verify schema structure
4. Test rollback procedure
5. Commit to version control

### 5. Never Modify Existing Migrations

Once a migration is committed and shared:
- Never edit it
- Create a new migration to make changes
- Existing migrations are immutable history

## Production Deployment

### When We Get a Supabase Account

1. Link to production project:

```bash
bunx supabase link --project-ref <project-ref>
```

2. Push migrations:

```bash
bunx supabase db push
```

3. Verify:

```bash
bunx supabase db diff
```

### Migration Order

Migrations are applied in alphabetical order by filename. The timestamp ensures correct ordering.

## Troubleshooting

### Migration Not Applied

Check Docker logs:

```bash
docker-compose logs db
```

Manually apply:

```bash
docker exec -i qp-buildsheet-db psql -U postgres -d postgres < supabase/migrations/YYYYMMDDHHMMSS_migration.sql
```

### Role Does Not Exist

Ensure the roles migration was applied first:

```bash
docker exec -i qp-buildsheet-db psql -U postgres -d postgres < supabase/migrations/20260915000000_create_roles.sql
```

Verify roles:

```bash
docker exec qp-buildsheet-db psql -U postgres -d postgres -c "\du"
```

### Tests Failing

1. Ensure Docker is running:

```bash
docker-compose ps
```

2. Check database health:

```bash
docker exec qp-buildsheet-db pg_isready -U postgres
```

3. Verify environment variables in `frontend/tests/setup.ts`

4. Reset database and rerun tests:

```bash
docker-compose restart db
cd frontend && bun run test tests/integration/db/schema.test.ts
```

## Migration Checklist

Before committing a migration:

- [ ] Migration file follows naming convention
- [ ] SQL is idempotent (uses IF EXISTS/IF NOT EXISTS)
- [ ] Comments added for tables and columns
- [ ] RLS policies enabled on new tables
- [ ] Indexes added for common queries
- [ ] Integration tests updated
- [ ] Tests pass locally
- [ ] Rollback procedure documented
- [ ] Migration applied to local Docker
- [ ] Schema verified with `\d table_name`

## References

- [Supabase Migrations Documentation](https://supabase.com/docs/guides/cli/local-development#database-migrations)
- [PostgreSQL ALTER TABLE](https://www.postgresql.org/docs/current/sql-altertable.html)
- [Row Level Security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
