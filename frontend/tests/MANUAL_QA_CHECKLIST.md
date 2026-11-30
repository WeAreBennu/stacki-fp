# Manual QA Checklist

Covers PRs #67, #73, #77, #80-#85, with 3 accounts per role.

Most items are automated by the opt-in Playwright suite in
`frontend/tests/e2e/qa/` (one spec file per section below, one `test()` per
checklist line, same wording). Each section notes what is automated and what
still needs a human. Run it against the local stack:

```bash
docker compose up -d              # local Supabase + MailHog
cd frontend && bun run dev        # app on http://localhost:4321
bun run test:e2e:qa               # from frontend/, in a second terminal
```

The suite seeds the accounts itself (`scripts/seed-qa-users.ts`), creates its
own forms and submissions (names start with `e2e-`), and removes them after.
It is not part of `bun run test:e2e` or CI, which have no seeded accounts.

In the report: `test.fail` = known bug, confirmed on every run. The test
asserts the correct behavior and its title ends in `(known bug #N)`; it
passes while the bug reproduces and turns red once the bug is fixed, at
which point remove `.fail` to make it a regular test. `skip` with
`manual:` = needs a human.

## Accounts

Seeded (idempotently, and reset to this state) by
`bun run scripts/seed-qa-users.ts`:

| Role      | Email                         | Password            | Used for                          |
|-----------|-------------------------------|---------------------|-----------------------------------|
| developer | dev1@qp.local                 | DevPassword123!     | Primary form builder              |
| developer | dev2@qp.local                 | DevPassword123!     | Concurrency partner, sign-out     |
| developer | dev3@qp.local                 | DevPassword123!     | Role-change target (section 10)   |
| admin     | admin1@qp.local               | AdminPassword123!   | Primary reviewer                  |
| admin     | admin2@qp.local               | AdminPassword123!   | Concurrency partner (section 7)   |
| admin     | admin3@qp.local               | AdminPassword123!   | Deactivation target (section 10)  |
| client    | client1@acme.example.com      | (email link only)   | Granted form A and B              |
| client    | client2@globex.example.com    | (email link only)   | Granted form A only               |
| client    | client3@initech.example.com   | (email link only)   | Deactivated during the run        |

- App: http://localhost:4321 - MailHog: http://localhost:8025 - Studio: http://localhost:3000
- Use a separate browser profile or private window per account when testing two at once
  (sessions live in localStorage, so tabs in one profile share a login).

---

## 1. Auth (#67)

