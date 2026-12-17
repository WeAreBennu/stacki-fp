# 0003. Host the portal on Cloudflare Workers with the Astro adapter

- Status: Accepted
- Date: 2026-11-18
- Recorded: 2026-12-17 (WeAreBennu/stacki-fp#175)
- Related: #170 (cold-start worker dep prebundling), #193 (Cloudflare Worker deploy), #194 (QA preview Worker), ADR 0001 (row 8a), ADR 0004

## Context

The portal uses Astro (`output: 'server'`) for authenticated pages and `/api/*` routes. Early docs listed Cloudflare Pages as the hosting target, and `frontend/astro.config.mjs` already used `@astrojs/cloudflare`, while no Wrangler config or deploy workflow existed yet (ADR 0001, row 8a).

## Decision

Deploy the portal as a Cloudflare Worker (`qp-build-sheet-portal`) in QP's Cloudflare account using `@astrojs/cloudflare` (`14.3.0`) and Wrangler (`frontend/wrangler.jsonc`), introduced in PR #193:

- Configure `frontend/astro.config.mjs` with `output: 'server'`, `session: false` (sign-in state lives in the Supabase cookie, so the adapter does not provision a Cloudflare KV namespace), and `adapter: cloudflare({ imageService: 'passthrough' })`.
- Prebundle `astro/assets/services/noop`, `astro/logger/console`, and `@sentry/astro/middleware` under `vite.environments.ssr.optimizeDeps.include` so `astro dev` does not fail on a cold dependency cache under `workerd` (PR #170).
- Set `compatibility_date` to `2026-10-23`, `compatibility_flags: ["nodejs_compat"]`, `workers_dev: true`, `preview_urls: false`, and `observability: { "enabled": true }` in `frontend/wrangler.jsonc`.
- Keep `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_ANON_KEY` as build-time variables in the `staging` GitHub environment. Store `SUPABASE_SERVICE_ROLE_KEY` as a Worker secret (`bunx wrangler secret put`), read at runtime through `process.env` (populated by `nodejs_compat`) via `getEnvVar` in `frontend/src/lib/env/validate.ts`.
- Run deploys manually via `.github/workflows/deploy.yml` (`workflow_dispatch`) using `bunx wrangler deploy -c dist/server/wrangler.json`, followed by a `/api/health` check for HTTP 200 (up to 6 attempts). Full setup steps are in `docs/hosted-supabase-runbook.md`, section 8.
- Host the standalone QA preview separately as a static-assets-only Worker (`qp-build-sheet-preview`, `frontend/wrangler.qa.jsonc`, serving `dist-qa/`), added in PR #194.

## Consequences

- Server code must run inside the Cloudflare `workerd` runtime. It cannot depend on local OS binaries or a headless browser (see ADR 0004).
- `preview_urls: false` keeps the portal at one URL rather than exposing per-version URLs, and deploys stay manual during client review.
- `SUPABASE_SERVICE_ROLE_KEY` is never written to `wrangler.jsonc` or the built bundle; if it is missing, `/api/health` reports unhealthy.
- `astro build` requires Node 22.23.4 or later (Node 24 in `deploy.yml`), or `bunx --bun astro build`.
- Older sections of `AGENTS.md` that still say Cloudflare Pages should be read as superseded by this Worker setup.
