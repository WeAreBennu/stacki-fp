# Portal Guides

Documentation for the QP Build Sheet Portal, split by audience.

## Guides

| Guide | Audience | Covers |
| --- | --- | --- |
| [User guide](user-guide.md) | Customers | Signing in, filling out a build sheet, drafts, submitting, history, duplicating, PDFs, and edit requests |
| [Admin guide](admin-guide.md) | QP staff (admins and developers) | Dashboard, submissions and live drafts, PDFs, edit requests, internal fields, companies, users, audit log, and API keys |
| [Operations runbook](ops-runbook.md) | Operators and developers | Cloudflare Worker deployment, health checks, Sentry, secrets rotation, rollback, incident triage, and SMTP status |

## Related documentation

These topics are documented elsewhere in the repository:

- [Auth setup](../auth-setup.md): `password` and `email_link` sign-in modes, Supabase auth hooks, email templates, and switching modes.
- [Client companies](../companies.md): company data model, permissions, client linking, and build sheet header prefill rules.
- [Hosted Supabase runbook](../hosted-supabase-runbook.md): migrations, backups, seeding build-sheet modules, bootstrapping the first admin, and database rollback.
- [REST API (v1)](../api.md): read-only integration endpoints under `/api/v1`, authentication, response shapes, and key rotation.

Form builder documentation (`docs/form-builder/README.md`) is tracked separately in issue #38 and has not been added to this repository yet.

## Training videos and sessions

Recorded walkthrough videos and live training sessions are tracked in issue #20 and have not been completed or published yet. Links will be added here once available:

- Customer walkthrough (pending, Refs #20)
- QP staff and admin walkthrough (pending, Refs #20)
