# Build Sheet Flow Composition Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Assemble the QP build sheet from builder-edited modules, with repeatable builds, an order-shaped answer envelope and revision pins.

**Architecture:** A code-defined flow (`BUILD_SHEET_FLOW`) names 14 module rows (`form_schemas.kind = 'module'`). Pure functions in `src/lib/flows/` resolve the visible sections, scopes, statuses and validation from the flow, the pinned module schemas and the answers. `FlowRunner` renders each section with today's `FormStep` engine; the server reuses the same validator and the atomic submit RPC.

**Tech Stack:** Astro + React, TypeScript, zod, Supabase (Postgres 15), Vitest + Testing Library (happy-dom), Playwright + axe, Bun.

**Spec:** `docs/superpowers/specs/2026-10-21-build-sheet-flow-composition-design.md`

## Global Constraints

- Always `bun` / `bunx`, never npm / npx. Bun is at `~\.bun\bin`.
- All commands run from `frontend/` unless a step says otherwise.
- `bunx tsc --noEmit -p .` clean and `bunx vitest run --coverage tests/unit` at 100% lines, branches, functions and statements at the end of every task that adds `src/` code.
- No emojis, no em-dashes (nor `--` substitutes) in code, comments or docs.
- Files target 100 lines or fewer; one responsibility per file.
- Commit messages: conventional format (`feat:`, `fix:`, `test:`, `docs:`, `chore:`). No AI attribution: no `Co-Authored-By` trailer, no "Generated with" line.
- No ITAR handling of any kind. Keep the existing fixed ITAR notice text.
- Never put database ids in page URLs. `/api/*` routes may use ids.
- Flow slug: `build-sheet`. Flow version: `1`. `MAX_BUILDS = 10`.
- Build id format: `b_` + 10 chars of `[a-z0-9]`. Build name: 1-60 characters after trim, unique case-insensitive within the order.
- Die arrival values: `waffle_pack`, `gel_pak`, `tape`, `wafer_prep`. Build types: `standard`, `overmold`, `bgaFcCob`.
- Every interactive element has an accessible name; errors use `aria-invalid` and `aria-describedby`; dialogs trap focus (use `src/components/ui/dialog.tsx` and `sheet.tsx`).
- Existing tests that break only because `FormSchema` gains `kind: 'form'` are updated to expect it; no other existing assertion is weakened.

## Review Focus

1. **A build removed or retyped while the client sits in one of its sections.** Expect the runner to move to the next visible section, never render a blank page. Pinned in Task 14 (`navigation`) and Task 18 (`FlowRunner`).
2. **A draft whose pinned revision has been deleted or whose module was soft-deleted.** Expect 409 with the fixed message on load and on submit, and a Sentry capture. Pinned in Task 11 and Task 13.
3. **Two builds whose names differ only by case or surrounding spaces.** Expect a name error on the second build, and submit refused. Pinned in Task 5 and Task 7.
4. **Wafer prep turned off while builds use `wafer_prep` die.** Expect confirmation, `waferPrep` set to null, those builds' arrival reset. Pinned in Task 5 and Task 16.
5. **An admin opening `/dev/forms/<ordinary-form>/edit` or calling update/rollback/versions on a non-module.** Expect redirect to `/dev/forms` and 403 from the API. Pinned in Task 12.

---

## File Structure

New, under `frontend/src/lib/flows/`:

| File | Responsibility |
|------|----------------|
| `types.ts` | All flow types (`FlowAnswers`, `Build`, `FlowDefinition`, `Section`, `FlowScope`, `ModuleSchema`, `ModuleSeed`, `ModulePins`, `FlowPosition`, ...) |
| `flowDefinitionSchema.ts` | zod schema for `FlowDefinition` |
| `buildSheet.ts` | `BUILD_SHEET_FLOW`, `BUILD_TYPE_LABELS`, `MAX_BUILDS`, `moduleSlugsOf` |
| `scopedRefs.ts` | `resolveReference` |
| `builds.ts` | build operations and `dieFromOf` |
| `answers.ts` | `emptyAnswers`, `hasAnswers`, `sectionData`, `setSectionData` |
| `scope.ts` | `buildScope` |
| `resolveFlow.ts` | `resolveFlow` |
| `flowAnswersSchema.ts` | zod envelope schema |
| `pruneHidden.ts` | drop hidden steps and fields |
| `validateSection.ts` | per-section validation and the order rule |
| `validateFlowSubmission.ts` | whole-order validation |
| `sectionStatus.ts` | outline status |
| `migrateFlowAnswers.ts` | version migrations |
| `flowGuard.ts` | `checkFlowGuard`, `formatGuardViolations`, `scopedRefsOf` |
| `flowErrors.ts` | `MissingModuleError`, `MissingRevisionError` |
| `flowService.ts` | DB reads: flow row, module pins, pinned schemas |
| `flowDrafts.ts` | flow draft read and pin-preserving upsert |
| `flowResponses.ts` | `loadFlowResponse`, `saveFlowDraftResponse`, `submitFlowResponse` |
| `requireFormEditor.ts` | role + kind check for update/rollback/versions |
| `navigation.ts` | `navOrder`, `nextPosition`, `previousPosition`, `resumePosition` |
| `flowSectionsView.ts` | admin read-only view model |
| `modules/*.ts`, `modules/index.ts` | seed content for the 14 modules |

New components under `frontend/src/components/flows/`: `FlowRunner.tsx`, `useFlowDraft.ts`, `useFlowLoad.ts`, `FlowSection.tsx`, `ServicesStep.tsx`, `BuildRow.tsx`, `AddAnotherBuild.tsx`, `FlowOutline.tsx`, `ConfirmDialog.tsx`, `useConfirm.ts`. Admin: `frontend/src/components/admin/FlowSubmissionData.tsx`.

Other new files: `supabase/migrations/20261022120000_build_sheet_flow.sql`, `frontend/src/pages/api/flows/build-sheet.ts`, `scripts/seed-build-sheet-modules.ts`, `frontend/tests/e2e/qa/13-build-sheet-flow.spec.ts`.

Tests mirror sources: `frontend/tests/unit/lib/flows/<name>.test.ts`, `frontend/tests/unit/components/flows/<Name>.test.tsx`, `frontend/tests/unit/api/flows/*.test.ts`.

Shared test fixture (created in Task 6, used by Tasks 6-10, 14, 18, 19): `frontend/tests/unit/lib/flows/fixtures.ts` exports `testModules(): ModuleSchemas` (one tiny schema per slug, see Task 6) and `answersWith(partial: Partial<FlowAnswers>): FlowAnswers`.

---

### Task 1: Database migration

