# QP Staff and Admin Guide

How QP admins and developers review submissions, manage edit requests, update internal fields, and administer companies, users, audit logs, and API keys.

## Roles and access

Staff always sign in with a password at `/auth/login`, even when clients use `email_link` mode.

| Area | Route | Admin | Developer |
| --- | --- | --- | --- |
| Dashboard | `/admin` | Yes | Yes |
| Submissions | `/admin/submissions` | Yes | Yes |
| Build sheet | `/forms` | Yes | Yes |
| Audit log | `/admin/audit` | Yes | Yes |
| Forms (list and edit) | `/dev/forms`, `/dev/forms/<slug>/edit` | Yes | Yes |
| Other `/dev/*` routes | `/dev/*` | No | Yes |
| Users | `/admin/users` | Yes | No |
| Companies | `/admin/companies`, `/admin/companies/<slug>` | Yes | No |
| API keys | `/admin/api-keys` | Yes | No |

After signing in, admins land on `/admin/users` and developers land on `/admin`.

## Submission dashboard

Open **Dashboard** (`/admin`) for an overview of:

- **System health**: displays **System healthy**, **System degraded**, or **System unhealthy** in the header.
- **Submission queue**: counts by status (draft, submitted, under review, approved, rejected). **Submitted** is highlighted when items are waiting for review. Selecting any count opens `/admin/submissions?status=<status>`.
- **Latest submissions**: recent rows with short ID, client email, document reference, status, and received date.
- **Totals**: total submissions, user accounts, active accounts, and deactivated accounts.

## Viewing, filtering, and searching submissions

Open **Submissions** (`/admin/submissions`) to browse all customer submissions (50 per page).

- **Search**: submit text in the search box to match submissions.
- **Status filter**: toggle one or more status chips (draft, submitted, under review, approved, rejected).
- **Company filter**: filter by a single company using `/admin/submissions?company=<slug>` (linked from each company's page).
- **Export CSV**: downloads the currently displayed page with columns `ID`, `User Email`, `Status`, `Created At`, and `Company`.
- **Bulk status updates**: select one or more submitted rows on the current page, choose a new status (**Under review**, **Approved**, or **Rejected**), and click **Update status**. Selections clear when you search, filter, or change pages.

### Live drafts

In-progress customer drafts appear in the list with status **Draft**. They cannot be selected for bulk status updates. Opening a live draft shows **Draft details** in read-only mode with the last saved time and current answers. Status editing, PDF downloads, internal fields, edit requests, and version history are not available until the customer submits.

## Viewing customer vs internal PDFs

Open any submitted row to display **Submission details**. In the dialog footer:

- **Download PDF**: downloads the customer copy (excludes QP-only internal fields and review notes).
- **Download PDF (internal copy)**: downloads the QP internal copy, including internal/staff-only answers.

## Editing submissions and conflict handling

Inside **Submission details**, you can update **Status**, **Review notes**, and **Form data**.

1. Make your changes.
2. Enter **Reason for this edit** (required). The reason is saved with the audit log and shown in **Version history** at the bottom of the dialog.
3. Click **Save**.

If another staff member saves a newer version while your dialog is open, the save is rejected and displays a conflict panel showing the latest version number, status, and notes. Choose **Reload latest version**, **Overwrite with my changes**, or **Keep editing**.

## Reviewing edit requests

Submissions with open customer requests display an **Edit requested** badge in the submission list.

1. Open **Submission details** and click **Show edit requests** (the button displays the pending count).
2. For a pending request, optionally enter a **Note to the client (optional)** (visible to the customer on their submission page).
3. Click **Approve** or **Decline**.

Approving an edit request does not edit the submission automatically. After approving, click **Use for edit** to copy a reference to the request into **Reason for this edit**, update **Form data** as needed, and click **Save**.

## Internal (staff-only) fields

When a build sheet includes QP-only fields, an **Internal fields (QP only)** panel appears inside **Submission details** (not shown on live drafts). Customers never see these fields.

Internal fields keep a separate version counter from the main submission. Enter a **Reason for this change** and click **Save internal fields**. If someone else saved newer internal values first, click **Load their values** before saving again.

## Company and contact management

Admin-only at `/admin/companies`. See [Client companies](../companies.md) for full rules and prefill details.

- Search companies or click **Add company**.
- Open a company (`/admin/companies/<slug>`) to view **Details**, **Clients**, **Submissions** (latest five, linking to `/admin/submissions?company=<slug>`), and **Status**. The slug never changes on rename.
- In **Clients**, use **Add client** (creates a new client account in the company), **Link existing client** (assigns a client who has no company), **Move** (transfers a client to another active company), or **Remove** (clears their company while keeping their account and past submissions; the dialog also offers **Deactivate account**). A client removed from their company cannot open, save, or submit a build sheet until linked again.
- Set one company member as **Main contact**. It is cleared automatically if that user leaves the company.
- **Delete** is allowed only when a company has no users and no submissions. Otherwise, **Deactivate** hides it from pickers while preserving existing records.

## User management

Admin-only at `/admin/users`. See [Auth setup](../auth-setup.md) for auth modes and switching procedures.

- **Create user**: in `password` mode, set a temporary password (at least 12 characters, upper, lower, digit, symbol) and share it out of band. In `email_link` mode, client accounts receive an invite email. Clients require a company; staff may have none.
- **Edit**: update first and last name, job title, company, and sign-in email (email changes require a second confirmation step).
- **Role**: switch between **Client**, **Admin**, and **Developer**.
- **Reset password**: sets a new temporary password, requires a password change on next sign-in, and revokes existing refresh tokens. Hidden for clients in `email_link` mode.
- **Deactivate / Reactivate**: blocks or restores sign-in and token refresh. Changes take effect on the user's next request.
- **Delete**: removes the user account.

Admins cannot change their own role or active status, nor deactivate or delete themselves.

## Audit log viewer

Available to admins and developers at `/admin/audit` (50 entries per page).

- Filter by date range (**From** / **To**), **Action** (`INSERT`, `UPDATE`, `DELETE`, `VIEW`), and **Resource** (`user`, `submission`, `form`, `profile`, `company`, `permission`, `api_key`).
- Click **View details** on any row to inspect the before and after field diff.
- Click **Export CSV** to download the current page (`ID`, `User`, `Action`, `Resource Type`, `Resource ID`, `Created At`).

## API keys

Admin-only at `/admin/api-keys`. The portal provides a read-only REST API under `/api/v1` for QP integrations (such as an ERP). It returns the staff view of submissions, including internal data and internal PDFs. The OpenAPI 3.1 schema is available at `GET /api/v1/openapi.json` without a key.

- Click **Issue key** and name it after the calling system. Copy the key immediately (`qpk_` followed by 43 characters); it is shown once only and only its SHA-256 hash is stored.
- Keys do not expire automatically. Click **Revoke** to stop a key immediately (cannot be undone).
- To rotate without downtime, issue a new key, update the calling system, confirm **Last used** updates, then revoke the old key.

See [REST API (v1)](../api.md) for endpoints, query parameters, and `curl` examples.

## Form builder

Admins and developers can view and edit build sheet modules under **Forms** (`/dev/forms`). Detailed form builder documentation is tracked separately in issue #38.
