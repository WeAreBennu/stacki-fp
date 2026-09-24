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
| client    | client1@acme.example.com      | ClientPassword123!  | Granted form A and B              |
| client    | client2@globex.example.com    | ClientPassword123!  | Granted form A only               |
| client    | client3@initech.example.com   | ClientPassword123!  | No grants, then deactivated       |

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
      The API still refuses (create form returns 403).
- [ ] admin1: can open submissions, users, audit
- [ ] admin1: `/dev/forms` - admin can see it (the Assign Access button in section 4 lives on this page)
- [ ] dev1: can reach `/dev/forms` and all admin pages
- [ ] client1 bearer token against `GET /api/submissions` returns 403

## 3. Form builder (dev1) (#80, #83)

Automated: all items except the screen reader check, `03-form-builder.spec.ts`
(Form A is built through the real builder UI and its saved schema is checked).
Manual: NVDA/VoiceOver announcement. The axe scan of the fill-out form is
`test.fail` (known bug) for new findings (progressbar name, contrast).

- [ ] Create **Form A** at `/dev/forms/new` with: text, number, unit (length), select, radio group,
      required checkbox group ("Services Required"), a `showIf` field depending on the checkbox group,
      and a file field
- [ ] Save, then Save again - URL moves to `/dev/forms/{id}/edit` and no duplicate appears in the list
- [ ] Reload the edit page - changes persisted
- [ ] Preview from `/dev/forms` opens `/forms/{id}` (no 404)
- [ ] Create **Form B** (anything small) for the access tests
- [ ] Keyboard: Tab into checkbox and radio groups, Space/arrows toggle, focus ring visible
- [ ] Screen reader (NVDA): group question is announced as the fieldset legend (manual)

## 4. Form access (#82)

Automated: all items, `04-form-access.spec.ts` (grants and revokes go through
the Assign Access dialog; direct URLs are checked in the UI and the API).

- [ ] Assign Access: grant client1 to Form A and B, client2 to Form A only, client3 nothing
- [ ] client1 `/forms` lists A and B; client2 lists only A; client3 sees an empty state
- [ ] client2 opens Form B's direct URL `/forms/{B-id}` - blocked (403 message), not just hidden
- [ ] client3 opens Form A's direct URL - blocked
- [ ] Revoke client2 from Form A - on reload client2 loses it from the list and the direct URL is blocked

## 5. Fill-out and submit (#77, #81, #85)

Automated: all items, `05-fill-submit.spec.ts` (Studio checks are done with
service-role queries; offline uses Playwright's offline mode). The `showIf`
item is `test.fail` (known bug): PR #90 (checkbox-group conditions never match) plus a new
bug where hidden required fields silently block Submit.

- [ ] client1 starts Form A, fills a few fields, refreshes - data restored from draft
- [ ] Revisit the form several times - Studio `form_drafts` shows one row for client1 + Form A
- [ ] Submit with the required checkbox group empty - visible validation error, not a silent no-op
- [ ] `showIf` field appears/disappears as the checkbox group changes; hidden required field doesn't block submit
- [ ] Unit field: enter a value in mm, switch unit, confirm conversion is correct
- [ ] File field: upload a PDF - file name shows; refresh - still there (draft stored metadata, not `{}`)
- [ ] Studio > Storage > `build-sheets`: file is under `<client1 user id>/...`
- [ ] Submit - clear success state; Studio `form_drafts` row for this form is gone (atomic submit)
- [ ] DevTools > Network > Offline, then Submit - an error alert is shown; go online, retry succeeds
- [ ] client2 fills and submits Form A so there are submissions from two clients

## 6. Client isolation

Automated: all items, `06-client-isolation.spec.ts` (app API, PostgREST and
Storage, each with client2's own token). Also covers issue #88 (clients can
insert submissions directly through RLS) as `test.fail` (known bug).

- [ ] client2 cannot see client1's submission or draft by any page or `/api/*` call
- [ ] client2 cannot read client1's uploaded file (Storage API with client2 token returns 403/404)

## 7. Admin submissions and edit dialog (#84)

Automated: all items, `07-admin-submissions.spec.ts` (admin1 and admin2 in
separate browser contexts for the conflict). Search is `test.fail` (known bug) (new bug: every
search returns 500), and so is reopening after a conflict (new bug: the dialog
reopens with stale data until the page is reloaded).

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
- [ ] Deactivate client3 - magic link / login blocked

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
