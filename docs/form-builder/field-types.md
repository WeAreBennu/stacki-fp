# Field types reference

`frontend/src/lib/forms/types.ts` defines 14 field types, and `frontend/src/components/forms/FieldRenderer.tsx` renders all 14. The builder's **Type** dropdown exposes 13 of them; `pin1_orientation` is configured in code or via the API.

## Supported field types

| Schema `type` | Builder **Type** label | Stored value | Notes |
| --- | --- | --- | --- |
| `text` | Text | `string` | Single-line input. Supports regex patterns. |
| `number` | Number | `number \| null` | Numeric input. Supports `min` and `max`. |
| `email` | Email | `string` | HTML email input. Supports regex patterns. |
| `tel` | Phone | `string` | HTML telephone input. Supports regex patterns. |
| `date` | Date | `string` | Rendered with `DateField`. |
| `select` | Dropdown | `string` | Single choice from `options`. Supports option conditions. |
| `radio` | Radio buttons | `string` | Single choice from `options` inside a `fieldset`. Supports option conditions. |
| `checkbox` | Checkboxes | `boolean` or `string[]` | Single boolean checkbox when `options` is empty; checkbox group when `options` has entries. |
| `textarea` | Text area | `string` | Multi-line input. Supports regex patterns. |
| `file` | File upload | `{ path, name, size }` (or array) | Stores upload reference after upload completes, not a raw `File`. Disabled on ITAR orders. |
| `unit` | Unit (number + unit) | `{ value, unit }` | Number plus unit dropdown. Supports `min`/`max` with `minUnit`/`maxUnit`. |
| `group` | Repeatable rows (group) | `Array<Record<string, unknown>>` | Repeatable rows of child fields. Top-level only. |
| `info` | Info block (no answer) | None | Displays `label` as title and `help` inline. Top-level only. |
| `pin1_orientation` | Not in dropdown | `{ corner, rotation }` | Visual 4-corner Pin 1 and marking orientation picker. Added in code/API. |

If a schema contains an unknown type, `FieldRenderer` displays `Unsupported field type: <type>`.

## Field types with extra configuration

### Checkboxes

A `checkbox` field changes behavior based on whether it has options:

- With no options, it renders one checkbox and stores `true` or `false`.
- With one or more options, it renders a grouped list of checkboxes and stores an array of selected option `value` strings.

### Unit fields

Each unit row under **Units** has **Label**, **Value** (for example `mm`), and optional **Factor** (`conversionFactor`, defaulting to `1`).

Formulas, conditions, and cross-field rules convert known units using `frontend/src/lib/forms/unitCatalog.ts`:

- `length` (base `um`): `nm`, `um`, `mil`, `mm`, `cm`, `in`, `m`
- `mass` (base `g`): `mg`, `g`, `kg`
- `time` (base `s`): `ms`, `s`, `min`, `h`

All known units on a single field must belong to the same family.

### Repeatable rows (`group`)

Switching a field to `group` in the builder initializes an empty child list with **Minimum rows** set to `1` and **Maximum rows** set to `25`. The schema validator allows `minRows` from `0` and `maxRows` from `1` to `25`.

Restrictions on group children (enforced by the builder and `validation.ts`):

- A child cannot be `group` (no nested groups).
- A child cannot be `info`.
- A child cannot set `allowUnsure` or `internal` (mark the whole group internal instead).
- A child's options cannot have `showIf` conditions.

Groups also support **Row toggles** (click **Add row toggle**):

- **Same value for all rows** (`shared`): when checked by the client, the child field displays once above the rows and applies to every row.
- **Waive (not needed)** (`waive`): when checked, the child field is hidden in every row and is neither required nor stored.

### Pin 1 orientation (`pin1_orientation`)

`Pin1OrientationField` stores both a corner and a rotation:

- `corner`: `top_left`, `top_right`, `bottom_left`, `bottom_right`
- `rotation`: `0` (horizontal), `90` (clockwise), `180` (upside down), `270` (counter-clockwise)

Drafts may store a partial selection, but submitting requires both parts.

## Shared field features

### Help text, rich help, and images

- **Help text** (`helpText`) renders inline beneath the label.
- **Help** (`help`) renders behind a disclosure button (or inline for `info` blocks). Text supports up to 4000 characters with simple markup: blank lines start a new paragraph, lines starting with `- ` make a list item, and `[label](https://...)` creates a link.
- **Help image** accepts PNG, JPEG, WebP, GIF, or SVG up to 700,000 base64 data URL characters (about 500 KB) and is saved directly inside the module version. **Alt text (required)** must be filled in whenever an image is attached.

### "I'm not sure" option

For top-level fields other than `info` and `group`, check **Offer "I'm not sure" (marks the field for QP instead of blocking submit)** (`allowUnsure`). When checked by the client, the input is disabled and the choice is stored alongside the field as `<field_id>__unsure: true`.

### Schema-only properties (not in the builder UI)

These `FormField` properties are validated and supported at runtime, but have no input controls in the builder UI:

- `calculate`: auto-calculated read-only field (`formula`, `dependencies`, optional `unit`). Recomputed on the server on submit; client-submitted values are overwritten.
- `linkedTo`: displays another field's value read-only while its source is active (`ref`, `source`, optional `when`, optional `unit`).
- `ownUnit`: stops a `unit` field from inheriting the order's default unit (for example, wafer diameter).
- `accept` and `multiple`: file type filter for `file` fields, and multi-select flag for `file` or `checkbox`.