Automated: all items, `01-auth.spec.ts` (the magic link round trip reads the
email from MailHog; it needs the GoTrue mailer URLs from PR #89).

- [ ] Password login works for dev1, admin1 (staff use password)
- [ ] Magic link for client1: Magic Link tab, request, open link from MailHog, lands on `/forms`
- [ ] Magic link for an email with no account (e.g. nobody@example.com) does NOT create an account
- [ ] Refresh mid-session stays logged in
- [ ] Sign out clears the session; revisiting `/admin` then redirects to `/auth/login`
- [ ] Logged out: `/admin`, `/admin/users`, `/forms` redirect to login, not a blank page
- [ ] Known gap, just confirm: `/auth/signup` is an unwired mockup (not expected to work)

## 2. Role boundaries

Automated: all items, `02-role-boundaries.spec.ts`. The `/dev/forms` guard for
clients is `test.fail` (known bug) (known bug: no `RequireAuth` on the `/dev/forms` pages).

- [ ] client1: `/admin`, `/admin/submissions`, `/admin/users`, `/admin/audit` are redirected/blocked
- [ ] client1: `/dev/forms` - **known bug**: page has no `RequireAuth` guard, so it renders.
      The API still refuses (a module update returns 403).
- [ ] admin1: can open submissions, users, audit
- [ ] admin1: `/dev/forms` - admin can see the build sheet and its modules, and can edit a module
- [ ] dev1: can reach `/dev/forms` and all admin pages
- [ ] client1 bearer token against `GET /api/submissions` returns 403

## 3. Form builder (dev1) (#80, #83, #181)

The builder edits only the 15 build sheet modules and the build sheet flow.
There is no page for creating a form: `/dev/forms/new` is gone. The flow is
defined in code, so it can be previewed but not edited or rolled back.

Automated: all items except the screen reader check, `03-form-builder.spec.ts`
(a module fixture is edited through the real builder UI and its saved schema
is checked).
Manual: NVDA/VoiceOver announcement.

- [ ] `/dev/forms` shows two tabs: **Build sheet** (the QP Build Sheet flow, with Preview only)
      and **Modules** (each module with Edit only). No New form, New module or Assign Access buttons
- [ ] An ordinary form row (kind `form`) is not listed, and its `/dev/forms/{slug}/edit` URL redirects to `/dev/forms`
- [ ] Edit a module: add text, number, unit (length), select, radio group, required checkbox group
      ("Services Required"), a `showIf` field depending on the checkbox group, and a file field; Save
      shows "Form saved."
- [ ] The live preview shows every step of the module in the build sheet's two-column layout;
      `showIf` fields react to answers typed in the preview
- [ ] Reload the edit page - changes persisted
- [ ] Removing or retyping a field the build sheet flow depends on is refused with
      "Used by the build sheet flow: ..."
- [ ] Revisions: an edit adds a revision; rolling back restores it as a new revision
- [ ] admin1 can edit and roll back a module; the flow's edit page only says it is defined in code
- [ ] Preview on the Build sheet card opens `/forms/build-sheet` (no 404)
- [ ] Screen reader (NVDA): group question is announced as the fieldset legend (manual)

## 4. Form access (#82, #181)

Per-form grants are gone (`form_permissions` was dropped). Access is decided
by role: every active client can open and fill the build sheet; admins and
developers can open every row. A client never sees modules or ordinary forms.

Automated: `02-role-boundaries.spec.ts`, `21-coverage-gaps.spec.ts`,
`13-build-sheet-flow.spec.ts`.

- [ ] client1, client2 and client3 can each open `/forms/build-sheet` without any setup
- [ ] A client opening a module's or an ordinary form's `/forms/{slug}` URL is blocked (not found)
- [ ] `GET /api/forms` with a client token lists only the build sheet flow
- [ ] A client token against `PUT /api/forms/{id}/update`, `GET .../versions` and `POST .../rollback` returns 403

## 5. Fill-out and submit (#77, #81, #85)

Clients fill only the build sheet. Automated: `13-build-sheet-flow.spec.ts`
(Studio checks are done with service-role queries).

- [ ] client1 opens `/forms/build-sheet`, fills a few fields, refreshes - answers restored from draft
- [ ] Revisit the build sheet several times - Studio `form_drafts` shows one row for client1 + the build sheet
- [ ] Next on a page with an empty required field shows a visible error and moves focus to it
- [ ] `showIf` fields appear/disappear as answers change; a hidden required field doesn't block submit
- [ ] Unit field: enter a value in mm, switch unit, confirm conversion is correct
- [ ] File field: upload a PDF - file name shows; refresh - still there (draft stored metadata, not `{}`)
- [ ] Studio > Storage > `build-sheets`: file is under `<client1 user id>/...`
- [ ] Submit - clear success state; Studio `form_drafts` row for the build sheet is gone (atomic submit)
- [ ] DevTools > Network > Offline, then Submit - an error alert is shown; go online, retry succeeds
- [ ] client2 fills and submits the build sheet so there are submissions from two clients

## 6. Client isolation

Automated: all items, `06-client-isolation.spec.ts` (app API, PostgREST and
Storage, each with client2's own token). Also covers issue #88 (clients can
insert submissions directly through RLS) as `test.fail` (known bug).

- [ ] client2 cannot see client1's submission or draft by any page or `/api/*` call
- [ ] client2 cannot read client1's uploaded file (Storage API with client2 token returns 403/404)

## 7. Admin submissions and edit dialog (#84)

Automated: all items, `07-admin-submissions.spec.ts` (admin1 and admin2 in
separate browser contexts for the conflict). Search is `test.fail` (known bug)
(new bug: every search returns 500).

- [ ] admin1 `/admin/submissions` lists both clients' submissions with correct emails
- [ ] Search and status filters work, and combine
- [ ] Export CSV matches the filtered view
- [ ] Bulk-select two rows, bulk status update applies to both
- [ ] Open a submission, change status, blank edit reason, Save - blocked "Edit reason is required"
- [ ] With reason - saves, dialog closes, list shows new status
- [ ] **Conflict**: admin1 and admin2 (separate profiles) open the same submission. admin1 saves a change.
      admin2 then saves - 409 conflict shown with latest data, no silent overwrite
- [ ] After the conflict, reopening shows the latest state

## 8. Version history (#45)

Automated: all items, `08-version-history.spec.ts`. The dialog has no
form_data editor, so the form_data edit is made through
`PATCH /api/submissions/{id}` as admin1 and then checked in the dialog.

- [ ] Edit a submission's form_data with a reason - new entry under "Show version history"
- [ ] Status-only edit - no new version entry (audit log only)
- [ ] Submission never edited - version history shows an empty state, not an error

## 9. Audit log (`/admin/audit`)

Automated: all items, `09-audit-log.spec.ts` (the spec makes its own admin1 and
admin2 edits, so it does not depend on sections 7-8).

- [ ] Each edit from sections 7-8 has an entry with the right actor (admin1 vs admin2), action, old/new data
- [ ] Filters narrow results; old/new data is readable

## 10. User management and deactivation (#73)

Automated: all items, `10-user-management.spec.ts` (serial; restores dev3,
admin3 and client3 afterwards). There is no role editor in `/admin/users`, so
the role change goes through `PATCH /api/users/{id}`. The dev3 item is `test.fail` (known bug)
(new bug: password login always goes to `/admin/users`, so a client bounces to
the login page instead of landing on `/forms`).

- [ ] admin1 `/admin/users` shows all 9 accounts with correct roles
- [ ] Change dev3 to client - dev3 re-logs in, loses admin pages, lands on `/forms`
- [ ] Deactivate admin3 while admin3 is logged in elsewhere - their next API call fails and login is blocked
- [ ] Deactivate client3 - password login blocked (email-link mode: magic link blocked, see 22-email-links)

## 11. Cross-cutting

Automated: console errors and the 375px viewport, `11-cross-cutting.spec.ts`.
Manual: dark mode (visual judgement) and Sentry (needs a DSN and the Sentry
dashboard). `test.fail` (known bug): the `/admin` dashboard health-check error, sideways
scrolling of `/admin/submissions` at 375px, the Sign out button covering Save
Form, and the permanent error screen after one failed fetch on the audit and
submissions pages (known).

- [ ] No console errors on any page for dev1, admin1, client1
- [ ] Dark mode renders correctly on every page above (manual)
- [ ] 375px viewport: submissions table, form builder, fill-out form all usable
- [ ] Sentry (if DSN configured locally) captures a server error without leaking details to the client (manual)

## Findings log

| # | Section | Account | Expected | Actual | Severity |
|---|---------|---------|----------|--------|----------|
|   |         |         |          |        |          |
