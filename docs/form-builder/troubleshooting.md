# Form builder troubleshooting

This page lists exact messages returned by the form builder UI and `/api/forms/*` endpoints, along with their causes and fixes.

## Save blocked errors

| Message | Cause | Fix |
| --- | --- | --- |
| `Form name is required` | **Form name** is blank. | Enter a name (1 to 255 characters) and save again. |
| `At least one step is required` | The module has zero steps. | Click **Add step** before saving. |
| `Field ID "<id>" is used more than once in this form` | Two top-level fields share the same ID (even in different steps). | Change one of the IDs. The field card also shows `Another field in this form already uses this ID.` |
| `Broken references: <by> (<kind>) reads <ref>` | A condition, calculation, link, or rule points to a local `<step>.<field>` that no longer exists. | Update or delete the listed reference, then save. |
| `Used by the build sheet flow: <label> (<step>.<field>)` | A guarded field in `BUILD_SHEET_FLOW.guarded` is missing, has a different `type`, or is missing a required option `value`. | Restore the field ID, type, and required option values. |
| `Revision cannot be set without a document number` | **Revision** is filled in while **Document number** is empty. | Add a **Document number** or clear **Revision**. |
| `The build sheet flow is defined in code` | A client attempted `PUT` or `rollback` against a `flow` row. | Edit the individual modules under `/dev/forms` (**Modules** tab) instead. |
| `Validation failed` | Server-side Zod validation rejected the payload (HTTP 400). | Inspect the browser network response `details` array for the specific issue (for example an empty step title, empty rule message, invalid formula, or a string exceeding max length). |
| `You must be signed in to save forms` | Your Supabase auth session expired or is missing. | Sign in again (copy unsaved changes first) and retry. |

## Delete blocked errors

- `Cannot delete the last step`: a module must keep at least one step.
- `This field cannot be deleted while it is used:` (or `This step cannot be deleted while it is used:`): another field, step, rule, sum check, or the build sheet flow reads it. Remove the listed references first, or check **Switched off** instead.
- `This module is used by the build sheet flow` (HTTP 409 on **Delete form**): active flow modules cannot be deleted. Leave the module in place and switch off unused fields or steps.
- `The build sheet flow cannot be deleted` (HTTP 409): the main flow row cannot be deleted.
- `Forbidden: insufficient role` (HTTP 403): deleting forms requires the `developer` role. Editing non-module rows also requires `developer` (though `flow` rows cannot be updated).

## Unit, group, and help errors

- `These units mix <families>. All units of a field must measure the same thing.`: you combined units from different catalog families (for example `mm` and `g`). Remove the mismatched unit.
- `<label>: the <min\|max\|result> unit "<unit>" is not one of its units`: a limit or calculated result unit was removed or renamed from **Units**. Select a listed unit.
- `A group needs at least one child field`: add at least one child field under **Child fields**.
- `minRows cannot be greater than maxRows`: lower **Minimum rows** or raise **Maximum rows** (max `25`).
- `A column must add up to a field` is disabled with `Needs a number child field and a number field in this step.`: add a `number` child inside the group and a `number` field on the same step.
- `Row toggle "<label>" uses a child field that does not exist: <id>` (or similar for row rule or column total): reselect an existing child column after renaming or deleting a child field.
- `The image is too large (at most about 500 KB).`: compress or resize the image so its base64 data URL is at most 700,000 characters.
- `Describe the image for screen reader users.`: fill in **Alt text (required)** below the uploaded help image.

## Conditional logic and preview issues

- `Saved operator is not valid for this field type. Choose a condition above.`: the target field's type changed (or a schema was edited externally) leaving an incompatible operator. Pick a valid operator from **Condition**.
- `Saved value needs to be reselected for this field type.`: a single checkbox condition has a non-boolean saved value. Select `True` or `False`.
- **A field is missing from the Field dropdown**: the picker only includes fields from earlier steps that have a valid operator. `file`, `unit`, `info`, and `pin1_orientation` are excluded, and fields on the same or later steps are excluded.
- **A conditional field stays hidden in Live preview**: preview uses an empty flow scope, so `start.*`, `build.meta.*`, and `build.<module>.*` references resolve as unanswered. Save the module and test in `/forms/build-sheet`.
- **A newly switched-off field still shows on an existing client draft**: drafts are pinned to the module revision they started with (while their `flow_version` is current). New drafts will omit the switched-off field.

## Missing UI controls

Some features exist in the runtime and API but have no creation UI in the builder:

- **Version history and rollback**: use `GET /api/forms/{id}/versions` and `POST /api/forms/{id}/rollback`.
- **Adding a new step rule**: only existing rules appear under **Rules** (where you can edit severity/message or delete). Add new rules in code or via the API.
- **Adding a `pin1_orientation` field, `calculate` formula, or `linkedTo` link**: configure in code or via the API.
