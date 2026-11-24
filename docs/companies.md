# Client companies (#198)

A client company is a row in `companies`; each user points at one through
`profiles.company_id`. It replaced the free-text `profiles.company_name`.

## Data

- `supabase/migrations/20261119140000_companies.sql` creates the table: name
  (unique whatever its case), URL slug, billing and shipping address (line 1,
  line 2, city, state or region, postal code, country), main phone, main
  contact email, notes, `is_active`, timestamps. Every text but the name is
  optional. The CHECK limits are mirrored by `frontend/src/lib/companies/limits.ts`
  and the Zod schemas in `validation.ts`; a unit test keeps them equal.
- The migration made one company per distinct trimmed, case-insensitive
  `company_name` (the spelling most users had), linked the profiles, and
  dropped `company_name`.
- `profiles.company_id` is `ON DELETE RESTRICT`: a company with users cannot
  be deleted.

## Who may do what

| | Read | Add, edit, deactivate, delete |
|---|---|---|
| Admin | every company | yes |
| Developer | every company | no (only admins manage users and companies) |
| Client | their own company | no |

- RLS enforces this on the table; the API routes (`/api/companies*`) check
  the role again and write through the service role, auditing every change
  in `audit_log` (resource type `company`).
- Nobody changes their own company. A trigger refuses a `company_id` change
  from a signed-in user who is not an admin, and My account and the
  first-time account step show the company read-only. An admin sets it when
  creating or editing a user (also on staff accounts).
- A client must have a company: the create form requires one, and the API
  refuses clearing a client's company or making a user without one a client.
  Staff may have none.

## Admin pages

- `/admin/companies`: list with search, Add company.
- `/admin/companies/<slug>`: a sectioned page (Details, Status). The slug is
  made from the name when the company is added and never changes, so links
  survive a rename. #199 adds Clients and Submissions sections
  (`CompanySection`).
- Delete works only for a company with no users and no submissions;
  otherwise the API answers 409 with the counts and the page offers
  Deactivate. A deactivated company is hidden from the company pickers; its
  users and submissions are kept.

## Build sheet header prefill

The Contacts step of the shared-start module has three optional fields:
Company, Company address and Company phone. When a user opens the build
sheet and has no draft yet, `frontend/src/lib/flows/headerPrefill.ts` fills
them from the user's company: the name, the billing address (the shipping
address when there is no billing one) and the main phone. Only the fields
present in the pinned module revision are filled.

- An existing draft is never changed: the prefill runs only when there is no
  draft.
- The values are ordinary answers: the client may change them, and they are
  stored on the draft and the submission as entered. Editing the company
  later never changes a draft or a submission.
- #125 adds the person-level fields (own phone, secondary contact) by
  extending `HeaderSource` and `headerValues` in the same file.
- `supabase/migrations/20261119150000_build_sheet_company_header.sql` adds the
  three fields to an existing database as a new shared-start revision; drafts
  stay on the revisions they are pinned to.

## Open questions for QP (current defaults)

- Addresses: both a billing and a shipping address are stored per company.
- Clients see only their own submissions, not their colleagues'.
