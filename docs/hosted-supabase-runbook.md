# Hosted Supabase runbook

How to apply the migrations in `supabase/migrations` to the hosted **staging** and **production** Supabase projects for the first time, seed the build-sheet modules, and create the first admin.

Until now the migrations have only run as Docker init scripts locally (`docker-compose.yml` mounts `supabase/migrations` into `/docker-entrypoint-initdb.d`), and CI never deploys them. Treat the first push as an unrehearsed change.

Items marked **(unverified)** come from memory of the Supabase CLI and dashboard and were not checked against a live project. Run `supabase <command> --help` first and trust that over this page.

## 1. Prerequisites

| Item | Detail |
| --- | --- |
| Supabase CLI | Use one pinned version for everyone (`bunx supabase@<version> ...` or a global install) and write it down in the run log. `supabase/config.toml` targets Postgres major version 17, so use a CLI recent enough to have written that file. Minimum version **(unverified)**; check with `supabase --version`. |
| Docker | Not needed for `link`, `migration list`, `migration repair` or `db push`. Needed for `supabase db dump` and `supabase db diff` (they run `pg_dump` / a shadow database in containers) **(unverified)**. |
| Access token | A personal access token from the Supabase dashboard (Account, Access Tokens). Export `SUPABASE_ACCESS_TOKEN`, or run `supabase login`. |
| Database password | The project's database password (Project Settings, Database). Export `SUPABASE_DB_PASSWORD` or pass `-p` to `link`. Reset it in the dashboard if nobody has it. |
| Service role key | Only for the seed and bootstrap scripts (section 6). Project Settings, API. Never commit it. |
| Who runs it | One named person with Owner or Administrator on both Supabase projects. A second person reviews the `--dry-run` output before each push. Nobody runs it from CI yet. |

Do not run anything here against a project you have not confirmed by ref and name in the dashboard. Staging and production have different refs: say which one you are on at every step.

## 2. Inspect first

```bash
supabase link --project-ref <ref>        # asks for the DB password unless SUPABASE_DB_PASSWORD is set
supabase migration list --linked
```

`link` writes `supabase/.temp/` (gitignored). Re-run it to switch between staging and production, and check which project is linked before every push: `cat supabase/.temp/project-ref`.

### Empty project, or a schema applied by hand?

`migration list --linked` prints three columns: Local, Remote, Time.

- **Empty project:** every migration has a Local version and a blank Remote. Confirm in the SQL editor:

  ```sql
  select to_regclass('public.profiles')    as profiles,
         to_regclass('public.build_sheets') as build_sheets,
         to_regclass('public.form_schemas') as form_schemas;
  -- all NULL on an empty project
  select count(*) from supabase_migrations.schema_migrations;  -- 0, or the table does not exist yet
  ```

- **Schema applied by hand** (someone pasted SQL into the editor): the tables exist but Remote is blank, so `db push` would re-run every migration and fail on `CREATE TYPE user_role` and `CREATE TABLE` (most migrations are not idempotent). Find out how far the hand-applied schema got by comparing it with the migrations (`\d` in psql, or `supabase db diff --linked`, needs Docker **(unverified)**), then mark exactly those versions as applied:

  ```bash
  supabase migration repair --status applied 20260915000000 20260915000001 ...   # one or more versions
  supabase migration list --linked                                                # Local and Remote now match for those
  ```

  `repair` only edits the history table `supabase_migrations.schema_migrations`. It does not check that the schema really matches, so verify first. If the hand-applied schema differs in any way, stop and ask rather than repairing: the safer fix is a backup, then rebuilding the project or writing a forward migration. The opposite fix is `--status reverted <version>`, for a version recorded as applied that was not.

- **History with versions that are not in `supabase/migrations`:** `db push` refuses. Resolve it with `repair --status reverted` or by restoring the file. Do not pass `--include-all` to get past it without understanding why.

### Auth users without a profile

The access-token hook (a migration that is not on `main` yet) refuses users that have no `profiles` row. Run this on each project before enabling the hook, and resolve every row by creating the profile or deleting the auth user:

```sql
select u.id, u.email, u.created_at, u.last_sign_in_at
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
order by u.created_at;
```

The reverse check (profiles whose auth user is gone) cannot happen while `profiles.id` references `auth.users(id) ON DELETE CASCADE`, so it is not needed. On a new project this returns no rows, apart from users added by hand in the dashboard.

## 3. Back up

Do this even for an empty project: it is the only rollback for the data-changing migrations in section 4.

