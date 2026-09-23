# Manual QA Checklist

Ad-hoc checklist for manually walking the current feature set. Not a
replacement for the automated suite (`bun run test`) - this is for things
that need a human eyeball (visual layout, cross-role behavior, race
conditions) or that aren't covered by tests yet.

## Test accounts

Seeded via `bun run scripts/seed-users.ts` (requires local Docker stack up,
see `LOCAL_DEVELOPMENT.md`):

| Role      | Email               | Password           |
|-----------|---------------------|---------------------|
| developer | dev@qp.local         | DevPassword123!    |
| admin     | admin@qp.local       | AdminPassword123!  |
| client    | client@example.com   | ClientPassword123! |

MailHog (magic links / confirmation emails): http://localhost:8025

---

## 1. Auth

- [ ] Login with each of the 3 seeded accounts (password)
- [ ] Magic link login: request link, retrieve from MailHog, click through, lands authenticated
- [ ] Logout clears session; hitting a protected page after logout redirects to `/auth/login`
- [ ] Signup creates a new user with `client` role by default
- [ ] Refreshing the page mid-session keeps you logged in (session persists)
- [ ] Hitting `/admin`, `/dev/forms`, `/forms` while logged out redirects to login, not a blank/broken page

## 2. Role-based access boundaries

- [ ] `client` cannot reach `/admin`, `/admin/submissions`, `/admin/users`, `/admin/audit`, `/dev/forms` (redirected or 403, not a silent blank page)
- [ ] `client` cannot call admin API routes directly (e.g. `GET /api/submissions`, `PATCH /api/submissions/:id`) - confirm via browser devtools network tab or curl with the client's bearer token, expect 403
- [ ] `admin` can reach submissions/users/audit but NOT `/dev/forms` (form builder is developer-only)
- [ ] `developer` can reach `/dev/forms` and everything `admin` can
- [ ] A `client` can only ever see/submit their own submissions, never another client's

## 3. Form builder (developer)

- [ ] Create a new form from `/dev/forms/new`, add a mix of field types (text, number, checkbox group, radio group, select, conditional `showIf` field)
- [ ] Save the form, then hit Save again on the same form - confirm it updates the existing row, does NOT create a duplicate
- [ ] "Preview" button on `/dev/forms` renders the form as a client would see it
- [ ] Edit an existing form (`/dev/forms/[id]/edit`), confirm changes persist after reload
- [ ] Checkbox/radio group fields: keyboard nav (tab/arrow keys) and screen-reader labelling work (fieldset/legend, not a floating label)
- [ ] Required checkbox-group field blocks submit when nothing is checked (empty array counts as empty)
- [ ] Conditional (`showIf`) fields show/hide correctly as the dependency field changes
- [ ] Unit conversion fields (length) convert correctly between units

## 4. Form access permissions (admin)

- [ ] From form management/index, assign a specific client user access to a form
- [ ] That client can now see and start the form under `/forms`
- [ ] A client NOT assigned to a form cannot access it (direct URL to `/forms/[id]` should be blocked, not just hidden from the list)
- [ ] Removing a client's access revokes their ability to open the form

## 5. Client fill-out + submit flow

- [ ] Client logs in, sees only forms they have access to under `/forms`
- [ ] Starting a form creates/reuses a single draft (confirm only one draft per form per user, no duplicates on repeated visits)
- [ ] Autosave: fill a few fields, refresh the page, confirm data is still there
- [ ] Hitting Submit on a complete form shows a clear success state
- [ ] Hitting Submit with required fields missing shows validation errors, does not silently no-op
- [ ] Simulate a submit failure (e.g. kill the network tab request) - confirm an error is surfaced to the user, not a silent failure

## 6. Admin submissions list (`/admin/submissions`)

- [ ] All submissions are listed, with correct user email/role per row
- [ ] Search filters by content
- [ ] Status filter buttons (draft / submitted / under review / approved / rejected) filter correctly and combine with search
- [ ] Pagination works with 100+ submissions (bulk-create via `scripts/seed-submissions.ts` if needed to get past one page)
- [ ] Export CSV downloads a correctly-formatted file matching the current filtered view
- [ ] Bulk-select + bulk status update applies to all selected rows

## 7. Submission edit dialog (admin/developer) - #10 / #45

- [ ] Open a submission, change status, leave edit reason blank, hit Save - blocked with "Edit reason is required"
- [ ] Change status + fill in edit reason, Save - submission updates, dialog closes, list refreshes with new status
- [ ] Edit review notes only (no status change) + edit reason, Save - persists correctly
- [ ] Check `/admin/audit` after any edit - a new audit_log entry exists with the correct user, action, old/new data
- [ ] **Concurrency conflict**: open the same submission in two browser tabs (or as admin + developer), change status in tab A and save, then try to save a change in tab B (still showing the old version) - expect a 409 conflict message with the latest data shown, not a silent overwrite
- [ ] After a conflict, closing and reopening the submission shows the correct latest state

## 8. Version history - #45

- [ ] Edit a submission's `form_data` (not just status) with an edit reason - confirm a new entry appears under "Show version history" in the edit dialog
- [ ] A status-only edit does NOT create a version history entry (only audit log)
- [ ] "Show version history" on a submission with no form_data edits shows the empty state, not an error

## 9. Audit log viewer (`/admin/audit`)

- [ ] Log entries render with correct actor, action, resource, timestamp
- [ ] Filters (if present) narrow results correctly
- [ ] Old data / new data are viewable and legible (not just raw JSON dumped unreadably)

## 10. User management (admin) (`/admin/users`)

- [ ] List shows all users with correct roles
- [ ] Role changes persist and immediately affect what that user can access on next login
- [ ] Deactivating a user blocks their login

## 11. Cross-cutting / regression

- [ ] No console errors on any page for any of the 3 roles
- [ ] Dark mode renders correctly on every page touched above (app is dark-first)
- [ ] Mobile viewport (~375px) doesn't break the submissions table, form builder, or fill-out form
- [ ] Sentry captures a deliberately-triggered server error (check Sentry dashboard) without leaking raw error details to the client response
