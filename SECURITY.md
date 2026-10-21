# Security Policy

## Supported versions

stacki-fp has no tagged releases yet. Only the `main` branch, and the deployment built from it, receives security fixes.

| Version | Supported |
| ------- | --------- |
| `main`  | Yes       |
| Any other branch or fork | No |

## Reporting a vulnerability

Please do not report security issues in a public place, including GitHub issues, pull requests or discussions.

Email **stilian@wearebennu.com** with:

- a description of the issue and its impact;
- the affected route, page, migration or workflow (file path or URL);
- steps to reproduce, or a proof of concept;
- any logs or screenshots that help, with secrets and personal data removed.

This repository is private, so GitHub private vulnerability reporting is not available for it. Email is the only reporting channel.

## What to expect

Security reports are handled on a best-effort basis. There are no fixed response or fix deadlines. We will:

- acknowledge your report once we have read it;
- tell you whether we can reproduce it and whether we consider it in scope;
- keep you updated while a fix is in progress, and tell you when it ships to `main`.

Please give us a reasonable chance to fix the issue before you share details with anyone else.

## Scope

In scope:

- **Astro frontend**: pages, React components and server-side page guards under `frontend/src/`.
- **API routes**: everything under `frontend/src/pages/api/`, including authentication, authorization and input validation.
- **Supabase**: Row Level Security policies, database functions, triggers and migrations under `supabase/migrations/`, and the local Supabase configuration in `supabase/` and `docker-compose.yml`.
- **CI**: the GitHub Actions workflows under `.github/workflows/`.
- Secrets or credentials committed to the repository. The Supabase local-development demo keys in `.github/workflows/ci.yml` are public and documented by Supabase, so they are not a finding.

Out of scope:

- **ITAR-controlled data.** It never enters this application: it is sent to QP separately, outside the app. Issues about handling, storing or encrypting ITAR data in stacki-fp are therefore out of scope.
- Vulnerabilities in Supabase, Cloudflare, GitHub or other third-party services themselves. Please report those to the vendor. Misconfiguration of those services by this project is in scope.
- Findings that need physical access to a user's device, or a device that is already compromised.
- Denial-of-service testing and automated scanning against hosted environments.

## Existing safeguards

For context, CI currently runs:

- `bun audit` on every push to `main` and every pull request, which fails the build on known-vulnerable dependencies. One advisory is ignored, with the reason given in `.github/workflows/ci.yml`.
- `bun outdated` to report outdated dependencies.
- Integration tests against a local Supabase instance that check RLS policies.