**Files:**
- Create: `supabase/migrations/20261022120000_build_sheet_flow.sql`
- Modify: `docker-compose.yml` (add the new file to the db service's mounted migrations list, same pattern as the existing lines)

**Interfaces:**
- Produces: `form_schemas.kind`, `form_drafts.module_revisions / flow_version / flow_position`, `build_sheets.module_revisions / flow_version`, RPC `submit_form_and_clear_draft(p_form_schema_id UUID, p_user_id UUID, p_form_data JSONB, p_module_revisions JSONB DEFAULT NULL, p_flow_version INTEGER DEFAULT NULL) RETURNS UUID`.

- [ ] **Step 1: Write the migration**

```sql
-- Build sheet flow composition (sub-project 1): form kinds, revision pins
-- on drafts and submissions, and pins recorded by the atomic submit.

ALTER TABLE form_schemas
  ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'form'
  CHECK (kind IN ('form', 'module', 'flow'));

ALTER TABLE form_drafts
  ADD COLUMN IF NOT EXISTS module_revisions JSONB,
  ADD COLUMN IF NOT EXISTS flow_version INTEGER,
  ADD COLUMN IF NOT EXISTS flow_position JSONB;

ALTER TABLE build_sheets
  ADD COLUMN IF NOT EXISTS module_revisions JSONB,
  ADD COLUMN IF NOT EXISTS flow_version INTEGER;
```

Then `DROP FUNCTION IF EXISTS submit_form_and_clear_draft(UUID, UUID, JSONB);` and `CREATE FUNCTION` with the five parameters above, the body identical to `supabase/migrations/20261021120000_remove_itar_controls.sql:52-69` except the INSERT also writes `module_revisions` and `flow_version` from the two new parameters. Add a `COMMENT ON FUNCTION ... (UUID, UUID, JSONB, JSONB, INTEGER)` with the same text as the old one plus " Records flow revision pins when given.". Add `COMMENT ON COLUMN` lines for each new column (one sentence each, from spec Section 1).

- [ ] **Step 2: Apply it to the running local database** (orchestrator)

Run from the repo root:
```bash
docker exec -i qp-buildsheet-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20261022120000_build_sheet_flow.sql
docker exec qp-buildsheet-db psql -U postgres -d postgres -c "NOTIFY pgrst, 'reload schema';"
```
Expected: `ALTER TABLE` x3, `DROP FUNCTION`, `CREATE FUNCTION`, `COMMENT` lines, no `ERROR`.

- [ ] **Step 3: Check it**

Run: `docker exec qp-buildsheet-db psql -U postgres -d postgres -tc "select count(*) from form_schemas where kind <> 'form';"`
Expected: `0`.

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/20261022120000_build_sheet_flow.sql docker-compose.yml
git commit -m "feat: form kinds and revision pins for the build sheet flow"
```

---

### Task 2: Form kind in the form service and routes

**Files:**
- Modify: `frontend/src/lib/forms/types.ts` (add `FormKind`, `FormSchema.kind?`, `EvaluationContext.scope?`)
- Modify: `frontend/src/lib/forms/formService.ts` (`toFormSchema`, `createFormSchema`, `submitForm`)
- Modify: `frontend/src/lib/forms/formRoutes.ts`, `frontend/src/lib/forms/resolveFormRoute.ts`
- Test: `frontend/tests/unit/lib/forms/formService/*.test.ts`, existing `resolveFormRoute` / `formRoutes` tests (find with `grep -rl resolveFormRoute tests/unit`)

**Interfaces:**
- Produces:
  - `export type FormKind = 'form' | 'module' | 'flow';`
  - `FormSchema.kind?: FormKind` (always set by `toFormSchema`: `row.kind ?? 'form'`)
  - `EvaluationContext.scope?: FlowScope` (`import type { FlowScope } from '@/lib/flows/types'`; Task 3 creates that type, so do Task 3 Step 3 type file first or add a temporary `// filled by Task 3` import only after Task 3. Order: run Task 3 before this task.)
  - `createFormSchema(schema: Omit<FormSchema, 'id'|'slug'|'created_at'|'updated_at'> & { kind?: 'form' | 'module' })` inserts `kind: schema.kind ?? 'form'`.
  - `submitForm(submission: { form_id; user_id; data; module_revisions?: ModulePins; flow_version?: number })`: adds `p_module_revisions` and `p_flow_version` to the RPC params **only when** `module_revisions` is given.
  - `FormRoute` gains `kind: FormKind`; `findFormBySlug` selects `'id, slug, kind'`.
  - `FormRouteResult` found variant: `{ kind: 'found'; id: string; slug: string; formKind: FormKind }`.

- [ ] **Step 1: Write failing tests**
  - `toFormSchema` via `getFormSchema`: row with `kind: 'module'` maps to `kind: 'module'`; row without `kind` maps to `kind: 'form'`.
  - `createFormSchema({... kind: 'module'})` inserts `kind: 'module'`; without kind inserts `kind: 'form'`.
  - `submitForm` with `module_revisions: { 'die-info': 2 }, flow_version: 1` calls rpc with `p_module_revisions: { 'die-info': 2 }, p_flow_version: 1`; without them the rpc params are exactly the three existing keys.
  - `resolveFormRoute('build-sheet')` with `findFormBySlug` returning `{ id: 'f1', slug: 'build-sheet', kind: 'flow' }` returns `{ kind: 'found', id: 'f1', slug: 'build-sheet', formKind: 'flow' }`.
- [ ] **Step 2: Run** `bunx vitest run tests/unit/lib/forms` - Expected: the new tests FAIL.
- [ ] **Step 3: Implement** the interface changes above. Update existing assertions that now see `kind: 'form'`.
- [ ] **Step 4: Run** `bunx vitest run tests/unit` and `bunx tsc --noEmit -p .` - Expected: PASS, no type errors.
- [ ] **Step 5: Commit** `feat: carry form kind through the form service and routes`

---

### Task 3: Flow types, definition and definition schema

**Files:**
- Create: `frontend/src/lib/flows/types.ts`, `frontend/src/lib/flows/flowDefinitionSchema.ts`, `frontend/src/lib/flows/buildSheet.ts`
- Test: `frontend/tests/unit/lib/flows/buildSheet.test.ts`

**Interfaces:**
- Produces (`types.ts`, exact):

```ts
import type { FormStep, ShowIfCondition } from '@/lib/forms/types';

export type StepData = Record<string, Record<string, unknown>>;
export type BuildType = 'standard' | 'overmold' | 'bgaFcCob';
export type DieArrival = 'waffle_pack' | 'gel_pak' | 'tape' | 'wafer_prep';
export type DieFrom = 'wafer_prep' | 'client';

export interface Build {
  id: string; type: BuildType; name: string;
  dieArrival: DieArrival | null;
  modules: Record<string, StepData>;
}
export interface FlowAnswers {
  start: StepData; services: { waferPrep: boolean }; furnished: StepData;
  waferPrep: StepData | null; builds: Build[]; ending: StepData;
}
export type FixedSectionPath = 'start' | 'services' | 'furnished' | 'waferPrep' | 'ending';
export type SectionPath = FixedSectionPath | `build:${string}:${string}`;
export type PositionSection = SectionPath | 'addBuild';
export interface FlowPosition { section: PositionSection; step: number }

export interface LayoutEntry { key: string; module: string; showIf?: ShowIfCondition }
export interface GuardedField {
  module: string; stepId: string; fieldId: string; label: string;
  type: string; optionValues?: string[];
}
export interface FlowDefinition {
  slug: 'build-sheet'; version: number;
  start: string; furnished: string; waferPrep: string; ending: string;
  layouts: Record<BuildType, LayoutEntry[]>;
  guarded: GuardedField[];
}

export interface BuildMeta { type: BuildType; name: string; dieArrival: DieArrival | null; dieFrom: DieFrom }
export interface FlowScope {
  start: StepData; furnished: StepData; waferPrep: StepData | null;
  build?: { meta: BuildMeta; modules: Record<string, StepData> };
}

export interface ModuleSchema { slug: string; name: string; revision: number; steps: FormStep[] }
export type ModuleSchemas = Record<string, ModuleSchema>;
export type ModulePins = Record<string, number>;
export interface ModuleSeed { slug: string; name: string; description: string; steps: FormStep[] }

export interface Section {
  path: SectionPath; title: string; module: string | null;
  build?: { id: string; name: string };
  steps: FormStep[]; scope: FlowScope;
}
export type SectionStatus = 'not_started' | 'in_progress' | 'complete' | 'needs_attention';
```

- Produces (`buildSheet.ts`): `BUILD_SHEET_FLOW: FlowDefinition`, `BUILD_TYPE_LABELS: Record<BuildType, string>` = `{ standard: 'Standard assembly', overmold: 'Overmold', bgaFcCob: 'BGA / Flip chip / COB' }`, `DIE_ARRIVAL_LABELS: Record<DieArrival, string>` = `{ waffle_pack: 'Waffle pack', gel_pak: 'Gel-Pak', tape: 'Tape', wafer_prep: 'From wafer prep' }`, `MAX_BUILDS = 10`, `moduleSlugsOf(def: FlowDefinition): string[]` (unique slugs, order of first appearance: start, furnished, waferPrep, layouts standard, overmold, bgaFcCob, ending).
- `BUILD_SHEET_FLOW` values: `version: 1`, `start: 'shared-start'`, `furnished: 'furnished-materials'`, `waferPrep: 'wafer-prep'`, `ending: 'shared-ending'`, layouts exactly as spec Section 2 table. The bgaFcCob `wireBond` entry has `showIf: [{ field: 'build.package.package.assembly_type', operator: 'contains', value: 'wire_bond' }]`. `guarded: [{ module: 'bga-package', stepId: 'package', fieldId: 'assembly_type', label: 'Assembly type', type: 'checkbox', optionValues: ['wire_bond'] }]` (Task 10 may append entries).
- Produces (`flowDefinitionSchema.ts`): `flowDefinitionSchema` (zod) with `layouts` entries `{ key: /^[a-z][A-Za-z0-9]*$/ and not 'meta', module: /^[a-z0-9]+(-[a-z0-9]+)*$/, showIf?: z.any() }`, keys unique per layout (superRefine message `Duplicate layout key <key>`), `version` positive int.

- [ ] **Step 1: Write failing tests** in `buildSheet.test.ts`:
  - `flowDefinitionSchema.parse(BUILD_SHEET_FLOW)` does not throw.
  - `moduleSlugsOf(BUILD_SHEET_FLOW)` has length 14 and equals `['shared-start','furnished-materials','wafer-prep','die-info','standard-package','wire-bond','standard-sealing','marking','overmold-package','bga-package','bga-flip-chip','bga-smt','bga-sealing','shared-ending']`.
  - schema rejects a layout with key `meta`, a duplicate key (message contains `Duplicate layout key dieInfo`), and a module slug `Bad Slug`.
  - `BUILD_SHEET_FLOW.layouts.bgaFcCob.map(e => e.key)` equals `['dieInfo','package','wireBond','flipChip','smt','sealing','marking']`.
- [ ] **Step 2: Run** `bunx vitest run tests/unit/lib/flows/buildSheet.test.ts` - Expected: FAIL (module not found).
- [ ] **Step 3: Implement** the three files.
- [ ] **Step 4: Run** the test again and `bunx tsc --noEmit -p .` - Expected: PASS.
- [ ] **Step 5: Commit** `feat: build sheet flow definition and types`

---

### Task 4: Scoped references in the condition evaluator

**Files:**
- Create: `frontend/src/lib/flows/scopedRefs.ts`
- Modify: `frontend/src/lib/forms/conditionalLogic.ts:36-50` (use `resolveReference`)
- Test: `frontend/tests/unit/lib/flows/scopedRefs.test.ts`

**Interfaces:**
- Consumes: `EvaluationContext.scope` (Task 2), `FlowScope` (Task 3).
- Produces: `resolveReference(ref: string, context: EvaluationContext): unknown` returning `undefined` when not found.

Rules (from spec Section 2): split on every `.`.
- 2 non-empty parts: `context.formData[a]?.[b]`.
- `start|furnished|waferPrep` + 2 more parts (3 total): `context.scope?.[p0]?.[p1]?.[p2]` (`waferPrep` null gives undefined).
- `build.meta.<type|name|dieArrival|dieFrom>` (3 parts): `context.scope?.build?.meta[p2]`.
- `build.<key>.<step>.<field>` (4 parts, key not `meta`): `context.scope?.build?.modules[key]?.[step]?.[field]`.
- Anything else: `console.warn(\`Invalid field reference: ${ref}\`)` and `undefined`.

`evaluateCondition` becomes: `const fieldValue = resolveReference(field, context); if (fieldValue === undefined) return false; return evaluateOperator(...)`.

- [ ] **Step 1: Write failing tests** covering each row above with a scope fixture `{ start: { project: { po: 'PO1' } }, furnished: {}, waferPrep: null, build: { meta: { type: 'bgaFcCob', name: 'B1', dieArrival: 'wafer_prep', dieFrom: 'wafer_prep' }, modules: { package: { package: { assembly_type: ['wire_bond'] } } } } }`; plus: `waferPrep.a.b` with null waferPrep is undefined; `start.project.po` without scope is undefined and does not warn; `build.meta.colour` warns; `a.b.c.d.e` warns; and an `evaluateCondition` test that `{ field: 'build.package.package.assembly_type', operator: 'contains', value: 'wire_bond' }` is true (the old first-dot bug made it false).
- [ ] **Step 2: Run** `bunx vitest run tests/unit/lib/flows/scopedRefs.test.ts` - Expected: FAIL.
- [ ] **Step 3: Implement** `scopedRefs.ts` and wire it into `evaluateCondition`.
- [ ] **Step 4: Run** `bunx vitest run tests/unit` - Expected: PASS (existing condition tests unchanged).
- [ ] **Step 5: Commit** `feat: resolve scoped field references in conditions`

---

### Task 5: Answer helpers and build operations

**Files:**
- Create: `frontend/src/lib/flows/answers.ts`, `frontend/src/lib/flows/builds.ts`
- Test: `frontend/tests/unit/lib/flows/answers.test.ts`, `frontend/tests/unit/lib/flows/builds.test.ts`

**Interfaces:**
- Produces (`answers.ts`):
  - `emptyAnswers(): FlowAnswers` = `{ start: {}, services: { waferPrep: false }, furnished: {}, waferPrep: null, builds: [], ending: {} }`
  - `hasAnswers(data: StepData | null | undefined): boolean`: true when any value is not `undefined`, `null`, `''` or an empty array.
  - `parseBuildPath(path: SectionPath): { buildId: string; key: string } | null`
  - `sectionData(answers: FlowAnswers, path: SectionPath): StepData` (`services` returns `{}`; missing build or key returns `{}`; `waferPrep` null returns `{}`).
  - `setSectionData(answers: FlowAnswers, path: SectionPath, data: StepData): FlowAnswers` (immutable; `services` and unknown build ids return `answers` unchanged; `waferPrep` sets the object even when it was null).
- Produces (`builds.ts`):
  - `newBuildId(random = Math.random): string` (`b_` + 10 base36 chars)
  - `dieFromOf(build: Pick<Build, 'dieArrival'>): DieFrom`
  - `addBuild(answers, type: BuildType, random?): FlowAnswers` (name `${BUILD_TYPE_LABELS[type]} ${n}` with lowest `n >= 1` not used case-insensitively; `dieArrival: null`, `modules: {}`; throws `Error('At most 10 builds per order')` at `MAX_BUILDS`)
  - `removeBuild(answers, id: string): FlowAnswers`
  - `removeBuildsOfType(answers, type: BuildType): FlowAnswers`
  - `renameBuild(answers, id: string, name: string): FlowAnswers` (stores the raw string)
  - `buildNameError(answers, id: string): string | null` returns `'Enter a build name'` (empty after trim), `'Use 60 characters or fewer'`, `'Another build already has this name'` (case-insensitive, trimmed), else null.
  - `setDieArrival(answers, id: string, arrival: DieArrival | null): FlowAnswers`
  - `setWaferPrep(answers, on: boolean): FlowAnswers` (on: `waferPrep = answers.waferPrep ?? {}`; off: `waferPrep = null` and every build with `wafer_prep` gets `dieArrival: null`)
  - `buildHasAnswers(build: Build): boolean` (any module `hasAnswers`)
  - `needsConfirmToDisableWaferPrep(answers): boolean` (`hasAnswers(waferPrep)` or any build uses `wafer_prep`)

- [ ] **Step 1: Write failing tests**, including: two `addBuild(standard)` give names `Standard assembly 1` and `Standard assembly 2`; after removing build 1 the next add is `Standard assembly 1`; ids match `/^b_[a-z0-9]{10}$/` and differ; adding an 11th build throws `At most 10 builds per order`; `buildNameError` for `'  '`, 61 chars, and `'standard assembly 2 '` against `Standard assembly 2`; `setWaferPrep(false)` resets only `wafer_prep` builds; `sectionData`/`setSectionData` round trip for `start`, `waferPrep` (from null), and `build:<id>:dieInfo`; `setSectionData` on `services` returns the same object.
- [ ] **Step 2: Run** `bunx vitest run tests/unit/lib/flows/answers.test.ts tests/unit/lib/flows/builds.test.ts` - Expected: FAIL.
- [ ] **Step 3: Implement** both files.
- [ ] **Step 4: Run** the tests - Expected: PASS, 100% for both files.
- [ ] **Step 5: Commit** `feat: flow answer helpers and build operations`

---

### Task 6: Scope and resolveFlow

**Files:**
- Create: `frontend/src/lib/flows/scope.ts`, `frontend/src/lib/flows/resolveFlow.ts`, `frontend/src/lib/flows/flowErrors.ts`
- Create: `frontend/tests/unit/lib/flows/fixtures.ts`
- Test: `frontend/tests/unit/lib/flows/resolveFlow.test.ts`

**Interfaces:**
- Produces:
  - `buildScope(answers: FlowAnswers, build?: Build): FlowScope` (`build.meta.dieFrom` via `dieFromOf`).
  - `class MissingModuleError extends Error { constructor(public slug: string) }` (message `Module not loaded: <slug>`), `class MissingRevisionError extends Error { constructor(public slug: string, public revision: number) }` (message `Module revision missing: <slug>@<revision>`).
  - `resolveFlow(def: FlowDefinition, modules: ModuleSchemas, answers: FlowAnswers): Section[]`.
- Order: start, services (`module: null`, `steps: []`, title `Services and builds`), furnished, waferPrep when `answers.services.waferPrep`, then each build in array order and each layout entry whose `showIf` passes with `{ formData: {}, currentStep: 0, scope: buildScope(answers, build) }`, then ending. Build section path `build:<id>:<key>`, title `<module name>`, `build: { id, name }`. Every section's `scope` is `buildScope(answers, build?)`. A slug missing from `modules` throws `MissingModuleError`.
- Fixture `testModules()`: for every slug in `moduleSlugsOf(BUILD_SHEET_FLOW)`, `{ slug, name: <slug as Title Case>, revision: 1, steps: [{ id: 'main', title: 'Main', fields: [{ id: 'note', type: 'text', label: 'Note', validation: { required: true } }] }] }`, except `bga-package`, whose step is `{ id: 'package', ..., fields: [{ id: 'assembly_type', type: 'checkbox', label: 'Assembly type', options: [{label:'Wire bond', value:'wire_bond'},{label:'Flip chip', value:'flip_chip'}] }] }`. `answersWith(partial)` = `{ ...emptyAnswers(), ...partial }`.

- [ ] **Step 1: Write failing tests**: wafer prep off gives paths `['start','services','furnished','ending']`; on adds `waferPrep` after `furnished`; a standard build yields keys `dieInfo, package, wireBond, sealing, marking` in order with modules `die-info, standard-package, wire-bond, standard-sealing, marking`; an overmold build yields 4 sections; a bgaFcCob build omits `wireBond` unless `modules.package.package.assembly_type` contains `wire_bond`; two builds keep array order; build section scope has `build.meta.name`; missing `marking` in modules throws `MissingModuleError` with `slug === 'marking'`.
- [ ] **Step 2: Run** `bunx vitest run tests/unit/lib/flows/resolveFlow.test.ts` - Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** - Expected: PASS.
- [ ] **Step 5: Commit** `feat: resolve visible build sheet sections`

---

### Task 7: Envelope schema, pruning and validation

**Files:**
- Create: `frontend/src/lib/flows/flowAnswersSchema.ts`, `frontend/src/lib/flows/pruneHidden.ts`, `frontend/src/lib/flows/validateSection.ts`, `frontend/src/lib/flows/validateFlowSubmission.ts`
- Modify: `frontend/src/lib/forms/submissionValidation.ts` (`validateSubmission(schema, data, scope?: FlowScope)`, context gets `scope`)
- Test: `frontend/tests/unit/lib/flows/flowAnswersSchema.test.ts`, `validateSection.test.ts`, `validateFlowSubmission.test.ts`

**Interfaces:**
- Consumes: Tasks 3, 5, 6.
- Produces:
  - `flowAnswersSchema` (zod, strict objects) exactly as spec Section 4 step 1, with superRefine messages `Duplicate build id` and `Another build already has this name` (path `['builds', i, 'name']`).
  - `pruneHidden(steps: FormStep[], data: StepData, context: EvaluationContext): StepData`: keeps only steps that are index 0 or pass `shouldShowStep`, and within them drops fields whose `showIf` fails (calculated fields kept). Unknown step ids are kept (so `validateSubmission` still reports them).
  - `servicesErrors(answers: FlowAnswers): Record<string, string>` keys: `services.order` -> `Choose wafer prep or at least one assembly build`; `builds.<id>.name` -> `buildNameError`; `builds.<id>.dieArrival` -> `Choose how the die arrive` (null) or `Wafer prep is not selected` (`wafer_prep` while off).
  - `validateSection(section: Section, answers: FlowAnswers): { errors: Record<string, string>; data: StepData }`: services uses `servicesErrors` and `data: {}`; others run `validateSubmission({ steps: section.steps } as FormSchema, pruneHidden(...), section.scope)`.
  - `interface FlowValidationResult { valid: boolean; errors: Record<string, Record<string, string>>; data: FlowAnswers | null }`
  - `validateFlowSubmission(def: FlowDefinition, modules: ModuleSchemas, raw: unknown): FlowValidationResult`: shape failure returns `{ valid: false, errors: { envelope: { <issue path joined by '.'>: <message> } }, data: null }`; otherwise resolves sections, validates each, collects non-empty error maps by `section.path`, and returns cleaned `data` built from `emptyAnswers()`: hidden sections dropped (`waferPrep` null when off), each build keeps only its visible layout keys, every visible section's data is the validated `data`.

- [ ] **Step 1: Write failing tests**: envelope rejects an extra top-level key, 11 builds, a bad id, `dieArrival: 'box'`, duplicate names `'A'` and `' a '`; `servicesErrors` returns `services.order` for an empty order and nothing when wafer prep is on with no builds; a build with `wafer_prep` while off gets `Wafer prep is not selected`; `validateSection` on a fixture section with empty answers reports `main.note`; a hidden step's data is removed by `pruneHidden`; `validateFlowSubmission` of a complete one-standard-build order is valid and `data.waferPrep === null` even if the input had wafer prep answers with `services.waferPrep: false`; a bgaFcCob build without wire bond drops `modules.wireBond` answers without error; per-section errors are keyed `build:<id>:dieInfo`; `validateSubmission` passes `scope` so a step with `showIf` on `start.main.note` is validated only when that is set.
- [ ] **Step 2: Run** `bunx vitest run tests/unit/lib/flows` - Expected: FAIL for the new files.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `bunx vitest run tests/unit` - Expected: PASS.
- [ ] **Step 5: Commit** `feat: validate build sheet orders by section`

---

### Task 8: Section status, migrations and navigation

**Files:**
- Create: `frontend/src/lib/flows/sectionStatus.ts`, `frontend/src/lib/flows/migrateFlowAnswers.ts`, `frontend/src/lib/flows/navigation.ts`
- Test: `frontend/tests/unit/lib/flows/sectionStatus.test.ts`, `migrateFlowAnswers.test.ts`, `navigation.test.ts`

**Interfaces:**
- Produces:
  - `sectionStatus(section: Section, answers: FlowAnswers, submitAttempted: boolean): SectionStatus` (services counts as answered when wafer prep is on or there is a build).
  - `canJump(sections: Section[], answers: FlowAnswers): boolean`: start and services both have no `validateSection` errors.
  - `FLOW_MIGRATIONS: Record<number, (answers: unknown) => unknown>` (empty for version 1).
  - `migrateFlowAnswers(answers: unknown, from: number, to = BUILD_SHEET_FLOW.version, registry = FLOW_MIGRATIONS): unknown`: equal versions return input; applies `registry[v]` for `v = from .. to-1`; `from > to` or a missing step throws `Error(\`No flow migration from version ${v}\`)`.
  - `navOrder(sections: Section[], answers: FlowAnswers): PositionSection[]`: section paths with `'addBuild'` inserted directly before `'ending'` when `answers.builds.length` is between 1 and `MAX_BUILDS - 1`.
  - `nextPosition(order: PositionSection[], current: PositionSection): FlowPosition | null` (next entry, `step: 0`; null at the end).
  - `previousPosition(order, current, lastStepOf: (path: PositionSection) => number): FlowPosition | null` (previous entry at its last step).
  - `resumePosition(sections: Section[], answers: FlowAnswers, saved: FlowPosition | null): FlowPosition`: saved when its section is in `navOrder`; otherwise the first section whose status (with `submitAttempted = true`) is `needs_attention`; otherwise `{ section: 'start', step: 0 }`.

- [ ] **Step 1: Write failing tests** for each status (empty -> `not_started`; partial -> `in_progress`; partial with `submitAttempted` -> `needs_attention`; valid -> `complete`); `canJump` false until start and services pass; migration identity, a two-step fake registry applied in order, a missing step and a downgrade both throw; `navOrder` with 0, 1 and 10 builds; `nextPosition` at the end is null; `resumePosition` with a saved position for a removed build falls back to the first `needs_attention` section.
- [ ] **Step 2: Run** `bunx vitest run tests/unit/lib/flows` - Expected: FAIL for the new files.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** - Expected: PASS.
- [ ] **Step 5: Commit** `feat: section status, flow migrations and navigation order`

---

### Task 9: Field guard

**Files:**
- Create: `frontend/src/lib/flows/flowGuard.ts`
- Test: `frontend/tests/unit/lib/flows/flowGuard.test.ts`

**Interfaces:**
- Produces:
  - `interface GuardViolation { stepId: string; fieldId: string; label: string; reason: 'missing' | 'type' | 'option'; option?: string }`
  - `checkFlowGuard(def: FlowDefinition, slug: string, steps: FormStep[]): GuardViolation[]` (only entries with `module === slug`; `missing` when the step or field id is gone, `type` when `field.type` differs, one `option` violation per listed value absent from `field.options`).
  - `formatGuardViolations(v: GuardViolation[]): string` = `Used by the build sheet flow: ` + `${label} (${stepId}.${fieldId})` joined by `, `.
  - `scopedRefsOf(def: FlowDefinition, seeds: ModuleSeed[]): { from: string; ref: string; targets: Array<{ module: string; stepId: string; fieldId: string }> }[]`: every condition field reference with 3 or more parts that is not `build.meta.*`, found in layout `showIf`s (from = `layout:<type>:<key>`) and in seeded steps' and fields' `showIf` (from = the seed slug). Targets: `start|furnished|waferPrep.<s>.<f>` -> the definition's slug for that section; `build.<key>.<s>.<f>` -> the module of `key` in every layout that contains `key` and (for seeds) also contains the referencing seed slug. Walk `ConditionGroup.rules` recursively.

- [ ] **Step 1: Write failing tests**: removing `assembly_type` from a bga-package copy gives one `missing`; changing its type to `select` gives `type`; dropping the `wire_bond` option gives `option` with `option: 'wire_bond'`; other slugs give `[]`; `formatGuardViolations` exact string `Used by the build sheet flow: Assembly type (package.assembly_type)`; `scopedRefsOf(BUILD_SHEET_FLOW, [])` returns one entry targeting `{ module: 'bga-package', stepId: 'package', fieldId: 'assembly_type' }`; a seed with a nested group condition on `start.main.po` is found.
- [ ] **Step 2: Run** - Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** - Expected: PASS.
- [ ] **Step 5: Commit** `feat: guard module fields the build sheet flow depends on`

---

### Task 10: Module content from the FigJam board (orchestrator)

Done by the orchestrator, not a subagent: it needs the FigJam "QP build sheet Flows" board open in Figma desktop (read with `mcp__Figma__get_figjam`).

**Files:**
- Create: `frontend/src/lib/flows/modules/<slug>.ts` for each of the 14 slugs, each `export const <camelSlug>: ModuleSeed`; `frontend/src/lib/flows/modules/index.ts` exporting `BUILD_SHEET_MODULES: ModuleSeed[]` in `moduleSlugsOf` order.
- Modify: `frontend/src/lib/flows/buildSheet.ts` (`guarded`, if the content references more cross-module fields)
- Test: `frontend/tests/unit/lib/flows/modules.test.ts`

Rules: only relative and `import type` imports (the root seed script imports these files with bun, without the `@/` alias). Today's field types only. Board items that need the rules layer, prefill or lookup data are left out and listed in the module's `description`. die-info has no "Die from wafer prep?" field; its die-from conditions use `build.meta.dieFrom`. bga-package has step `package` with checkbox `assembly_type` including option value `wire_bond`.

- [ ] **Step 1: Write failing tests**: `BUILD_SHEET_MODULES.map(m => m.slug)` equals `moduleSlugsOf(BUILD_SHEET_FLOW)`; each passes `updateFormSchemaInput.parse({ name, description, steps })`; `checkFlowGuard(BUILD_SHEET_FLOW, m.slug, m.steps)` is `[]` for every module; every `scopedRefsOf(BUILD_SHEET_FLOW, BUILD_SHEET_MODULES)` target is listed in `BUILD_SHEET_FLOW.guarded`; no die-info field label matches `/wafer prep\?/i`.
- [ ] **Step 2: Transcribe** the board into the 14 files.
- [ ] **Step 3: Run** `bunx vitest run tests/unit/lib/flows/modules.test.ts` - Expected: PASS.
- [ ] **Step 4: Commit** `feat: build sheet module content from the flow board`

---

### Task 11: Flow service, drafts and the load endpoint

**Files:**
- Create: `frontend/src/lib/flows/flowService.ts`, `frontend/src/lib/flows/flowDrafts.ts`, `frontend/src/lib/flows/flowResponses.ts` (load part), `frontend/src/pages/api/flows/build-sheet.ts`
- Test: `frontend/tests/unit/lib/flows/flowService.test.ts`, `flowDrafts.test.ts`, `flowResponses.load.test.ts`

Mock Supabase as `tests/unit/lib/forms/formService/reads-and-drafts.test.ts` does (`vi.hoisted` + `vi.mock('@/lib/db/supabase', ...)`).

**Interfaces:**
- Produces (`flowService.ts`):
  - `getFlowForm(slug = 'build-sheet'): Promise<FormSchema | null>` (`form_schemas`, `slug`, `kind = 'flow'`, `deleted_at is null`, `maybeSingle`, mapped like `toFormSchema`: export `toFormSchema` from `formService.ts` and reuse it).
  - `moduleIdsBySlug(slugs: string[]): Promise<Record<string, string>>` (`kind = 'module'`, not deleted; any missing slug throws `MissingModuleError`).
  - `latestModuleRevisions(slugs: string[]): Promise<ModulePins>` (max `revision` per id from `form_schema_versions` with `.in('form_schema_id', ids)`).
  - `loadPinnedModules(pins: ModulePins): Promise<ModuleSchemas>` (`getFormSchemaVersion(id, rev)`; null throws `MissingRevisionError`; a slug no longer a live module throws `MissingRevisionError` too).
- Produces (`flowDrafts.ts`):
  - `interface FlowDraft { form_id: string; user_id: string; data: unknown; module_revisions: ModulePins | null; flow_version: number | null; flow_position: FlowPosition | null; last_saved_at: string }`
  - `getFlowDraft(formId: string, userId: string): Promise<FlowDraft | null>`
  - `saveFlowDraft(input: { formId: string; userId: string; data: FlowAnswers; position: FlowPosition; pins: ModulePins; flowVersion: number }): Promise<FlowDraft>`: reads the existing row; upserts on `form_id,user_id` with `module_revisions = existing?.module_revisions ?? pins`, `flow_version = existing?.flow_version ?? flowVersion`, `current_step: 0`, `completed_steps: []`.
- Produces (`flowResponses.ts`): `loadFlowResponse(user: AuthorizedUser): Promise<Response>`: 404 `{ error: 'Build sheet not found' }` when no flow row; `ensureFormAccess` result when denied; pins = draft pins or `latestModuleRevisions(moduleSlugsOf(BUILD_SHEET_FLOW))`; `MissingRevisionError` or `MissingModuleError` -> `Sentry.captureException(error)` and 409 `{ error: 'This build sheet version is no longer available. Contact QP.' }`; 200 `{ formId, name, modules, pins, answers, position }` where answers = `migrateFlowAnswers(draft.data, draft.flow_version ?? 1)` or `emptyAnswers()`, position = `draft?.flow_position ?? null`. Other errors -> `safeApiErrorResponse`.
- Route `GET /api/flows/build-sheet`: `requireRole(locals)` then `loadFlowResponse(user)`.

- [ ] **Step 1: Write failing tests** for each function, including: `saveFlowDraft` keeps existing pins `{ 'die-info': 1 }` when called with `{ 'die-info': 2 }`; load with no draft returns latest pins and `emptyAnswers()`; load with a draft returns the draft pins and migrated answers; missing revision returns 409 with the exact message and calls `Sentry.captureException` (mock `@sentry/astro`); client without access gets the 403 from `ensureFormAccess`.
- [ ] **Step 2: Run** `bunx vitest run tests/unit/lib/flows` - Expected: FAIL for new files.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `bunx vitest run tests/unit` and `bunx tsc --noEmit -p .` - Expected: PASS.
- [ ] **Step 5: Commit** `feat: load the build sheet with pinned module revisions`

---

### Task 12: Kind gating and module editing access

**Files:**
- Create: `frontend/src/lib/flows/requireFormEditor.ts`
- Modify: `frontend/src/lib/auth/routeAccess.ts`, `frontend/src/pages/api/forms/index.ts`, `frontend/src/pages/api/forms/[id].ts`, `frontend/src/pages/api/forms/[id]/permissions.ts`, `frontend/src/pages/api/forms/[id]/update.ts`, `frontend/src/pages/api/forms/[id]/rollback.ts`, `frontend/src/pages/api/forms/[id]/versions.ts`, `frontend/src/pages/api/forms/create.ts`, `frontend/src/lib/forms/validation.ts`, `frontend/src/pages/forms/[slug].astro`, `frontend/src/pages/dev/forms/[slug]/edit.astro`
- Test: `frontend/tests/unit/lib/flows/requireFormEditor.test.ts`, existing `tests/unit/lib/auth/routeAccess*.test.ts`, `tests/unit/api/forms/{index,id,permissions,update,versioning}.test.ts`, new `tests/unit/api/forms/rollback.test.ts` if none exists

**Interfaces:**
- Produces: `requireFormEditor(locals: APIContext['locals'], formId: string): Promise<{ user: AuthorizedUser; schema: FormSchema } | Response>`: `requireRole(locals, ['admin','developer'])`; schema null -> 404 `Form not found`; admin and `schema.kind !== 'module'` -> 403 `Forbidden: insufficient role`.
- Behaviour:
  - `routeAccess`: a path matching `^/dev/forms/[^/]+/edit/?$` allows staff; `/dev/forms/new` stays developer-only.
  - `GET /api/forms`: clients never receive `kind === 'module'` rows.
  - `GET /api/forms/[id]`: a client asking for a module gets 404.
  - `DELETE /api/forms/[id]`: a `flow` row, or a `module` whose slug is in `moduleSlugsOf(BUILD_SHEET_FLOW)`, gets 409 `{ error: 'This module is used by the build sheet flow' }` (flow: `'The build sheet flow cannot be deleted'`).
  - permissions GET/POST/DELETE: `getFormSchema(id)` null or `kind === 'module'` -> 404.
  - update: `requireFormEditor`; `kind === 'flow'` -> 400 `{ error: 'The build sheet flow is defined in code' }`; module with `checkFlowGuard` violations -> 400 `{ error: formatGuardViolations(v), violations: v }`.
  - rollback: `requireFormEditor`; for a module, load the target with `getFormSchemaVersion(id, input.revision)` and apply the same guard to `target.steps` before rolling back.
  - versions: `requireFormEditor`.
  - `createFormSchemaInput` gains `kind: z.enum(['form', 'module']).optional()`; create passes it to `createFormSchema`.
  - `[slug].astro`: `route.formKind === 'module'` renders the not-found branch with status 404; passes `formKind` to `FormFillPage` (Task 18 adds the prop; until then pass nothing).
  - `edit.astro`: an admin (`Astro.locals.user?.role === 'admin'`) on a non-module redirects to `/dev/forms`; `formKind === 'flow'` renders `<main>` with "The build sheet flow is defined in code. Edit its modules from the Modules tab." and a link to `/dev/forms`.

- [ ] **Step 1: Write failing tests** for every behaviour line above (one test each, plus Review Focus 5: admin update on a `form` row returns 403, admin GET versions on a module returns 200).
- [ ] **Step 2: Run** `bunx vitest run tests/unit/api tests/unit/lib` - Expected: new tests FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `bunx vitest run tests/unit` and `bunx tsc --noEmit -p .` - Expected: PASS.
- [ ] **Step 5: Commit** `feat: hide modules from clients and let admins edit modules`

---

### Task 13: Flow draft save and submit

**Files:**
- Modify: `frontend/src/lib/flows/flowResponses.ts` (add two functions), `frontend/src/pages/api/forms/[id]/draft.ts`, `frontend/src/pages/api/forms/[id]/submit.ts`
- Test: `frontend/tests/unit/lib/flows/flowResponses.save.test.ts`, `flowResponses.submit.test.ts`, existing `tests/unit/api/forms/draft.test.ts`, `submit.test.ts`

**Interfaces:**
- Produces:
  - `saveFlowDraftResponse(schema: FormSchema, user: AuthorizedUser, body: unknown): Promise<Response>`: body `{ data, position, pins }`; `flowAnswersSchema` failure -> 400 `{ error: 'Validation failed', details }`; position must match `{ section: string, step: int >= 0 }` else 400; when the existing draft has no pins, `pins` must be a record of positive ints (else 400 `Pins required`) and `loadPinnedModules(pins)` must succeed (409 as in Task 11); then `saveFlowDraft(...)` with `flowVersion: BUILD_SHEET_FLOW.version`; 200 `{ draft }`.
  - `submitFlowResponse(schema: FormSchema, user: AuthorizedUser, body: unknown): Promise<Response>`: pins from the draft row, else `body.pins`, else 400 `Pins required`; modules via `loadPinnedModules` (409 + Sentry); answers `migrateFlowAnswers(body.data, draft?.flow_version ?? BUILD_SHEET_FLOW.version)`; invalid -> 400 `{ error: 'Validation failed', details: result.errors }`; then `submitForm({ form_id: schema.id, user_id: user.id, data: result.data, module_revisions: pins, flow_version: BUILD_SHEET_FLOW.version })`; 200 `{ id }`.
- `draft.ts` GET: `getFormSchema(formId)` null -> 404 before the access check (fixes the existing bug). POST: after the access check, `schema.kind === 'flow'` -> `saveFlowDraftResponse`.
- `submit.ts`: after the access check, `schema.kind === 'flow'` -> `submitFlowResponse`.

- [ ] **Step 1: Write failing tests**: second save with different pins keeps the first pins; first save without pins -> 400; bad envelope -> 400; submit uses draft pins over body pins; submit with a missing revision -> 409 and Sentry; invalid order -> 400 with `details.services['services.order']`; valid order calls `submitForm` with `module_revisions` and `flow_version: 1`; GET draft on a deleted form -> 404.
- [ ] **Step 2: Run** - Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `bunx vitest run tests/unit` - Expected: PASS.
- [ ] **Step 5: Commit** `feat: save and submit build sheet orders with pinned revisions`

---

### Task 14: Confirm dialog and flow draft hooks

**Files:**
- Create: `frontend/src/components/flows/ConfirmDialog.tsx`, `useConfirm.ts`, `useFlowDraft.ts`, `useFlowLoad.ts`
- Test: `frontend/tests/unit/components/flows/ConfirmDialog.test.tsx`, `useFlowDraft.test.tsx`, `useFlowLoad.test.tsx`

**Interfaces:**
- Produces:
  - `ConfirmDialog({ open, message, confirmLabel, onConfirm, onCancel }: { open: boolean; message: string; confirmLabel: string; onConfirm(): void; onCancel(): void })` on `@/components/ui/dialog`, title `Are you sure?`, buttons `Cancel` and `confirmLabel`.
  - `useConfirm(): { confirm(message: string, confirmLabel?: string): Promise<boolean>; dialog: JSX.Element }` (default label `Remove`).
  - `useFlowLoad(): { state: 'loading' } | { state: 'error'; message: string } | { state: 'ready'; data: FlowLoad }` where `FlowLoad = { formId: string; name: string; modules: ModuleSchemas; pins: ModulePins; answers: FlowAnswers; position: FlowPosition | null }`, fetched with `authFetch('/api/flows/build-sheet')`; 409 uses the response's `error`.
  - `useFlowDraft(load: FlowLoad, autoSaveInterval = 30000): { answers: FlowAnswers; setAnswers(next: FlowAnswers): void; position: FlowPosition; setPosition(p: FlowPosition): void; saving: boolean; lastSavedAt: string | null; error: string | null; saveNow(): Promise<void> }`. Initial position `resumePosition(resolveFlow(BUILD_SHEET_FLOW, load.modules, load.answers), load.answers, load.position)`. `saveNow` POSTs `/api/forms/${load.formId}/draft` with `{ data, position, pins: load.pins }` via `authFetch`; follows the ref pattern and interval of `src/components/forms/useFormDraft.ts`.

- [ ] **Step 1: Write failing tests**: confirm resolves true on the confirm button and false on Cancel and on Escape; `useFlowLoad` ready, 409 message, network error message `Failed to load the build sheet`; `useFlowDraft` posts the exact body, sets `error` on a non-ok response, autosaves after the interval (fake timers).
- [ ] **Step 2: Run** - Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** - Expected: PASS.
- [ ] **Step 5: Commit** `feat: flow load, draft autosave and confirm dialog hooks`

---

### Task 15: Flow section renderer

**Files:**
- Create: `frontend/src/components/flows/FlowSection.tsx`
- Test: `frontend/tests/unit/components/flows/FlowSection.test.tsx`

**Interfaces:**
- Produces: `FlowSection(props: { section: Section; formId: string; data: StepData; step: number; onChange(data: StepData): void; onStepChange(step: number): void; onBack(): void; onDone(): void; isFirst: boolean; isLast: boolean; submitting: boolean })`.
- Visible steps: index 0 or `shouldShowStep` with `{ formData: data, currentStep: step, formId, scope: section.scope }`. Renders `FormStep` for the clamped current step (an out-of-range `step` shows the last visible step). Heading: `section.build ? \`${section.build.name}: ${section.title}\` : section.title`. Next validates like `MultiStepForm.validateCurrentStep` (`validateStepFields` + `validateGroupFields`); on the last visible step it calls `onDone`. Back: `step > 0` -> `onStepChange(step - 1)`, else `onBack` (disabled when `isFirst && step === 0`). Next is labelled `Submit` when `isLast` and on the last visible step (`Submitting...` while `submitting`). A section with no steps shows `Nothing to fill in here.` and Next.

- [ ] **Step 1: Write failing tests**: renders the build-prefixed heading; Next with an empty required field shows `Note is required` and does not call `onDone`; filling it and pressing Next calls `onDone`; Back on step 0 calls `onBack`; a step hidden by a `start.*` condition is skipped; `Submit` label on the last section.
- [ ] **Step 2: Run** - Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** - Expected: PASS.
- [ ] **Step 5: Commit** `feat: render a build sheet section with the form engine`

---

### Task 16: Services step

**Files:**
- Create: `frontend/src/components/flows/ServicesStep.tsx`, `frontend/src/components/flows/BuildRow.tsx`
- Test: `frontend/tests/unit/components/flows/ServicesStep.test.tsx`, `BuildRow.test.tsx`

**Interfaces:**
- Consumes: Task 5 operations, `useConfirm` (Task 14).
- Produces:
  - `ServicesStep(props: { answers: FlowAnswers; errors: Record<string, string>; onChange(next: FlowAnswers): void; confirm(message: string, label?: string): Promise<boolean> })`
  - `BuildRow(props: { build: Build; answers: FlowAnswers; error: { name?: string; dieArrival?: string }; onChange(next: FlowAnswers): void; onRemove(): void })`
- Copy (exact): fieldset legends `Services` and `<type label> builds`; checkbox labels `Wafer prep`, `Standard assembly`, `Overmold`, `BGA / Flip chip / COB`; name input label `Build name`; select label `How will the die arrive?` with first option `Choose...` (value `''`) and `DIE_ARRIVAL_LABELS` (`wafer_prep` only while wafer prep is on); remove button `Remove <build name>`; add button `Add another <type label> build`, disabled at `MAX_BUILDS` with text `At most 10 builds per order`; order error shown in a `role="alert"` paragraph.
- Confirm copy: wafer prep off `Turn off wafer prep? Its answers will be removed, and builds using wafer prep die will need a new die arrival.` (label `Turn off`); untick a type with answers `Remove all <type label> builds and their answers?`; remove a build with answers `Remove <name>? Its answers will be deleted.`. No confirm when nothing would be lost.
- Name errors come from `buildNameError` (live) merged with `errors['builds.<id>.name']`; die errors from `errors['builds.<id>.dieArrival']`.

- [ ] **Step 1: Write failing tests**: ticking Standard adds `Standard assembly 1`; unticking with no answers removes without confirm; unticking with answers asks and keeps the builds on cancel; turning off wafer prep with a `wafer_prep` build asks and on confirm resets the arrival (Review Focus 4); clearing a name shows `Enter a build name` with `aria-invalid="true"`; `wafer_prep` option hidden while off; add disabled at 10 builds; every control reachable with Tab (`userEvent.tab`) in DOM order.
- [ ] **Step 2: Run** - Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** - Expected: PASS.
- [ ] **Step 5: Commit** `feat: services step with builds, names and die arrival`

---

### Task 17: Outline and add-another-build step

**Files:**
- Create: `frontend/src/components/flows/FlowOutline.tsx`, `frontend/src/components/flows/AddAnotherBuild.tsx`
- Test: `frontend/tests/unit/components/flows/FlowOutline.test.tsx`, `AddAnotherBuild.test.tsx`

**Interfaces:**
- Produces:
  - `interface OutlineItem { path: SectionPath; title: string; group?: string; status: SectionStatus }`
  - `FlowOutline(props: { items: OutlineItem[]; current: PositionSection; canJump: boolean; onJump(path: SectionPath): void })`: `<nav aria-label="Build sheet sections">` with an ordered list; consecutive items with the same `group` sit under a group heading; each item is a button, `aria-current="step"` when current, disabled when `!canJump` and the path is not `start` or `services`; status text `Not started`, `In progress`, `Complete`, `Needs attention` in the button's accessible name, as `<title>, <status>`; progress line `<n> of <total> sections complete`. On screens below `md` the list sits in a `Sheet` opened by a `Sections` button (`aria-expanded`); choosing an item closes it.
  - `AddAnotherBuild(props: { onAdd(type: BuildType): void; onContinue(): void; onBack(): void })`: heading `Add another build?`, one button per type `Add a <type label> build`, `Continue`, `Back`.

- [ ] **Step 1: Write failing tests**: only start and services enabled when `canJump` is false; clicking an enabled item calls `onJump`; current item has `aria-current="step"`; group heading shows the build name once for its sections; progress text counts `complete`; the `Sections` button toggles `aria-expanded`; AddAnotherBuild calls `onAdd('overmold')`.
- [ ] **Step 2: Run** - Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** - Expected: PASS.
- [ ] **Step 5: Commit** `feat: build sheet outline and add-another-build step`

---

### Task 18: FlowRunner and page wiring

**Files:**
- Create: `frontend/src/components/flows/FlowRunner.tsx`
- Modify: `frontend/src/components/forms/FormFillPage.tsx` (`formKind?: FormKind`; `'flow'` renders `FlowRunner`), `frontend/src/pages/forms/[slug].astro` (pass `formKind={route.formKind}`)
- Test: `frontend/tests/unit/components/flows/FlowRunner.test.tsx`, existing FormFillPage test if present

**Interfaces:**
- Consumes: Tasks 5-8, 14-17.
- Produces: `FlowRunner()` (no props). Loading `Loading build sheet...`; error in a red `Alert`; the same ITAR `<aside>` as `FormFill.tsx`; heading from `load.name`.
- Behaviour: sections = `resolveFlow(BUILD_SHEET_FLOW, modules, answers)`; order = `navOrder`; if `position.section` is not in order, move to `resumePosition(...)` (Review Focus 1). Renders `ServicesStep` (with its own Next/Back; Next blocked while `servicesErrors` is non-empty, showing them), `AddAnotherBuild` (add -> `addBuild` and go to that build's first section), or `FlowSection`. Moving between sections calls `saveNow`. Outline items from sections with `sectionStatus(section, answers, submitAttempted)`; group = build name. Submit: set `submitAttempted`; `validateFlowSubmission`; invalid -> jump to the first section with errors and show `Some sections need attention.`; valid -> POST `/api/forms/${formId}/submit` with `{ data: answers, pins }`; success shows `Build sheet submitted.` in a green Alert; failure shows the server `error`.

- [ ] **Step 1: Write failing tests** (mock `authFetch`, use `testModules()`): first render shows Start; outline items beyond Services disabled until Start and Services pass; ticking Overmold and pressing Next walks into `Overmold 1: Die Info`; removing the build you are on (via outline back to Services) lands on a visible section; Submit with an empty section jumps there and shows `Some sections need attention.`; a complete order posts the exact body and shows `Build sheet submitted.`; `FormFillPage` with `formKind="flow"` renders FlowRunner.
- [ ] **Step 2: Run** - Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `bunx vitest run tests/unit` and `bunx tsc --noEmit -p .` - Expected: PASS.
- [ ] **Step 5: Commit** `feat: build sheet runner with outline, builds and submit`

---

### Task 19: Builder Modules tab and client-side guard

**Files:**
- Modify: `frontend/src/components/dev/FormBuilderList.tsx` (split into `FormBuilderList.tsx` + `FormListCard.tsx` to stay near 100 lines), `frontend/src/pages/dev/forms/index.astro` (pass `role={Astro.locals.user?.role}`), `frontend/src/pages/dev/forms/new.astro` (pass `initialKind={Astro.url.searchParams.get('kind') === 'module' ? 'module' : 'form'}`), `frontend/src/components/dev/FormBuilder.tsx`, `frontend/src/components/dev/useFormBuilder.ts`
- Test: existing `tests/unit/components/dev/FormBuilderList*.test.tsx`, `useFormBuilder*.test.ts(x)`

**Interfaces:**
- `FormBuilderList({ role }: { role?: UserRole })`: tabs `Forms` and `Modules` using `@/components/ui/tabs`. Forms: `form` and `flow` rows; a flow row shows only `Assign Access`. Modules: `module` rows with `Edit` only; `Create New Module` (to `/dev/forms/new?kind=module`) only for developers; `Create New Form` only for developers. Admins see `Edit` only on modules.
- `FormBuilder({ formId, initialKind })`, `useFormBuilder(formId?, initialKind: 'form' | 'module' = 'form')`: keeps `kind` and `slug` from the loaded schema; create sends `kind`; before an update of a module, `checkFlowGuard(BUILD_SHEET_FLOW, slug, savedSteps)` non-empty -> `setError(formatGuardViolations(v))` and no request; a non-ok response with a JSON `error` shows that message, otherwise `Failed to save form`.

- [ ] **Step 1: Write failing tests**: tabs filter rows by kind; admin sees no create buttons and no Edit on ordinary forms; creating with `initialKind='module'` posts `kind: 'module'`; saving a module without `assembly_type` shows `Used by the build sheet flow: Assembly type (package.assembly_type)` and makes no fetch; a 400 `{ error: 'X' }` shows `X`.
- [ ] **Step 2: Run** - Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `bunx vitest run tests/unit` - Expected: PASS.
- [ ] **Step 5: Commit** `feat: modules tab and flow field guard in the builder`

---

### Task 20: Admin submission view by section

**Files:**
- Create: `frontend/src/lib/flows/flowSectionsView.ts`, `frontend/src/components/admin/FlowSubmissionData.tsx`
- Modify: `frontend/src/lib/submissions/types.ts` (`Submission.module_revisions?: ModulePins | null`, `flow_version?: number | null`; `SubmissionWithUser.flow_sections?: FlowSectionView[]`), `frontend/src/pages/api/submissions/[id].ts` (`present`), `frontend/src/components/admin/useSubmissionDetail.ts`, `frontend/src/components/admin/SubmissionFormData.tsx`
- Test: `frontend/tests/unit/lib/flows/flowSectionsView.test.ts`, `frontend/tests/unit/components/admin/FlowSubmissionData.test.tsx`, existing submissions API and SubmissionFormData tests

**Interfaces:**
- Produces:
  - `interface FlowSectionView { path: SectionPath; title: string; group?: string; fields: Array<{ key: string; label: string; value: unknown }> }`
  - `flowSectionsView(def: FlowDefinition, modules: ModuleSchemas, answers: FlowAnswers): FlowSectionView[]`: sections from `resolveFlow`; services fields `Wafer prep` (`Yes`/`No`) and, per build, `<name>: type` (type label) and `<name>: die arrival` (arrival label or `Not set`); other sections list each schema field with a stored value, label = field label, key = `<path>.<step>.<field>`.
  - `present()` in `[id].ts`: when `submission.module_revisions`, try `loadPinnedModules` + `flowSectionsView` and add `flow_sections`; on any error leave it out.
  - `useSubmissionDetail` copies `body.flow_sections` onto the detail.
  - `SubmissionFormData`: `submission.flow_sections` present -> `<FlowSubmissionData sections={...} />` (headings per group and section, `dl` of label and value; group rows via `GroupRowsTable`; other objects as JSON like `Value`).

- [ ] **Step 1: Write failing tests**: view for a 2-build order has groups for both build names in order and the services fields; unknown values are skipped; `present` with pins adds `flow_sections`, and leaves it out when loading throws; the component renders section headings and labels.
- [ ] **Step 2: Run** - Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `bunx vitest run tests/unit` - Expected: PASS.
- [ ] **Step 5: Commit** `feat: show build sheet submissions by section in admin`

---

### Task 21: Seed script

**Files:**
- Create: `scripts/seed-build-sheet-modules.ts`

**Interfaces:**
- Consumes: `BUILD_SHEET_MODULES` (`../frontend/src/lib/flows/modules/index.ts`).
- Behaviour: same env and `call()` helper pattern as `scripts/seed-qa-users.ts`. Creator = the profile id of `dev1@qp.local` (look it up the way `seed-qa-users.ts` reads profiles). For each module: `GET /rest/v1/form_schemas?slug=eq.<slug>&select=id,deleted_at`; none -> `POST` `{ name, slug, description, version: 1, kind: 'module', schema: { steps }, created_by }` and print `created <slug>`; exists -> print `kept <slug>` (soft-deleted: `kept <slug> (deleted, not restored)`). Then the flow row: slug `build-sheet`, name `QP Build Sheet`, description `Build sheet order flow. Steps are defined in code.`, `kind: 'flow'`, `schema: { steps: [] }`. Never PATCH. Header comment states it is safe to re-run and never overwrites (D7).

- [ ] **Step 1: Run it** from the repo root: `bun run scripts/seed-build-sheet-modules.ts` - Expected: 15 `created` lines.
- [ ] **Step 2: Run it again** - Expected: 15 `kept` lines.
- [ ] **Step 3: Check revisions**: `docker exec qp-buildsheet-db psql -U postgres -d postgres -tc "select count(*) from form_schema_versions v join form_schemas f on f.id = v.form_schema_id where f.kind in ('module','flow');"` - Expected: `15`.
- [ ] **Step 4: Commit** `chore: seed the build sheet flow and its modules`

---

### Task 22: QA e2e spec (orchestrator reviews closely)

**Files:**
- Create: `frontend/tests/e2e/qa/13-build-sheet-flow.spec.ts`
- Modify: `frontend/tests/e2e/qa/support/data.ts` only if a helper is missing (e.g. `flowFormId()` reading `form_schemas?slug=eq.build-sheet`)

Setup: grant `client1@acme.example.com` access to the `build-sheet` row in `beforeAll`; revoke and delete client1's build-sheet draft and the created submission in `afterAll`. Use `as('client1')`, `as('admin1')`, `axeViolations` from `support/fixtures.ts`.

- [ ] **Step 1: Write the tests**:
  - client1 opens `/forms/build-sheet`, fills Start, ticks Wafer prep, Standard and Overmold; sets Standard die arrival `From wafer prep`, Overmold `Gel-Pak`; outline shows both build groups.
  - outline jump to `Overmold 1` die info, and back to Services by keyboard only (Tab + Enter).
  - adding a second Standard build, filling one field, removing it asks to confirm and the outline loses it.
  - reload resumes at the saved section with answers restored.
  - submit with one section empty lands on it with `Some sections need attention.`; completing it and submitting shows `Build sheet submitted.`; the `build_sheets` row has `module_revisions` with 14 keys and `flow_version` 1.
  - admin1 opens the submission and sees section headings `Standard assembly 1` and `Overmold 1`.
  - `axeViolations(page)` is `[]` on the runner, with the outline Sheet open at 375px width, and on the confirm dialog.
- [ ] **Step 2: Run** from `frontend/`: `PW_QA=1 bunx playwright test tests/e2e/qa/13-build-sheet-flow.spec.ts` with the dev server running - Expected: all PASS.
- [ ] **Step 3: Commit** `test: QA e2e for the build sheet flow`

---

### Task 23: Final verification (orchestrator)

- [ ] **Step 1:** `bunx tsc --noEmit -p .` - Expected: no output, exit 0.
- [ ] **Step 2:** `bunx vitest run --coverage tests/unit` - Expected: all pass; coverage 100 / 100 / 100 / 100.
- [ ] **Step 3:** `PW_QA=1 bunx playwright test tests/e2e/qa` - Expected: 13 passes; earlier QA specs unchanged.
- [ ] **Step 4:** grep the diff for em-dashes and emojis: `git diff main --name-only | xargs grep -nP "\x{2014}|\x{2013}" ` - Expected: no matches.
- [ ] **Step 5:** Ask the user before pushing or opening a PR.

## Task order and dependencies

3 -> 2 -> 4 -> 5 -> 6 -> 7 -> 8 -> 9 -> 10 -> 11 -> 12 -> 13 -> 14 -> 15 -> 16 -> 17 -> 18 -> 19 -> 20 -> 21 -> 22 -> 23. Task 1 can run any time before Task 11 is verified against the database. Tasks 10, 21 (run steps), 22 and 23 are done or closely driven by the orchestrator.
