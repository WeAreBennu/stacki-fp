# Form builder FAQ

### Why can I not edit the build sheet flow on the Build sheet tab?

The flow layout, section order, section branching, and guarded fields live in code (`frontend/src/lib/flows/buildSheet.ts`). Only its reusable modules are edited in the builder UI, under the **Modules** tab. Opening the flow's edit URL directly shows a notice and a link back to `/dev/forms`.

### Why does a saved field's Field ID stop updating when I rename its label?

New, unsaved fields carry a builder-only `idAuto` flag so their ID tracks the label. Once you edit the **Field ID** manually or click **Save form**, `idAuto` is removed. Submissions, conditions, calculations, and links reference the field ID, so keeping it fixed prevents silent breakage when you change wording.

### Does renaming a module change its URL?

No. A module's slug (used in `/forms/<slug>` and `/dev/forms/<slug>/edit`) is generated once from its name at creation (`frontend/src/lib/forms/slug.ts`) and never changes when you rename it.

### What is the difference between Switched off and Delete?

- **Switched off** (`disabled: true`) hides the step or top-level field from new drafts and from **Live preview**, while keeping it intact for orders already started or submitted on earlier revisions. You can turn it back on later.
- **Delete** removes the step or field from the new schema revision completely. The builder blocks deletion if anything in **Used by** still references it.

### Why can an admin edit modules but not delete them?

`requireFormEditor` allows `admin` and `developer` roles to edit `module` schemas. `DELETE /api/forms/{id}` checks `requireRole(locals, ['developer'])`, so only developers can soft-delete forms. Even for developers, the API refuses (HTTP 409) to delete the build sheet flow or any module used by it.

### Why did a client submit a build sheet even though a required field was blank?

In the build sheet flow, **Required field** marks a field as required for final build (shown with `*` and recorded in `errors` to flag the section). Clients can still submit for a quote if non-branching details are not finalized yet. Only envelope shape errors, `services` errors, unknown fields, and unanswered visible branching questions (fields referenced by any `showIf` or `linkedTo.when`, unless `validation.required === false`) block `Next` or `Submit`.

A required field is also skipped if the client checks **I'm not sure, QP will help** (when `allowUnsure` is enabled), if the field is hidden by `showIf`, or if it is a `file` field on an ITAR order.

### How do I view past revisions or roll back a module?

There is no version history panel or rollback button in the builder UI. With an authenticated `admin` or `developer` session, call `GET /api/forms/{id}/versions` to list revisions and `POST /api/forms/{id}/rollback` with `{"revision": <number>, "edit_reason": "..."}` to restore one. Rollback writes a new revision without deleting history, and it is blocked if the target revision fails the flow guard.

### Can a client see answers QP entered in Internal (QP only) fields?

No. The server removes internal steps and fields from the schema and from the answers returned to clients (`frontend/src/lib/forms/internalFields.ts`). When a client saves a draft or submits, `withStoredInternal` preserves whatever QP already entered.

### Why is my unit or file field missing from the conditional logic Field dropdown?

`getAvailableFields` filters to fields from earlier steps that have at least one valid operator in `conditionalLogicShared.ts`. Because `file`, `unit`, `info`, and `pin1_orientation` have no operators in the UI picker, they are excluded. Cross-field comparisons on `unit` fields are authored in code or via the API using `step.rules` or `showIf` JSON (where unit values compare in their base unit).

### Why does Live preview hide a field whose condition checks another module?

**Live preview** runs against an empty flow scope (`buildScope(emptyAnswers())`), so references like `start.*`, `build.meta.*`, and `build.<module>.*` resolve as unanswered (`false`). Save the module and open **Preview** on the **Build sheet** tab (`/forms/build-sheet`) to test cross-section conditions.

### Can I add a pin1_orientation field or a new cross-field step rule in the builder?

Not in the UI. `pin1_orientation` is rendered by `FieldRenderer` and accepted by `validation.ts`, but is not in the **Type** dropdown. Under **Rules**, the builder displays existing `step.rules` so you can edit severity, edit the message, or delete a rule, but new rules are added in code or via the API.

### Should I add a "confidential" or ITAR upload field to a module?

No. ITAR-controlled data is out of scope for the portal. The app does not encrypt form values or files, has no confidential field flag, and disables file uploads whenever a client selects Yes on `ITAR controlled?`. Clients must send ITAR-controlled files to QP outside the portal.
