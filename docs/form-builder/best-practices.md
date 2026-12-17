# Form builder best practices

This portal feeds directly into QP manufacturing operations. Follow these rules when updating build sheet modules so you do not break in-progress drafts, flow branching, or downstream integrations.

## Understand module versioning and pinned drafts

Every time you click **Save form**, the database stores a full snapshot in `form_schema_versions` (a new revision) and writes an `UPDATE` entry to the audit log.

- A client draft saves the module revisions it started with (`module_revisions`), as long as its `flow_version` matches the current `BUILD_SHEET_FLOW.version` (currently `2`). See `frontend/src/lib/flows/draftPins.ts`.
- When `BUILD_SHEET_FLOW.version` is bumped in code, older drafts are migrated to the current layout and loaded against the latest module revisions instead of their old pins.
- Submitted build sheets keep their pinned `module_revisions` and `flow_version`, so staff can view and export an order exactly as the client filled it.
- New drafts always pick up the latest saved revision of each module, minus any step or field marked **Switched off**.

## Safe edits vs breaking changes

Safe to make directly in the builder without coordinating a code change:

- Editing **Form name**, **Description**, **Document number**, and **Revision**.
- Updating a field's **Label**, **Placeholder**, **Help text**, rich **Help**, or custom error messages.
- Adding a new optional field (or a new non-branching field).
- Reordering steps or fields when no `showIf` depends on a field being in an earlier step.
- Marking an unused or obsolete step or top-level field **Switched off**.

Changes that can break the flow, conditions, or pinned drafts:

- Deleting or renaming a saved field's **Field ID** (`id`). Existing submissions, conditions, calculations, and links reference the ID, not the label.
- Changing a field's **Type** (for example `text` to `number`, or `number` to `unit`), especially on a field referenced by `BUILD_SHEET_FLOW.guarded`.
- Removing or renaming an option `value` on a `select`, `radio`, or `checkbox` field. (You may safely rename the option `label`.)
- Changing the unit family of a `unit` field, or removing a unit still used by `minUnit`, `maxUnit`, or `calculate.unit`.

Before editing or removing any field, inspect its **Used by** list. For fields guarded by `BUILD_SHEET_FLOW` (such as `assembly_type`, `package_type`, `provider`, `decapsulation`, `die_length`, `die_width`, `die_thickness`, `final_thickness`, `package_quantity`, `die_size_x`, `die_size_y`, and `delivery_speed`), the builder and API both reject saves that remove the field, change its type, or drop a guarded option value.

## Naming field IDs and slugs

- When you add a new field, its **Field ID** automatically follows its **Label** in lowercase `snake_case` (`generateFieldId`), with `_2`, `_3` suffixes appended if a duplicate exists in the same form.
- Once you manually edit the **Field ID** or save the form, `idAuto` is stripped and the ID stops tracking the label. Keep saved IDs stable.
- Field IDs must be unique across all steps of one form or module. Separate modules may reuse the same IDs.
- A module's URL slug is generated once from its name at creation and never changes on rename, so `/forms/<slug>` and `/dev/forms/<slug>/edit` bookmarks stay valid.

## Use internal (QP only) fields and steps

Check **Internal (QP only)** (`internal: true`) on a step or top-level field when QP needs to record internal notes or data after submission:

- The server strips internal steps, internal fields, and any step rules anchored on an internal field before sending a schema to a client.
- Internal answers are stripped from client API responses, and client-submitted data cannot overwrite stored internal answers (`withStoredInternal`).
- Admins and developers fill in internal fields on the submission detail page.
- You cannot mark a single child field of a `group` as internal; mark the entire `group` internal instead.

## Document control

Use **Document number** and **Revision** in **Form details** to track QP controlled form numbers (for example `FM-1234` and `A`). The portal rejects saving a revision without a document number (`Revision cannot be set without a document number`).

## Keep ITAR-controlled data out of modules

ITAR-controlled data is out of scope for the portal and must never enter it. The portal has no confidential field flags, no field or file encryption, and no US person verification.

When a client answers Yes to `ITAR controlled?` in the start section, the portal shows an acknowledgement dialog and banner, disables file uploads (`File uploads are disabled for ITAR builds. Send ITAR files to QP separately, outside this portal.`), and skips required checks on `file` fields.

Do not add fields that ask clients to enter or upload ITAR-controlled specifications, and do not mark a field as "confidential" expecting encryption.
