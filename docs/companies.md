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
- A client must have a company: the create form requires one, and the user
  edit (PATCH /api/users/<id>) refuses clearing a client's company or making
  a user without one a client. Staff may have none. The one deliberate way to
  leave a client without a company is Remove on the company page (#199,
  below), an explicit admin action that is audited.

## Admin pages

- `/admin/companies`: list with search, Add company.
- `/admin/companies/<slug>`: a sectioned page (Details, Clients,
  Submissions, Status). The slug is made from the name when the company is
  added and never changes, so links survive a rename.
- Delete works only for a company with no users and no submissions;
  otherwise the API answers 409 with the counts and the page offers
  Deactivate. A deactivated company is hidden from the company pickers; its
  users and submissions are kept.

## Clients of a company (#199)

`supabase/migrations/20261120120000_company_clients.sql`, the code in
`frontend/src/lib/companies/clients/` and the section in
`frontend/src/components/admin/companies/clients/`.

- **Clients section**: the company's users (`company_members()`, a service
  role function that also reads the last sign-in from `auth.users`) with
  name, email, status and last sign-in. Admins only
  (`GET /api/companies/<id>/clients`).
- **Add client**: a new client account already in the company, through
  `POST /api/users` with the company set, so the rules of User management
  apply (a temporary password in `password` mode, an invite email in
  `email_link` mode). Creating any user is now audited (INSERT, resource
  type `user`, with the company).
- **Link existing client**: a client with no company joins this one
  (`PUT /api/companies/<id>/clients/<userId>`). Only client accounts; staff
  companies are set on the Users page.
- **Move**: the same PUT on the target company, for someone who changed
  employer. The company must be active.
- **Remove**: `DELETE /api/companies/<id>/clients/<userId>` clears their
  company. They keep their account and submissions. **Deactivate account**
  in the same dialog deactivates them instead (they stay in the company).
- **Main contact**: one of the company's users (`companies.main_contact_id`,
  set with `PATCH /api/companies/<id>`). The database refuses a main contact
  from another company, and clears it when that person leaves the company
  (removed, moved or deleted). The app audits the cleared main contact as a
  company UPDATE under the admin who moved or removed them, also when the
  move was made on the Users page.
- **Audit**: linking, moving and removing are user UPDATEs of `company_id`
  (old and new); a main contact change is a company UPDATE of
  `main_contact_id`.

### A client without a company

A client an admin removed from their company cannot open, save or send the
build sheet: the load, draft save and submit answer 403 with "Your account is
not linked to a company ... Contact QP" (`frontend/src/lib/flows/companyGuard.ts`),
and the build sheet page shows that message. This is stricter than only
blocking a new draft: a submission is recorded under the submitter's
company, so one without a company could not be filed. Their draft is kept
and comes back once an admin links them again. Staff are not affected.

### Submissions stay with their company

`build_sheets.company_id` is set by a trigger when a row is inserted, from
the submitter's company at that moment, and can never change afterwards
(the trigger refuses it, the service role included). Existing rows were
backfilled from each submitter's company when the migration ran. Moving a
user therefore never moves their past submissions. Company usage (the
delete check) counts submissions by this column, and a company with
submissions cannot be deleted (`ON DELETE RESTRICT`). The column follows the
build_sheets row policies: staff read every row, a client their own; clients
write neither table.

The Submissions section shows the latest five and links
`/admin/submissions?company=<slug>`: the admin list filtered by company
(slug in the query string, never an id).

## Build sheet header prefill

The Contacts step of the shared-start module has four optional fields:
Company, Company address, Company phone and Company email. Each time a user
opens the build sheet, `frontend/src/lib/flows/headerPrefill.ts` fills them
from the user's company: the name, the billing address (the shipping address
when there is no billing one), the main phone and the main contact email. Only
the fields present in the pinned module revision are filled.

- On an existing draft only fields with no saved answer are filled, so
  details added to the company after the draft was started still arrive. A
  field the client typed in or emptied is never changed.
- The values are ordinary answers: the client may change them, and they are
  stored on the draft and the submission as entered. Editing the company
  later never changes an answer already saved.
- Your phone (#125): the user's own phone from My account fills "Your
  phone", the field right after Company phone.
- Secondary contact (#125, #199): the first secondary contact (name, email,
  phone), with "Add a secondary contact?" answered yes, is filled in this
  order of precedence:
  1. the user's own secondary contact from My account, when they saved one;
  2. otherwise the company's main contact (name and email), unless the
     person drafting is the main contact or the main contact is deactivated;
  3. otherwise nothing.
  Only filled when the pinned module has both fields.
- `supabase/migrations/20261119150000_build_sheet_company_header.sql` adds the
  three fields to an existing database as a new shared-start revision; drafts
  stay on the revisions they are pinned to.
  `supabase/migrations/20261121130000_build_sheet_own_phone.sql` does the same
  for "Your phone".

## Account contact details (#125)

Company name, address and phone belong to the company (above), so a profile
holds only person-level contact details:
`supabase/migrations/20261121120000_profile_contact_details.sql` adds
`profiles.phone` and a secondary (proxy) contact: `secondary_contact_name`,
`secondary_contact_email`, `secondary_contact_phone`. There is no company
address on a profile.

- The CHECK limits (phone 50, name 200, email 255 and email format) and the
  rules that the secondary name and email go together and a secondary phone
  needs a name are mirrored by `frontend/src/lib/validation/accountContact.ts`.
- My account (`/account`) has a Contact details section to edit them. It
  saves through `PUT /api/profile/contact`, which writes only the caller's
  own row with the service role and audits the change (UPDATE, resource type
  `profile`, old and new values).
- RLS: the columns follow the profiles row policies, so a client reads only
  their own (staff read every profile). A trigger refuses a change to them
  from any signed-in session, so the audited route is the only writer.
- The header prefill (above) reads them when a draft is opened. The values
  are stored on the draft and the submission as entered; editing the account
  later never changes an answer already saved.

### Save these changes to my account

On the last page of the build sheet, above Submit, a "Save these changes to
my account" checkbox appears when "Your phone" or the first secondary contact
on the sheet differ from the account (`frontend/src/lib/flows/headerContact.ts`).
When it is ticked, Submit first saves those values through the same audited
`PUT /api/profile/contact`, then sends the order. If the values are not
valid for the account, or the save fails, nothing is sent and a message says
to fix them or untick the box. A field the sheet has no value for (an older
module revision without "Your phone", or no secondary contact on this sheet)
keeps the account's value, so leaving the secondary contact off one sheet
does not clear it from the account. The QA preview has no account and never
shows the checkbox.

## Open questions for QP (current defaults)

- Addresses: both a billing and a shipping address are stored per company.
- Clients see only their own submissions, not their colleagues'.