- **Point-in-time recovery:** in the dashboard (Database, Backups) confirm PITR is enabled and note the time you start. PITR is a paid add-on; daily backups exist on paid plans; the free plan has no backups **(unverified, plans change)**. If neither is available, use a dump.
- **Dump** with the direct or pooler connection string from Project Settings, Database (Connection string, URI). The host format differs per project and region, so copy it from the dashboard:

  ```bash
  pg_dump "<connection string>" --format=custom --no-owner --no-privileges \
    --schema=public --schema=auth --schema=storage \
    --file=backup-<env>-$(date +%Y%m%dT%H%M%S).dump
  ```

  Keep the file out of the repo and out of shared drives (it holds user emails and password hashes). `supabase db dump --linked -f schema.sql` is the CLI equivalent for schema only; add `--data-only` for data **(unverified)**. Restore with `pg_restore` into a scratch project to prove the dump works before relying on it.

## 4. Migrations that destroy or irreversibly change data

On an empty project all of these run against empty tables and lose nothing. They matter if the project already holds data (hand-applied schema, or a project reused from another purpose). Found by scanning `supabase/migrations` for `DROP TABLE`, `DROP COLUMN`, `DELETE`, `UPDATE`, `ALTER COLUMN ... TYPE`, `TRUNCATE` and `UPDATE auth.users` (no migration updates `auth.users`).

| Migration | Statement | Effect |
| --- | --- | --- |
| `20260922120000_form_permissions_uuid_and_client_gating.sql:11` | `ALTER COLUMN form_id TYPE UUID USING form_id::uuid` | Fails if any `form_permissions.form_id` is not a UUID. Rewrites the table. Assumes the table is empty. |
| `20260924150000_form_schemas_slug.sql:25` | `UPDATE form_schemas ... SET slug` | Backfills slugs on every existing form, renaming duplicates with `-2`, `-3`. Then `SET NOT NULL` and a unique constraint. Changes identifiers other things may reference. |
| `20260926120000_build_sheets_search_text.sql:27` | `UPDATE build_sheets SET form_data = form_data` | Touches every submission to fire the trigger (also bumps `updated_at`). Slow on a large table; harmless on an empty one. |
| `20260921190000_atomic_submit_and_clear_draft.sql:20` | `ALTER COLUMN form_id DROP NOT NULL` | Loosens a constraint; not reversible without refilling the column. |
| `20260925120000_itar_controls.sql` | Adds ITAR columns and `app_settings`, drops and recreates `submit_form_and_clear_draft` | Superseded by the next entry. Only matters because it runs first. |
| `20261021120000_remove_itar_controls.sql:48,77,84-86,89` | `DROP COLUMN audit_log.itar_controlled`, `build_sheets.itar_controlled`, `profiles.us_person_verified*`; `DROP TABLE app_settings` | Deletes those columns and the table with their data. The file states nothing deployed holds encrypted values; true only if no project has run the ITAR migration before. |
| `20260915151262_update_rls_policies.sql`, `20260921120000_enforce_active_user_rls.sql`, `20260925120000...`, `20261021120000...`, `20261029120000_build_sheets_no_direct_client_writes.sql:11-12` | `DROP POLICY IF EXISTS` then recreate (the last one only drops) | Policy churn, no data loss. `20261029...` removes client insert and update on `build_sheets` for good. |
| Several | `DROP FUNCTION IF EXISTS submit_form_and_clear_draft(...)`, `update_form_schema_with_version(...)` | Replaces function signatures. Anything calling the old signature breaks. |
| `20260921190000...:34`, `20260925120000...:90`, `20261021120000...:64`, `20261022120000...:38`, `20261022130000...:43` | `DELETE FROM form_drafts` inside the submit function | Runtime behaviour (a draft is cleared on submit), not executed at migration time. |

### Known to be coming (not on `main` yet)

