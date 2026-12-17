# Form builder documentation

The form builder lets QP staff edit the reusable modules that make up the build sheet flow. The flow itself (section order, branching between sections, and guarded fields) is defined in code in `frontend/src/lib/flows/buildSheet.ts`.

Open the builder at `/dev/forms`. Access depends on role:

- **admin**: edits `module` schemas.
- **developer**: edits `module` schemas, views the `flow` entry, and soft-deletes unused forms or modules.
- **client**: no access to the builder.

## Guides

- [User guide](./user-guide.md): opening modules, editing steps and fields, live preview, dependency checks, switching fields off, saving, and rollback.
- [Field types](./field-types.md): all 14 field types in `types.ts` and `FieldRenderer.tsx`, including unit fields, repeatable groups, info blocks, and schema-only properties.
- [Validation rules](./validation-rules.md): required fields, quote-stage submission rules, numeric and unit limits, regex patterns, group row rules, and step rules.
- [Conditional logic](./conditional-logic.md): AND/OR condition groups, operators, group aggregates, option conditions, and scoped references.
- [Best practices](./best-practices.md): versioning, pinned drafts, safe edits, field IDs, QP-only fields, document control, and ITAR scope.
- [Troubleshooting](./troubleshooting.md): exact builder and API error messages with causes and fixes.
- [FAQ](./faq.md): direct answers to common questions about the QP module builder.

## Related references

- [REST API (v1)](../api.md): read-only API for reading submitted build sheets and PDFs (separate from the internal `/api/forms/*` routes used by the builder).
- Recorded video walkthrough: still open on GitHub Issue #38 for human recording and not included in this directory.
