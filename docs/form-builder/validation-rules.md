# Validation rules reference

Validation runs at two points: when QP saves a module schema in the builder, and when a client saves a draft or submits a build sheet. The server always enforces submission validation (`validateSubmission` and `validateFlowSubmission`), so client checks cannot be bypassed.

## Required fields and quote-stage behavior

Check **Required field** in the **Validation** section of a field card to mark it required. You can enter a **Custom error message**; if left blank, the runtime defaults to `<Label> is required` (the builder placeholder shows `This field is required`).

In the build sheet flow, `FlowPageView` displays a notice when a page has visible required fields:

> Required for final build. You can still submit for a quote if some details are not finalized yet; only questions that decide what is asked next are required to continue.

`validateFlowSubmission` separates `errors` (used to flag incomplete sections) from `blockingErrors` (which stop submission):

- **Always blocks submission**: invalid answer envelope shape, `services` selection errors (neither wafer prep nor an assembly build chosen, invalid build name, missing or invalid `dieArrival`), and unknown field keys (`Unknown field: <step>.<field>`).
- **Blocks `Next` and `Submit` when blank**: any visible branching field, meaning a field referenced by any `showIf` or `linkedTo.when` across the flow, unless its schema explicitly sets `validation.required === false` (or it is an `info` or calculated field).
- **Does not block a quote-stage submit**: non-branching required fields left blank are recorded in `errors` to flag them for final build, without blocking submission.

### Exceptions to required checks

- **Drafts**: saving a draft skips `required` and `minRows`, and keeps empty group rows. It still checks unknown field keys, option membership, group row structure, `maxRows`, and row toggle state.
- **"I'm not sure"**: if a field has `allowUnsure` and the client checks it, validation skips the field, removes its stored value, and adds a `review` warning: `<Label>: the client is not sure and asks QP for help.`
- **ITAR orders**: when `start.order.itar` is `yes`, file uploads are disabled and required `file` fields are skipped (`skipFileRequired`).
- **Hidden fields and steps**: fields hidden by `showIf` (and `info` blocks) are skipped on submit.

## Numeric and unit limits

For `number` and `unit` fields, set **Min** and **Max** with optional **Min error message** and **Max error message**.

- **`number` fields**: defaults are `<Label> must be at least <min>` and `<Label> must be at most <max>`.
- **`unit` fields**: pick a **Min unit** and **Max unit** from the field's listed units (defaults to the first listed unit). Both the entered number and the limit are multiplied by `conversionFactor` (default `1`) before comparing. Default error messages show the limit converted into the unit the client chose (for example, `at least 45 um (1.77 mil)`). Entering a number without a listed unit returns `Select a unit of measurement`.

## Text patterns (regex)

For `text`, `email`, `tel`, and `textarea` fields, enter a JavaScript regular expression in **Pattern (regex)** and an optional **Pattern error message** (runtime default: `<Label> format is invalid`).

Four **Quick patterns** buttons populate both the pattern and message:

- **Letters only**: `^[A-Za-z\s]+$` (`Only letters and spaces allowed`)
- **Numbers only**: `^[0-9]+$` (`Only numbers allowed`)
- **Uppercase + numbers**: `^[A-Z0-9]+$` (`Only uppercase letters and numbers`)
- **Phone (US)**: `^\d{3}-\d{3}-\d{4}$` (`Format: 123-456-7890`)

## Group validation (row validation)

Repeatable `group` fields validate row counts and row-level rules under **Row validation**. On submit, rows where every child is empty are stripped before counting `minRows` or checking rules.

- **Row count**: `minRows` (default `0` in runtime validation) and `maxRows` (default `25`, hard cap `25`). Errors: `<Label> needs at least <min> row(s)` and `<Label> allows at most <max> rows`.
- **Column sum (`sumOf`)**: check **A column must add up to a field**, then choose **Column to add up** (a `number` child field) and **Must equal field** (a `number` field on the same step). Both must exist for the checkbox to be enabled. An empty target never matches. Default error: `<Label> must add up to <equalsField>`.
- **Row rules (`validation.rows`)**: click **Add row rule** and pick **Rows to check** (**Any row matches** / `anyRow` or **Every row matches** / `allRows`), **Column**, **Condition**, **Value**, and optional **Error message** (default: `<Label> does not meet its row rule`).

## Step and cross-sheet rules

A step can define cross-field rules in `step.rules` (see `frontend/src/lib/forms/ruleTypes.ts`). These run after field validation on visible steps, reading server-corrected data so calculated fields hold their recomputed values.

In the builder UI, the **Rules** section appears only when a step already has rules. Each rule is printed as a sentence. You can change:

- **When it fails** (`severity`):
  - **Block submit** (`error`): added to `errors` on the anchor field (unless the field already has its own error).
  - **Submit for QP review** (`review`): added to `warnings` for QP; does not block submit.
  - **Warn only** (`warning`): added to `warnings` as guidance; does not block submit.
- **Message**: required non-empty text shown on the anchor field.
- Delete button (trash icon) to remove the rule.

To add a new step rule or change its logic, edit the module in code or via the API. Step rules support operators `eq`, `neq`, `gt`, `gte`, `lt`, and `lte`; an optional `when` condition; operands referencing local fields, group aggregates (`any`, `all`, `sum`), cross-build totals (`total` over `builds.<key>.<step>.<field>`), or literal values with an optional `unit`; and optional actions (`addService` for `waferPrep`, or `goTo` for `start`, `furnished`, or `waferPrep`).

## Schema-save validation

When you save a module (`PUT /api/forms/{id}/update`), `validation.ts` and `useFormBuilder` reject the save if:

- `name` is empty or over 255 characters, `description` is over 2000, `documentNumber` is over 50, `documentRevision` is over 10, or `documentRevision` is set without `documentNumber`.
- The module has zero steps, or two top-level fields share the same `id`.
- A calculated field's `formula` fails to parse.
- Any unit field mixes unit families, or `minUnit`, `maxUnit`, or `calculate.unit` is not in the field's `units`.
- A group has no child fields, `minRows > maxRows`, or a toggle, row rule, or `sumOf` points to a missing field.
- A local reference is broken (`brokenReferences`), or a guarded field required by `BUILD_SHEET_FLOW` is missing, has a different `type`, or is missing a guarded option `value`.
