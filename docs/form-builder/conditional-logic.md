# Conditional logic guide

Conditional logic (`showIf`) hides or shows steps, fields, group children, and individual options based on prior answers. When a condition is empty or omitted, the target is always visible (or always offered).

## Where you can attach conditions

- **Steps** (step 2 and later): controls whether the whole step is shown. Step 1 always shows.
- **Fields and group children**: shown under **Show this field if**. Hidden fields are skipped during submission validation.
- **Options** (top-level `select`, `radio`, and `checkbox` only): shown under **Option conditions**. Not allowed on group children.

## Condition groups

Each condition editor builds a `ConditionGroup` with a `logic` toggle and a list of rules:

- **Match AND** / **OR**: `AND` requires every rule in the group to pass; `OR` requires at least one.
- **Add rule**: appends a single condition row.
- **Add group**: inserts a nested `ConditionGroup` (with its own `AND` / `OR` toggle and a **Delete group** button).
- **Quick add field**: buttons that insert a condition for an earlier field.
- **Quick add regex**: buttons for the four presets (`Letters only`, `Numbers only`, `Uppercase + numbers`, `Phone (US)`), targeting the first available field with the `regex` operator.

Older schemas that store `showIf` as a flat array of conditions are treated as implicit `AND` and automatically loaded into the group editor. Removing the last rule clears `showIf` so the item is always visible.

## Available fields and reference syntax

In the builder UI, the **Field** dropdown only lists fields from **earlier steps** in the same module (`getAvailableFields`). If a step is first or earlier steps have no eligible fields, the editor displays `Add fields to previous steps to create conditional logic.`

Fields that have no valid comparison operator in the picker (`file`, `unit`, `info`, and `pin1_orientation`) do not appear in the dropdown.

At runtime, `resolveReference` (`frontend/src/lib/flows/scopedRefs.ts`) resolves these dotted paths (cross-section paths are authored in code or via the API):

| Pattern | Reads |
| --- | --- |
| `<step>.<field>` | Another field in the same module (`formData`) |
| `row.<child>` | Another child in the same group row (group child `showIf` only) |
| `start.<step>.<field>` | Field in the `shared-start` section |
| `furnished.<step>.<field>` | Field in the `furnished-materials` section |
| `waferPrep.<step>.<field>` | Field in the `wafer-prep` section |
| `build.meta.<key>` | Current build metadata: `type`, `name`, `dieArrival`, or `dieFrom` |
| `build.<moduleKey>.<step>.<field>` | Field in another module of the current build |
| `builds.<moduleKey>.<step>.<field>` | List of one field's values across all builds (for `total` rule operands) |

If a referenced field is unanswered (`undefined`), the condition evaluates to `false`.

## Comparison operators

The engine (`frontend/src/lib/forms/operators.ts`) and builder (`conditionalLogicShared.ts`) support nine operators:

| Operator | Builder label | Allowed types in builder |
| --- | --- | --- |
| `eq` | is equal to | `text`, `number`, `email`, `tel`, `date`, `select`, `radio`, single `checkbox` |
| `neq` | is not equal to | `text`, `number`, `email`, `tel`, `date`, `select`, `radio`, single `checkbox` |
| `gt` | is greater than | `number`, `date` |
| `gte` | is greater than or equal to | `number`, `date` |
| `lt` | is less than | `number`, `date` |
| `lte` | is less than or equal to | `number`, `date` |
| `in` | is any of | `text`, `select`, `radio`, checkbox group |
| `contains` | contains | `text`, `textarea`, checkbox group |
| `regex` | matches pattern (regex) | `text`, `textarea`, `email`, `tel` |

Operator notes:

- **Single `checkbox` (no options)**: uses `eq` or `neq` with a `True` / `False` dropdown (boolean).
- **Checkbox group (has options)**: uses `in` or `contains`. At runtime, `eq`, `in`, and `contains` on an array return `true` if any target value is checked; `neq` returns `true` if none is checked.
- **`in` in the UI**: the builder saves a single option value, not a list. In JSON/API schemas, `value` may be an array.
- **Strict equality**: `eq` and `neq` use strict equality (`===`), except for `unit` values, which are converted to their family base unit (`um`, `g`, or `s`) before comparing. A plain number compared against a unit field is read in that base unit.
- **`regex`**: an invalid regular expression evaluates to `false` instead of throwing.

## Group aggregate conditions

When you pick a `group` field in the **Field** dropdown, the row switches to **Rule**, **Column**, **Condition**, and **Value**:

- **Any row matches** (`anyRow`): `true` if at least one row's child matches.
- **Every row matches** (`allRows`): `true` if there is at least one non-empty row and every non-empty row's child matches. Empty rows are ignored.
- **Sum of column** (`sumOf`): adds the numeric child across all rows (unit values in base unit; blank or `NaN` treated as `0`) and compares using `eq`, `gt`, `gte`, `lt`, or `lte`.

## Option conditions

Under **Option conditions** on a top-level `select`, `radio`, or `checkbox` field, expand an option (labeled `<name>: always offered` or `<name>: conditional`) to set `Offer "<name>" if`.

When a condition is added, two extra controls appear:

- **When not offered** (`whenUnavailable`): choose **Hide it** (`hide`, default) or **Show it greyed out** (`disable`).
- **Reason shown to the client** (`unavailableMessage`): placeholder is `It is not available with your other answers.` Shown next to a disabled option, and when a previously chosen value is cleared or rejected on submit.
