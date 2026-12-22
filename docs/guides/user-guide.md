# Customer User Guide

How to sign in, complete and submit a build sheet, manage drafts, and request changes in the QP Build Sheet Portal.

## Signing in and account settings

Accounts are created by a QP administrator. Public self-signup is disabled.

### Password mode (current default)

1. Open `/auth/login` and sign in with your email and the temporary password provided by QP.
2. On first sign-in, the portal redirects you to `/auth/signup` to confirm your details and set a new password (at least 12 characters, including uppercase, lowercase, a digit, and a symbol). It must differ from the temporary password. Setting it signs out any other active sessions.
3. Once complete, you land on the build sheet (`/forms/build-sheet`).

### Email-link mode

If QP enables `email_link` mode for client accounts, you receive an invite email when your account is created and sign in using a one-time magic link from `/auth/login`. Opening the link loads `/auth/confirm`, where you must click **Continue signing in** to finish signing in. Links work in any browser and can only be used once.

### Password reset

In password mode, select **Forgot your password?** on `/auth/login` (`/auth/forgot-password`). The form displays the same confirmation message whether or not an account exists.

Sending reset emails requires custom SMTP in production. If you do not receive an email, contact your QP administrator to set a temporary password for you via **Reset password**.

### My account

Select **My account** (`/account`) in the header to update:

- **Contact details**: your phone number and an optional secondary (proxy) contact (name, email, and phone). Secondary name and email must be entered together, and a secondary phone requires a name.
- **Password** (password mode only): enter your current password and a new password. Changing it signs out your other sessions.

Your company name and details are shown read-only. Ask QP if they need to be updated.

## Starting a build sheet

Select **Build sheet** (`/forms`, which redirects to `/forms/build-sheet`). Your account must be linked to a company to open, save, or submit a build sheet.

### Start page and default unit

The **Start** page collects Contacts, Order, Delivery, and Measurements:

