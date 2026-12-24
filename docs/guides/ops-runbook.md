# Operations Runbook

Deployment, health checks, error monitoring, secrets rotation, rollback, and incident triage for the QP Build Sheet Portal.

For Supabase-specific tasks (migrations, backups, seeding modules, bootstrapping the first admin, and database rollback), follow the [Hosted Supabase runbook](../hosted-supabase-runbook.md).

## Deployment overview

The portal is an Astro SSR application (`@astrojs/cloudflare` with `nodejs_compat`) deployed as the Cloudflare Worker `qp-build-sheet-portal` (configured in `frontend/wrangler.jsonc`). Worker settings keep `preview_urls` disabled, `observability` enabled, and `workers_dev` enabled until a custom hostname is configured.

Deploys run manually via `.github/workflows/deploy.yml` (`workflow_dispatch` from the GitHub Actions tab), targeting the `staging` GitHub environment:

- Timeout: 20 minutes.
- Concurrency: grouped by `deploy-<ref>` with `cancel-in-progress: false`.
- Steps:
  1. Check out code, install Bun (latest) and Node 24 (`astro build` requires Node 22.23.4 or later).
  2. Run `bun install --frozen-lockfile` in `frontend/`.
  3. Verify `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, `CLOUDFLARE_API_TOKEN`, and `CLOUDFLARE_ACCOUNT_ID` are set.
  4. Run `bun run build` with `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, and optional `PUBLIC_SENTRY_DSN` and `SENTRY_AUTH_TOKEN`.
  5. Deploy with `bunx wrangler deploy -c dist/server/wrangler.json`.
  6. Poll `<workers.dev URL>/api/health` up to 6 times (10 seconds apart) and fail unless HTTP 200 is returned.

CI does not apply Supabase database migrations. Push migrations manually with the Supabase CLI as documented in the [Hosted Supabase runbook](../hosted-supabase-runbook.md).

## Health checks

| Endpoint | Access | Response |
| --- | --- | --- |
| `GET /api/health` | Public | HTTP 200 `{"status":"healthy","timestamp":"..."}` or HTTP 503 `{"status":"unhealthy","timestamp":"..."}` |
| `GET /api/health/detailed` | Staff (`admin` or `developer` session) | Same status codes, plus per-check `database` and `environment` status, response time (ms), and error details |

Health checks are cached for 30 seconds per Worker instance (`frontend/src/lib/health/healthCheck.ts`). They verify:

