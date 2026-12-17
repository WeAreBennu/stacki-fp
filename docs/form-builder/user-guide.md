# Form builder user guide

Use `/dev/forms` to edit build sheet modules. Every page URL uses a human-readable slug (for example, `/dev/forms/die-info/edit`) rather than a database ID. Old ID-based links redirect with HTTP 301 to the slug URL.

## Open a module

1. Go to `/dev/forms`.
2. Check the two tabs:
   - **Build sheet** shows the build sheet flow card with a **Preview** button that opens `/forms/build-sheet` in a new tab. It has no edit button because the flow is defined in code.
   - **Modules** lists each reusable module with its version, step count, field count, and creation date.
3. Click **Edit** on a module card to open `/dev/forms/<slug>/edit`.

If you open the flow's edit URL directly, the page displays: `The build sheet flow is defined in code. Edit its modules from the Modules tab.`

## Edit form details

The **Form details** card at the top of the left pane holds module metadata:

- **Form name** (required, up to 255 characters). Renaming a module updates the display name only; its URL slug stays the same.
- **Description** (optional, up to 2000 characters).
- **Document number** (optional, up to 50 characters, for example `FM-1234`).
- **Revision** (optional, up to 10 characters, for example `A`). You cannot save a revision without a document number.

## Manage steps and fields

Steps appear under **Steps** in the left pane. Each step card has controls to expand or collapse it, move it up or down, and delete it.

1. Click **Add step** to append a new step, then enter a **Step title**, optional **Description**, and optional **Section help**.
2. Click **Add field** inside a step to add a text field named `New Field`.
3. Set the field's **Label**, **Type**, **Field ID**, optional **Placeholder**, and **Help text**.
4. Use the arrow buttons on a field card to reorder it within the step, or click **Delete** to remove it.

You cannot delete the last remaining step of a module. Attempting to do so shows `Cannot delete the last step`.

## Use the live preview

The right pane shows **Live preview** (`Changes update as you type.`). It renders the active steps and fields using the same `StepFields` two-column layout as the build sheet runner.

Keep four preview limits in mind:

- Answers typed in preview stay in browser memory and are never saved.
- Switched-off steps and fields are omitted from preview.
- The first step always displays.
- Preview runs against an empty flow scope, so references to other sections (`start.*`, `build.meta.*`, `build.<module>.*`) resolve as unanswered. To test cross-section logic, save your change and open **Preview** on the **Build sheet** tab (`/forms/build-sheet`).

## Check dependencies before deleting

Each top-level field card shows a **Used by** list (or `Not used by other fields.`). It lists every reference inside the module and across the build sheet flow, labeled by type:

- `condition` (field, step, group child, or option `showIf`)
- `calculation` (formula or declared dependency)
- `linked value` (`linkedTo.ref` or `linkedTo.when`)
- `rule` (step rule anchor or operand)
- `sum check` (group `sumOf.equalsField`)
- `build sheet flow` (other sections or guarded fields in `BUILD_SHEET_FLOW`)

If you click **Delete** on a field or step that still has references, the builder blocks removal and displays the list of dependents. Remove those references first, or switch the item off instead.

## Switch a field or step off safely

Check **Switched off** on a step or top-level field to retire it without deleting it:

- New drafts leave the step or field out.
- Orders already started or submitted stay pinned to their earlier revision and keep showing it.
- You can uncheck **Switched off** later to restore it.

## Save a new version

Click **Save form** in the header (or **Cancel** to go back without saving). Before calling the API, the builder checks that the form name is non-empty, at least one step exists, all field IDs are unique across the form, no local references are broken, and no guarded flow fields are violated.

Saving sends `PUT /api/forms/{id}/update`. The database updates the form and writes a snapshot row in `form_schema_versions` inside one transaction (`update_form_schema_with_version`), then writes an `UPDATE` entry to the audit log. When saving finishes, the banner shows `Form saved.` for 3 seconds.

## Delete a form or module

Click **Delete form** in the header and confirm in the dialog. This calls `DELETE /api/forms/{id}`, which is a **developer-only** soft delete. Submissions, revisions, and the slug remain stored, and the form leaves all lists.

The API rejects deletion with HTTP 409 for the build sheet flow (`The build sheet flow cannot be deleted`) and for any module used by it (`This module is used by the build sheet flow`).

## View revision history and roll back

The builder UI does not include a version history panel or rollback button. Use the internal API routes with a valid `admin` or `developer` session (and the module's UUID `id`):

- List revisions (newest first): `GET /api/forms/{id}/versions`
- Restore an earlier revision: `POST /api/forms/{id}/rollback` with JSON body `{"revision": 3, "edit_reason": "Optional note"}`

Rolling back does not erase newer revisions. It writes the restored snapshot as a new revision (default reason: `Rollback to revision <n>`) and records an `UPDATE` audit entry. For modules, rollback also runs the flow guard and returns HTTP 400 if the target revision is missing a field, type, or option required by `BUILD_SHEET_FLOW`.