- **Contacts**: Company name, address, phone, and email are prefilled from your company record. Your name, email, and phone come from **My account**. If you saved a secondary contact in **My account**, it fills the first secondary contact (otherwise your company's main contact is used, if applicable). Edits here apply to this build sheet only unless you save them back on submit.
- **Order**: Payment method, optional PO number (optional for quotes, required before final build), medical job, DPAS rating, and the **ITAR controlled?** question.
- **Delivery**: Standard, Expedite, or Premium delivery speed, and whether partial shipments are acceptable.
- **Default unit of measurement**: Under **Measurements**, pick `µm`, `mm`, or `mil`. It preselects the unit on empty measurement fields that support it, except wafer diameter, which always asks for its own unit. You can change the unit on any field, and changing the default later does not alter values already entered.

### Selecting services

On the **Services** step, select the services you need:

- **Wafer prep**: back grinding to final thickness and dicing wafers into die.
- **Standard assembly**: die attach, wire bond, and sealing in an open-cavity ceramic or plastic package (OCPP / OMPP).
- **Overmold**: die attach and wire bond, then molded into a package such as QFN, DFN, or SOIC.
- **BGA / Flip chip / COB**: wire bond, flip chip, or SMT assembly on a BGA, chip on board, or other substrate.

Only sections for selected services appear. You can add up to 10 builds total on one build sheet and choose how die arrives for each build (Waffle pack, Gel-Pak, Tape, or From wafer prep).

### Repeatable groups

Sections that accept multiple entries (such as Secondary contacts) include **Add another** and row removal controls down to the minimum required row count. Some groups offer a toggle to share a single value across all rows.

### File uploads

Files upload immediately to private storage when selected, so they are preserved with your draft. Select **Remove** next to an uploaded file to detach it before submitting. File uploads are disabled when you acknowledge an ITAR-controlled build sheet.

### Pin 1 selector

In marking sections, the visual selector asks for two parts:

1. **Pin 1 corner** (package seen from the top): Top-left, Top-right, Bottom-left, or Bottom-right.
2. **Marking orientation**: 0 deg (horizontal), 90 deg (clockwise), 180 deg (upside down), or 270 deg (counter-clockwise).

A draft can store a single part, but if you select one part, both must be selected before submitting.

### Quote-stage optional fields

Fields marked with `*` are required for final build. You can still submit a build sheet for a quote when some details are not finalized yet; only questions that decide what is asked next (and service selection rules) block advancing or submitting. Where offered, tick **I'm not sure, QP will help** to flag a field for QP review instead of entering a value.

### ITAR out-of-scope notice

The portal does not store ITAR-controlled data. If you select **Yes** for **ITAR controlled?**, a dialog asks you to confirm:

- **Acknowledge**: keeps **Yes**, displays a warning banner, and disables all file uploads on this build sheet.
- **Cancel**: sets the answer to **No**.
- **Close (X), Escape, or clicking outside**: clears the answer.

Send any ITAR-controlled files or information to QP separately, outside the portal.

## Drafts and live drafts

You can keep one active build sheet draft at a time. Each draft stays pinned to the form module revisions active when you started it.

- **Autosave**: the portal saves automatically every 30 seconds and whenever you switch sections. The header shows `Draft saved HH:MM`.
- **Save Draft**: saves immediately and returns you to **Submission history** (`/submissions`).
- **Live drafts**: your in-progress draft appears in **Submissions** with status **Draft** and a **Continue** link. QP staff can also view your live draft (read-only) to help if you have questions.
- **Resuming**: open **Build sheet** (`/forms`) or select **Continue** on the draft row in **Submissions**.

## Submitting a build sheet

Navigate between pages with **Back**, **Next**, or the left-hand outline. On the final page:

1. Review any cross-sheet rule warnings shown above the submit button.
2. If you changed **Your phone** or the first secondary contact compared to **My account**, tick **Save these changes to my account** to update your profile on submit.
3. Select **Submit**. Any carried-over values from earlier sections must be confirmed first. If blocking errors remain, the portal jumps to the first page that needs attention.

After submitting, the portal generates and stores a PDF copy automatically. Select **View my submissions** to open your history.

## Viewing submission history

Select **Submissions** (`/submissions`) to view your own submissions (50 per page; you do not see colleagues' submissions). You can search by text, filter by status (draft, submitted, under review, approved, rejected), or filter by **From** and **To** dates.

Select **View** on a submitted row to open `/submissions/<reference>`. The detail page shows the document reference, status, received and updated dates, your edit requests, and a read-only preview of your submitted data.

## Duplicating a past build sheet

Open a submitted build sheet and select **Duplicate** to copy its answers into a new draft. Answers that no longer match the current form questions are omitted.

If you already have a draft in progress, a **Replace your draft?** dialog appears. Choose **Replace draft** to discard the existing draft (this cannot be undone) or **Keep my draft** to cancel.

## Adding Wafer IDs after submission

If a build sheet included Wafer prep with Wafer IDs marked unknown at submission and its status is still **Submitted**, a banner appears on the detail page with an **Add Wafer IDs** button. Selecting it opens the edit request dialog prefilled with `Add Wafer IDs for Wafer Prep:`.

## Downloading PDFs

Open a submission detail page and select **Download PDF** to open or save your copy of the build sheet.

## Requesting edits on locked submissions

Submitted build sheets are locked while QP reviews them.

- While the status is **Submitted**, select **Request an edit**, enter what should change, and select **Send request**. Check the **Your edit requests** section on the detail page to see whether a request is pending, approved, or declined, along with any **Note from QP**.
- Once the status changes to **Under review**, **Approved**, or **Rejected**, **Request an edit** is no longer available. Contact your sales rep for changes, or select **Duplicate** to start a new build sheet.

Automatic email notifications for submission status or edit requests are not yet enabled. Check your submission detail page in the portal for updates.