- **Environment**: `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are present.
- **Database**: runs `select('id').from('build_sheets').limit(1)` using the Supabase URL and anon key.

Without `SUPABASE_SERVICE_ROLE_KEY`, the Worker cannot create the admin client and returns 500 on routes that load `auditService`; `/api/health` reports unhealthy (503).

## Sentry error monitoring

Sentry is configured via `@sentry/astro` in `frontend/astro.config.mjs` (org `bennu-o0`, project `stacki-fp`), `frontend/sentry.client.config.js`, and `frontend/sentry.server.config.js`.

- `PUBLIC_SENTRY_DSN` (optional GitHub environment variable): enables event reporting at build time.
- `SENTRY_AUTH_TOKEN` (optional GitHub environment secret): uploads source maps during `bun run build`. If unset, the build skips source map upload without failing.
- Privacy scrubbing: `sendDefaultPii` is `false`, and `beforeSend` removes `event.request.data` and `event.request.cookies` so form values and session cookies are not sent to Sentry.
- Tracing: `tracesSampleRate` is currently `1.0` in both client and server configs. Lower this value if production traffic volume warrants sampling.
- Captured errors include unhandled exceptions, React `ErrorBoundary` errors, and server-side API or flow failures.

## Secrets and configuration rotation

| Name | Type | Stored in | Rotation requires redeploy? |
| --- | --- | --- | --- |
| `SUPABASE_SERVICE_ROLE_KEY` | Runtime secret | Cloudflare Worker secret | No |
| `SUBMISSION_NOTICE_RECIPIENTS` | Runtime setting, comma-separated emails | Cloudflare Worker secret | No |
| `PUBLIC_SUPABASE_URL` | Build-time variable (public) | GitHub environment | Yes |
| `PUBLIC_SUPABASE_ANON_KEY` | Build-time variable (public) | GitHub environment | Yes |
| `PUBLIC_SITE_URL` | Build-time variable (optional, public) | GitHub environment | Yes |
| `PUBLIC_SENTRY_DSN` | Build-time variable (optional) | GitHub environment | Yes |
| `SENTRY_AUTH_TOKEN` | Build-time secret (optional) | GitHub environment | Yes |
| `CLOUDFLARE_API_TOKEN` | Deploy secret | GitHub environment | No (used by workflow) |
| `CLOUDFLARE_ACCOUNT_ID` | Deploy identifier | GitHub environment | No (used by workflow) |

### Rotating `SUPABASE_SERVICE_ROLE_KEY`

1. Create or copy the replacement key in Supabase (Project Settings > API).
2. Update the Worker secret from `frontend/`:

   ```bash
   bunx wrangler secret put SUPABASE_SERVICE_ROLE_KEY --name qp-build-sheet-portal
   ```

3. Confirm `GET /api/health` returns HTTP 200.
4. Revoke the old key in Supabase (for `sb_secret_...` keys).

### Rotating `PUBLIC_SUPABASE_ANON_KEY`

1. Update `PUBLIC_SUPABASE_ANON_KEY` in the GitHub environment (Settings > Environments).
2. Run the **Deploy** workflow so `astro build` inlines the new key.
3. Confirm `GET /api/health` returns HTTP 200, then retire the old key.

### Rotating Sentry and Cloudflare credentials

- **Sentry**: create a new auth token (or DSN) in Sentry, update `SENTRY_AUTH_TOKEN` (or `PUBLIC_SENTRY_DSN`) in the GitHub environment, re-run **Deploy**, and revoke the old credential.
- **Cloudflare**: create a new API token with the "Edit Cloudflare Workers" template, update `CLOUDFLARE_API_TOKEN` in the GitHub environment, verify with a deploy, and revoke the old token.
- **Portal API keys (`/api/v1`)**: rotate in `/admin/api-keys` per [REST API (v1)](../api.md).

Never commit secrets to the repository. `.env` files are gitignored; Gitleaks pre-commit hooks and GitHub secret scanning guard against accidental commits.

## Rollback steps

### Cloudflare Worker rollback

Use one of:

- **Cloudflare Dashboard**: open Workers & Pages > `qp-build-sheet-portal` > Deployments, then roll back to the last known-good version.
- **Wrangler CLI**:

  ```bash
  bunx wrangler rollback --name qp-build-sheet-portal
  ```

- **GitHub Actions**: re-run the **Deploy** workflow targeting a previous known-good commit or tag.

After rollback, confirm `GET /api/health` returns HTTP 200 and smoke-test sign-in.

### Database rollback

There are no down migrations. Never edit or delete a migration that has already been pushed. To undo a database change, restore from a backup (or PITR) or apply a new forward migration following section 9 of the [Hosted Supabase runbook](../hosted-supabase-runbook.md).

## Incident triage checklist

1. Call `GET /api/health` (public) and, signed in as staff, `GET /api/health/detailed` to separate `environment` failures from `database` failures.
2. If `environment` reports missing `SUPABASE_SERVICE_ROLE_KEY`, set the Worker secret with `bunx wrangler secret put SUPABASE_SERVICE_ROLE_KEY --name qp-build-sheet-portal`.
3. If `database` fails, check Supabase project status, network/API availability, and recent migrations using the [Hosted Supabase runbook](../hosted-supabase-runbook.md).
4. Inspect Sentry (`bennu-o0` / `stacki-fp`) for recent exceptions and stack traces.
5. Check Cloudflare Worker observability logs and recent deployment history in the Cloudflare Dashboard.
6. If the issue involves unexpected data, role, company, or API key changes, inspect `/admin/audit` for the affected resource and time window.
7. If a recent deploy introduced the failure, roll back the Worker deployment before investigating further.
8. For Supabase auth hook issues, orphan auth users, or backup restores, follow the [Hosted Supabase runbook](../hosted-supabase-runbook.md) and [Auth setup](../auth-setup.md).

## Email and SMTP status

Production custom SMTP is not yet configured (tracked in issue #296). Supabase's built-in mailer is rate-limited and intended for testing only.

- **Client sign-in**: remains in `password` mode until custom SMTP is configured. Switching to `email_link` mode is documented in [Auth setup](../auth-setup.md).
- **Password reset emails**: `/auth/forgot-password` relies on working SMTP. Until custom SMTP is live, admins reset passwords manually via **Reset password** in `/admin/users` and share the temporary password out of band.
- **Submission notices**: the QP team is emailed when a build sheet is submitted. See below.
- **Other notifications**: customer receipts, status changes and edit requests send no email yet. Customers and QP staff check the portal for those.

### Submission notices

Each submit emails `SUBMISSION_NOTICE_RECIPIENTS` the reference and a link to the submitted queue, never form values. Supabase Auth can only send account emails, so the notice is a magic-link email that `supabase/templates/magic_link.html` renders as a notice, without a sign-in token.

Setup, per project:

1. Give every recipient an active portal account with that exact address (`/admin/users`). A shared inbox needs its own account.
2. While custom SMTP is off, add every recipient to the Supabase organization (Organization > Team) and have them accept. The built-in mailer refuses anyone else. Give the lowest role available: membership also grants Supabase access.
3. Authentication > URL Configuration: Site URL must equal the portal origin (`PUBLIC_SITE_URL`, or the address people open when that is unset). Otherwise the notice arrives as a plain sign-in email.
4. Authentication > Emails > Templates > Magic link: paste the subject from [Auth setup](../auth-setup.md#switch-to-email_link) and the body from `supabase/templates/magic_link.html`. Do this before step 5.
5. `bunx wrangler secret put SUBMISSION_NOTICE_RECIPIENTS --name qp-build-sheet-portal`, for example `sales@example.com,ops@example.com`.
6. Submit a test build sheet and check each inbox, including spam.

Limits:

- The built-in mailer has a small hourly cap, shared with password resets. Each recipient of each submission counts as one email.
- Supabase also refuses a second email to the same address within a minute, so two submissions close together can produce one notice.
- A refused notice is not queued. It is logged as `Submission notice failed` and sent to Sentry; outages are tried three times first. The submission itself is always saved, so treat the submitted queue as the source of truth.
- A notice replaces any unused sign-in or password reset link the recipient was sent earlier.

Custom SMTP (issue #296) removes step 2 and allows a higher cap.