- `20261112120000_drop_form_permissions.sql` (PR #185) **deletes client grants**: every row in `form_permissions` is lost, and with it which client could see which form. Export the table first (`\copy form_permissions to 'form_permissions.csv' csv header`) and confirm with QP that the grants are no longer needed. This is irreversible without the backup.
- `20261112130000_reject_client_password_sign_in.sql` (PR #186) is being changed to stop clearing passwords. Read the final version before pushing. If it still clears passwords it breaks the client `password` mode and any bootstrap admin created with a password; check its `UPDATE auth.users` before you push.

Re-run the scan (`grep -nEi "drop table|drop column|delete from|update auth\.users|truncate|alter column.*type" supabase/migrations/*.sql`) right before the push, because new files may have landed.

## 5. Dry run, push, test

```bash
supabase link --project-ref <staging-ref>
supabase db push --dry-run         # lists the migrations that would apply; applies nothing
supabase db push                   # prompts for confirmation
supabase migration list --linked   # Local and Remote match
```

- A migration that sorts before the newest Remote version is rejected unless `--include-all`. That should not happen on a first push.
- Each file is sent as one batch, so a failing file normally leaves no partial change, but files that already succeeded stay applied **(unverified)**. After a failure, run `migration list --linked`, fix forward, and push again. Never edit a migration that has run anywhere.

### Staging first, then DB integration tests

The DB tests (`frontend/tests/integration/db/*.test.ts`) are hard-wired to the local Docker stack: `http://localhost:8000` and the service role and anon demo keys are constants in each file, `form-schemas.test.ts` connects to `postgresql://postgres:postgres@localhost:5432/postgres`, and `frontend/tests/setup.ts` sets `SUPABASE_URL`, `PUBLIC_SUPABASE_URL` and the keys to the local values. To run them against staging you would need to:

1. Make those constants read from env (for example `process.env.SUPABASE_URL`) in each integration test, and have `setup.ts` stop overwriting values that are already set.
2. Seed the QA accounts the tests sign in as, on **staging only**: `bun run scripts/seed-qa-users.ts --allow-remote` with `SUPABASE_URL` and `SERVICE_ROLE_KEY` pointing at staging. They have well-known passwords. Remove them afterwards (delete the `*@qp.local` and `*.example.com` users) or leave staging closed to the public.
3. Replace the direct Postgres connection with the staging connection string, or skip that file.

None of that is done. Until it is, run the integration suite locally against the same migrations and, for staging, smoke test by hand: sign in as the bootstrapped admin, create a client, submit a build sheet, open its PDF.

Then link production, repeat `--dry-run`, get the second person's sign-off, push, and verify with `migration list --linked`. Production never runs `seed-qa-users.ts` or `seed-submissions.ts` (both now refuse a non-local URL without `--allow-remote`).

## 6. Seed modules and bootstrap the first admin

Order matters: the seed needs a creator profile with role `admin` or `developer`, so bootstrap the admin first.

Use the project URL from Project Settings, API, and the service role key. Put them in the environment, not in a file in the repo:

```bash
export SUPABASE_URL=https://<ref>.supabase.co
export SERVICE_ROLE_KEY=<service role key>      # SUPABASE_SERVICE_ROLE_KEY also works

# 1. First admin (temporary password via env: argv shows in ps and shell history)
BOOTSTRAP_ADMIN_PASSWORD='<temporary password, 12+ chars>' \
  bun run scripts/bootstrap-admin.ts --email admin@example.com

# 2. The build-sheet flow row and its 14 module rows, owned by that admin
bun run scripts/seed-build-sheet-modules.ts --creator admin@example.com
```

`bootstrap-admin.ts`:

- Creates the auth user with `email_confirm: true`, then inserts a `profiles` row with role `admin` and `is_active` true, the same columns `createUser` in `frontend/src/lib/users/userService.ts` writes.
- Refuses if the auth user or the profile already exists. `--promote-existing` instead sets an existing profile to `admin` (and active), or creates the profile for an auth user that has none. It sets no password in that mode.
- If the profile insert fails it deletes the auth user again, so no orphan is left.
- Never logs the password. The admin should change it on first sign-in. There is no `must_change_password` flag yet; a TODO in the script marks where to set it once that column exists.

`seed-build-sheet-modules.ts`:

- `--creator <email>` or `SEED_CREATOR_EMAIL`. It defaults to `dev1@qp.local` only when `SUPABASE_URL` is unset or local. Against a hosted URL with no creator it fails and says so.
- Fails if the creator profile is missing or its role is not `admin` or `developer`.
- Idempotent: it only inserts missing slugs, never updates, and leaves soft-deleted rows alone.

Check afterwards: `select slug, kind from form_schemas order by kind, slug;` returns the `build-sheet` flow and 14 modules.

## 7. Hosted auth settings

Set these in the dashboard (Authentication) for **each** project. Details of the app's auth modes belong in `docs/auth-setup.md`, which another branch is writing; follow that page where it differs from this list. `supabase/config.toml` only configures the local CLI stack (`enable_signup = true`, `site_url = http://127.0.0.1:3000`), so it does not change hosted settings.

- [ ] **Site URL** is the real portal origin (for example `https://portal.example.com`), not localhost.
- [ ] **Redirect URLs** include `<site>/auth/confirm` exactly: email sign-in links and invites send `redirectTo` as `EMAIL_CONFIRM_PATH` (`frontend/src/lib/auth/emailLink.ts`), and GoTrue rejects one that is not on the list. Add any staging origin on the staging project only. No wildcards for production.
- [ ] **Signups off** (Providers, Email, "Allow new users to sign up" disabled; also check "Confirm email" so admin-created users still work). Admins add users in the app, and the bootstrap script bypasses signup through the admin API.
- [ ] **Access-token hook** enabled (Authentication, Hooks) only after its migration has been pushed and the orphan query in section 2 returns no rows.
- [ ] **SMTP:** not required while clients use `password` mode. **Required for `email_link` (magic link) mode**: the built-in Supabase mailer is heavily rate limited and meant for testing, so configure custom SMTP and a verified sender before enabling it **(rate limits unverified)**.
- [ ] Email templates and rate limits reviewed; CAPTCHA decision recorded.
- [ ] The `build-sheets` storage bucket exists and is private (created by `20260923000000...`; check Storage).

## 8. Cloudflare Worker

The app is Astro with `@astrojs/cloudflare` and deploys as the Worker `qp-build-sheet-portal` (`frontend/wrangler.jsonc`) into QP's Cloudflare account. Until QP's custom hostname exists it is served at `https://qp-build-sheet-portal.<account subdomain>.workers.dev`.

### Where each value comes from

| Variable | Kind | Set where |
| --- | --- | --- |
| `PUBLIC_SUPABASE_URL` | Build time, public | GitHub environment `staging`, variable. Inlined into the bundle by `astro build`. |
| `PUBLIC_SUPABASE_ANON_KEY` | Build time, public | Same. Use the `sb_publishable_...` key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Runtime secret | Worker secret: `bunx wrangler secret put SUPABASE_SERVICE_ROLE_KEY` (a `sb_secret_...` key just for the Worker). Never a GitHub variable and never in `wrangler.jsonc`. Deploys keep it. |
| `PUBLIC_SENTRY_DSN` | Build time, optional | GitHub environment variable. |
| `SENTRY_AUTH_TOKEN` | Build time, optional | GitHub environment secret (source map upload). |
| `PUBLIC_SITE_URL` | Build time, optional | Canonical origin for email links (`canonicalSiteUrl`). Unset, the request origin is used, which is right on `workers.dev`. Set it once the custom hostname is live. |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | Deploy only | GitHub environment secrets. Token from QP's account with the "Edit Cloudflare Workers" template. |

How the secret reaches the code: in a production build Vite replaces `import.meta.env` with a fixed object holding only the `PUBLIC_*` values present at build time, so a Worker secret is never in it (and never in the bundle). `nodejs_compat` in `wrangler.jsonc` fills `process.env` with the Worker's vars and secrets at runtime, and `getEnvVar` (`frontend/src/lib/env/validate.ts`) falls back to it. Without the secret every route returns 500, because `auditService` creates the admin client when it loads. `/api/health` also lists the secret, so a deploy without it reports unhealthy.

### First deploy

1. Create the GitHub environment `staging` (Settings, Environments) with the variables and secrets above.
2. Set the Worker secret once, from `frontend/`, signed in to QP's account (`bunx wrangler login`, or `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in the shell). The first `secret put` creates the Worker if it does not exist yet:

   ```bash
   bunx wrangler secret put SUPABASE_SERVICE_ROLE_KEY --name qp-build-sheet-portal
   ```

3. Run the **Deploy** workflow from the Actions tab. It refuses to build without the Supabase variables and Cloudflare secrets, deploys `dist/server/wrangler.json`, and fails unless `<url>/api/health` returns 200.
4. In Supabase (section 7), set the Site URL and redirect URLs to the `workers.dev` origin while it is the review address.

To test the built Worker locally: build with the `PUBLIC_*` values set, put `SUPABASE_SERVICE_ROLE_KEY=...` in `frontend/dist/server/.dev.vars` (gitignored; `wrangler dev` reads it next to the config it is given), then `bunx wrangler dev -c dist/server/wrangler.json` and open `/api/health`.

`astro build` needs Node 22.23.4 or later. With an older Node, run it under Bun: `bunx --bun astro build`.

## 9. Rollback notes

- There are no down migrations. Rolling back means restoring a backup (section 3), or writing a **new** forward migration that undoes the change. Do not edit or delete a migration that has been pushed.
- **Before data exists** (nothing but the bootstrap admin and seed rows): the cheapest rollback is to reset or recreate the hosted project and push again. Do this only on staging, or on production before launch.
- **After a failed or wrong push:** run `supabase migration list --linked`. If a migration is recorded but you reverted its effect by hand, mark it so with `supabase migration repair --status reverted <version>`. If it partly applied, restore from backup or finish by hand and `repair --status applied`.
- **PITR restore** returns the whole project, including auth users and storage metadata, to a point in time. Storage files themselves are not restored with the database **(unverified)**.
- **Seed rows:** the seed never overwrites, so re-running it after a rollback is safe. To remove them, soft-delete in the app rather than `DELETE`; `form_schema_versions` is append-only and its trigger blocks deletes.
- **Bootstrap admin:** to undo, delete the auth user (the profile cascades): Authentication, Users in the dashboard, or `DELETE` through the admin API.
