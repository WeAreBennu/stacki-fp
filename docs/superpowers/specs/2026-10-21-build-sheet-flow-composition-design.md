# Build sheet flow composition (sub-project 1) - design

Date: 2026-10-21
Status: draft for review

## Goal

Assemble the QP build sheet from builder-edited modules, with repeatable
builds and an order-shaped data model. One client order holds a shared start,
at most one wafer prep, any number of assembly builds (each linked or not to
the wafer prep), and a shared ending.

Sources: FigJam "QP build sheet Flows" (baseline content), FigJam "Form flow"
(overall steps), Granola call "bennu x QP: Build Sheet Site" (2026-10-15).

Later sub-projects, out of scope here: 2 rules layer (field-to-field checks,
warnings), 3 company/account prefill and saved addresses (#125), 4 shared
ending features (review page, missing-field summary, QP-only fields, rich
text, notifications), 5 lookup data (OMPP package list, marking character
limits). Editing submitted answers from the admin view also comes later.

## Decisions

| # | Decision |
|---|----------|
| D1 | Composed modules. The flow definition lives in code; module content lives in `form_schemas` rows edited in the existing builder. |
| D2 | At most one wafer prep per order. Any number of builds can take their die from it. |
| D3 | Drafts and submissions pin the module revisions and flow version they started with. |
| D4 | Navigation: Next/Back wizard plus a section outline. |
| D5 | Ordinary forms (`kind = 'form'`) are unchanged and coexist with the flow. |
| D6 | One build sheet in progress per client: keep `UNIQUE (form_id, user_id)` on `form_drafts`. (Q1) |
| D7 | After the first seed the database is the source of truth for module content. The seed only creates missing rows and never overwrites. (Q2) |
| D8 | Developers and admins can edit and roll back modules. Creating and deleting modules, and everything on ordinary forms, stays developer-only. (Q3) |
| D9 | Ticking an assembly service creates its first build. A valid order has wafer prep on, or at least one build. (Q4) |
| D10 | Die arrival is asked only in Services. die-info no longer asks "Die from wafer prep?"; it reads `build.meta.dieFrom`. (Q5) |
| D11 | Each build stores the exact arrival choice; `dieFrom` is derived and never stored. (Q6) |
| D12 | Once Start and Services validate, the outline lets the client jump to any section. Jumping does not validate. (Q7) |
| D13 | Fields the flow depends on are guarded: a save or rollback that removes, renames or retypes one, or removes an option value the flow uses, is refused by the API and the builder. (Q8) |
| D14 | On submit, answers in hidden sections, steps and fields are dropped without error; the rest is validated. Only shape errors in the envelope are rejected. (Q9) |
| D15 | At most 10 builds per order (`MAX_BUILDS`). Open question for Dustie at QP: the largest real order. (Q10) |
| D16 | Submit stores the order only. No email in this sub-project. (Q11) |
| D17 | Clients reach the build sheet only through permissions on the `build-sheet` flow row. No feature flag. (Q12) |
| D18 | Module saves go live immediately: new drafts pin the latest revision, existing drafts keep their pins. |
| D19 | The admin view is read-only by section. Status and review notes stay editable. |

## 1. Data model

### Migration `supabase/migrations/20261022120000_build_sheet_flow.sql`

- `form_schemas.kind TEXT NOT NULL DEFAULT 'form' CHECK (kind IN ('form','module','flow'))`.
  Every existing row becomes `form`.
- `form_drafts.module_revisions JSONB NULL`, `form_drafts.flow_version INTEGER NULL`,
  `form_drafts.flow_position JSONB NULL`.
- `build_sheets.module_revisions JSONB NULL`, `build_sheets.flow_version INTEGER NULL`.
- `submit_form_and_clear_draft` is dropped and recreated with two extra
  parameters, `p_module_revisions JSONB DEFAULT NULL` and
  `p_flow_version INTEGER DEFAULT NULL`, written to the new `build_sheets`
  columns. Existing callers keep working because the new parameters default
  to NULL.
- RLS is unchanged: the new columns live on tables that already have it.

`module_revisions` is `{ "<module-slug>": <revision> }`, covering every module
in the flow definition, including modules the order does not show yet.

### Kinds

- `module`: has a stable slug and normal steps. It never appears in a
  client's form list, can't be opened at `/forms/<slug>` (404), and can't get
  permissions (the permissions API returns 404 for it).
- `flow`: exactly one row, slug `build-sheet`, with no steps (`schema.steps = []`).
  It carries the permissions. `/forms/build-sheet` renders `FlowRunner`.
- `form`: unchanged.

### Answer envelope

`form_drafts.data` and `build_sheets.form_data` for the flow:

```ts
type StepData = Record<string, Record<string, unknown>>; // stepId -> fieldId -> value

interface FlowAnswers {
  start: StepData;                       // shared-start module
  services: { waferPrep: boolean };      // flow-owned
  furnished: StepData;                   // furnished-materials module
  waferPrep: StepData | null;            // null when wafer prep is off
  builds: Build[];
  ending: StepData;                      // shared-ending module
}

type BuildType = 'standard' | 'overmold' | 'bgaFcCob';
type DieArrival = 'waffle_pack' | 'gel_pak' | 'tape' | 'wafer_prep';

interface Build {
  id: string;                            // 'b_' + 10 random base36 chars, stable
  type: BuildType;
  name: string;                          // 1-60 chars after trim, unique (case-insensitive) in the order
  dieArrival: DieArrival | null;
  modules: Record<string, StepData>;     // layout entry key -> answers
}
```

`dieFrom` is derived: `dieArrival === 'wafer_prep' ? 'wafer_prep' : 'client'`
(`'client'` also when `dieArrival` is null). The envelope adds `services` and
`furnished` to the shape agreed earlier, because those sections need
somewhere to store their answers.

`flow_position` is `{ section: SectionPath, step: number }`, where
`SectionPath` is `'start' | 'services' | 'furnished' | 'waferPrep' | 'ending' | 'build:<id>:<entryKey>'`.

## 2. Flow definition

`frontend/src/lib/flows/buildSheet.ts` exports `BUILD_SHEET_FLOW`, checked
by a zod schema in `frontend/src/lib/flows/flowDefinitionSchema.ts`.

```ts
interface FlowDefinition {
  slug: 'build-sheet';
  version: number;                                // starts at 1
  start: string; furnished: string; waferPrep: string; ending: string; // module slugs
  layouts: Record<BuildType, LayoutEntry[]>;
  guarded: GuardedField[];                        // see Section 5
}
interface LayoutEntry { key: string; module: string; showIf?: ConditionRule }
```

Sequence:

1. `start` (module `shared-start`)
2. `services` (the flow's own step, rendered by code, not a module)
3. `furnished` (module `furnished-materials`)
4. `waferPrep` (module `wafer-prep`), shown when `services.waferPrep` is true
5. for each build in order: its layout entries whose `showIf` passes
6. `ending` (module `shared-ending`)

Layouts:

| Type | Entries (key: module) |
|------|-----------------------|
| standard | dieInfo: die-info, package: standard-package, wireBond: wire-bond, sealing: standard-sealing, marking: marking |
| overmold | dieInfo: die-info, package: overmold-package, wireBond: wire-bond, marking: marking |
| bgaFcCob | dieInfo: die-info, package: bga-package, wireBond: wire-bond (showIf the package's assembly type includes wire bond), flipChip: bga-flip-chip, smt: bga-smt, sealing: bga-sealing, marking: marking |

That is 14 module slugs: shared-start, furnished-materials, wafer-prep,
die-info, wire-bond, marking, standard-package, standard-sealing,
overmold-package, bga-package, bga-flip-chip, bga-smt, bga-sealing,
shared-ending. Entry key `meta` is reserved.

### Scoped references

A condition field reference is resolved by its number of parts:

| Form | Resolves to |
|------|-------------|
| `step.field` (2 parts) | the current section's own answers (today's behaviour) |
| `start.step.field` | `answers.start` |
| `furnished.step.field` | `answers.furnished` |
| `waferPrep.step.field` | `answers.waferPrep` (missing when null) |
| `build.meta.<type\|name\|dieArrival\|dieFrom>` | the current build's flow-owned fields |
| `build.<entryKey>.step.field` | the current build's module answers |

Scoped references only resolve inside a flow; in an ordinary form they
evaluate to false, as unknown references do today. Any other form logs the
existing "Invalid field reference" warning and evaluates to false.

## 3. Runtime

### Pure functions (`frontend/src/lib/flows/`)

- `resolveFlow(definition, modules, answers): Section[]` returns the visible
  sections in order. `modules` maps a slug to its schema at the pinned
  revision. Each `Section` has `path`, `title`, `buildId?`, `schema`, and
  `scope`.
- `buildScope(answers, build?)` builds the read-only scope the evaluator uses
  for scoped references.
- `sectionStatus(section, answers, flags)` returns `not_started`,
  `in_progress`, `complete` or `needs_attention`. `not_started` means no
  answers. `complete` means the section validates. `needs_attention` means it
  does not validate and a submit has been attempted in this session (the
  runner's `submitAttempted` flag). Anything else is `in_progress`.
- Build operations: `addBuild(answers, type)`, `removeBuild(answers, id)`,
  `renameBuild(answers, id, name)` with a typed error for empty, too long or
  duplicate names, `setDieArrival`. New builds are named `<Type label> <n>`,
  with `n` the lowest number that keeps the name unique.
- `migrateFlowAnswers(answers, fromVersion, toVersion)` applies registered
  migrations in order. Version 1 has none. An unknown `fromVersion` throws.

### Condition evaluator

`EvaluationContext` gains an optional `scope`. `evaluateCondition` in
`frontend/src/lib/forms/conditionalLogic.ts` splits the reference into all of
its parts instead of at the first dot (today `build.package.assembly_type`
silently evaluates to false), then resolves it by the table in Section 2.
`validateSubmission` takes the same optional scope and passes it through.

### FlowRunner

`frontend/src/components/flows/FlowRunner.tsx` replaces `FormFill` when the
form's `kind` is `flow`. `FormFillPage` picks one or the other.

- It renders the current section's steps with today's engine on that
  section's slice of the answers, plus the scope.
- The Services step (`ServicesStep.tsx`) has a wafer prep checkbox and one
  checkbox per assembly type. Ticking a type adds its first build (D9). Each
  ticked type lists its builds, each with a name input, a die-arrival select
  and a remove button, plus an add button ("Add another <type> build"). The
  `wafer_prep` arrival option is only offered while wafer prep is on. A type's
  checkbox is ticked exactly when it has at least one build.
- After the last module of the last build, an "Add another build?" step
  offers the three types and Continue.
- Removing a build that has answers, unticking a type whose builds have
  answers, and turning wafer prep off while builds use `wafer_prep` all ask
  for confirmation in an accessible dialog. Turning wafer prep off sets
  `waferPrep` to null and resets those builds' `dieArrival` to null.
- The outline (`FlowOutline.tsx`) lists sections, grouping builds under their
  names, with each section's status as text and an icon. Before Start and
  Services validate, only those two are enabled (D12). On narrow screens it
  becomes a drawer. A progress line shows complete sections out of visible
  sections.
- Validation: Next validates the current step, as today. Jumping doesn't.
- Autosave (30 seconds, same hook pattern as `useFormDraft`) stores the whole
  envelope, `flow_position` and the pins. On resume the client opens the
  first `needs_attention` section, otherwise the saved position, otherwise
  Start. If two tabs edit the same draft, the last save wins.

### Pins and loading

- `GET /api/flows/build-sheet` (client, needs the flow permission) returns
  the definition, the module schemas, the pins and the draft. With a draft,
  it serves the schemas at the draft's pins. Without one, it serves the
  latest revision of each module and the pins for them.
- The first draft save sends the pins the client rendered with. The server
  checks that each pinned revision exists and stores the pins only if the row
  has none, so pins never change once set.
- `GET /api/forms/[id]/draft` also returns 404 for a deleted form, which
  fixes the existing bug.

## 4. Validation and submit

`validateFlowSubmission(definition, modules, pins, answers)` in
`frontend/src/lib/flows/validateFlowSubmission.ts`, shared by the browser and
the server:

1. Envelope shape (zod): the types in Section 1, build ids unique, at most
   `MAX_BUILDS` builds, and valid names. Failing this rejects the submit.
2. Order rule: `services.waferPrep` is true or there is at least one build.
   `dieArrival` is required on every build, and `wafer_prep` is allowed only
   while wafer prep is on.
3. `resolveFlow` gives the visible sections. Answers for hidden sections are
   dropped without error (D14), and so are layout keys that no longer exist.
4. Each visible section runs `validateSubmission` against its pinned schema
   with its scope. Hidden steps and fields are dropped the same way.
5. The result is `{ valid, errors: Record<SectionPath, Record<string, string>>, data }`,
   where `data` is the cleaned envelope with server-computed calculated
   fields.

Submit (`POST /api/forms/[id]/submit` when the form's kind is `flow`,
implemented in `frontend/src/lib/flows/submitFlow.ts`):

- Pins come from the draft row. The pins in the request body are used only
  when there is no draft row.
- If a pinned revision is missing, the server returns 409 ("This build sheet
  version is no longer available. Contact QP."), and reports the error through
  the existing error reporter.
- If the draft's `flow_version` is older than the code's, the answers go
  through `migrateFlowAnswers` first.
- It then calls the recreated `submit_form_and_clear_draft` with the cleaned
  envelope, the pins and the flow version, and stores the order only (D16).

## 5. Admin, builder, seed

### Access (D8)

- `routeAccess`: `/dev/forms/<slug>/edit` is allowed for staff. The edit page
  sends an admin back to `/dev/forms` unless the form's kind is `module`.
  `/dev/forms/new` stays developer-only.
- The update, rollback and versions APIs allow `admin` when the target's kind
  is `module`, and stay developer-only otherwise. Create and delete stay
  developer-only, and deleting a module that the flow definition names is
  refused (409).
- The flow row can't be edited in the builder (it has no steps). Its
  permissions are managed as today.

### Builder

- `/dev/forms` gets Forms and Modules tabs. Forms lists `form` and `flow`
  rows; Modules lists `module` rows. New modules are created with
  `/dev/forms/new?kind=module` (developer only).
- A module's slug can't change, which matches the existing slug rule.
- Field guard (D13): `BUILD_SHEET_FLOW.guarded` lists
  `{ module, stepId, fieldId, type, optionValues? }`. A unit test checks that
  it covers every scoped reference in the layouts, and that every
  module-local scoped reference in the seeded modules is listed.
  `checkFlowGuard(slug, nextSchema)` returns the violations. The update and
  rollback APIs refuse with 400 `{ error, violations }`, and the builder shows
  "Used by the build sheet flow: <field label>" before the save is sent.
- Writing scoped references in the condition editor is out of scope. The
  builder already keeps unknown references unchanged when it loads and saves,
  so references written by the seed survive.

### Admin submission view

`SubmissionFormData` recognises a flow submission by its `module_revisions`
and renders it grouped by section (Start, Services, Furnished materials,
Wafer prep, each build with its modules, Ending), with labels from the
pinned revisions. Answers are read-only (D19). Status and review notes work
as today. Editing answers comes later.

### Seed

`scripts/seed-build-sheet-modules.ts`, run with bun, is safe to re-run. It
creates the `build-sheet` flow row and each missing module, each with
revision 1 in `form_schema_versions`. It never updates an existing row (D7).
Module content is transcribed from the FigJam board using today's field
types. Anything that needs the rules layer, prefill or lookup data is left
out, with a note in that module's description. die-info drops "Die from
wafer prep?" and uses `build.meta.dieFrom` in its conditions (D10).

## 6. Testing

TDD, with 100% unit coverage (`bunx vitest run --coverage tests/unit` from
`frontend/`) and `bunx tsc --noEmit -p .` clean.

- Unit: the definition schema; every slug in `BUILD_SHEET_FLOW` exists in the
  seed's module list; the guard covers the scoped references; reference
  resolution for every form in the table, including the old first-dot bug;
  `resolveFlow` (wafer prep on/off, layouts per type, the bgaFcCob wire bond
  condition, build order); build add, remove, rename and limits;
  `dieFrom`; `sectionStatus`; `migrateFlowAnswers`; `validateFlowSubmission`
  (shape errors, dropping hidden answers, per-section errors, order rule);
  `checkFlowGuard`; `routeAccess` for admins on module edit pages; FlowRunner,
  ServicesStep and FlowOutline components (confirmation dialogs, jump
  gating, drawer, keyboard).
- API: flow load with and without a draft; first save sets pins, later saves
  don't change them; submit with a missing revision returns 409; module
  update by an admin; a guard violation returns 400; module delete is
  refused; module and flow 404s on the forms and permissions routes.
- QA e2e (`frontend/tests/e2e/qa/13-build-sheet-flow.spec.ts`, `PW_QA=1`,
  local Supabase with the seed run): a 2-build order (one standard build
  using wafer prep, one overmold build), outline jumps, deleting a build
  with confirmation, submit, the admin grouped view, axe WCAG 2.1 AA scans
  of the runner and outline, and keyboard-only operation of the Services
  step and outline.

## Open questions

- Dustie (QP): the largest real number of builds in one order (sets `MAX_BUILDS`, placeholder 10).
