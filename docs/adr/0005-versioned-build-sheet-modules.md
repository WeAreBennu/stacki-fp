# 0005. Compose the build sheet from versioned modules with pinned revisions

- Status: Accepted
- Date: 2026-10-21
- Recorded: 2026-12-17 (WeAreBennu/stacki-fp#175)
- Related: #149 (form schema version history, closes #33), #162 (module and flow engine), #252 (flow version 2 / #250), ADR 0001

## Context

The portal serves one combined build sheet covering shared sections, optional wafer prep, and repeatable assembly builds across three build types (`standard`, `overmold`, and `bgaFcCob`). Many sections share the same questions across build types (for example, die info, wire bond, and marking). Staff also need to edit question wording, fields, and options in the form builder without breaking in-progress drafts or changing how past submissions are read.

## Decision

Split the build sheet into reusable, versioned module rows in `form_schemas` and a code-defined flow that composes them, introduced in PR #162 (`supabase/migrations/20261022120000_build_sheet_flow.sql`):

- Add `form_schemas.kind` (`form`, `module`, or `flow`, default `form`).
- Store module revisions in `form_schema_versions` (added in PR #149). Seed missing modules from `frontend/src/lib/flows/modules/index.ts` (`BUILD_SHEET_MODULES`) using `scripts/seed-build-sheet-modules.ts`; once seeded, the database is the source of truth for module edits. (PR #162 started with 14 modules; PR #252 added `bgaAssemblyType`, bringing the seed list to 15.)
- Define the flow structure in `frontend/src/lib/flows/buildSheet.ts` (`BUILD_SHEET_FLOW`, slug `build-sheet`, currently `version: 2`, up to `MAX_BUILDS = 10`), and compute visible sections in `frontend/src/lib/flows/resolveFlow.ts`.
- Pin `module_revisions` (JSONB keyed by module slug) and `flow_version` on `form_drafts` (along with `flow_position`) and on `build_sheets`. Record both atomically inside `submit_form_and_clear_draft`.
- Load the latest revision per slug when starting a draft and load pinned revisions when opening an existing draft or submission (`frontend/src/lib/flows/flowService.ts`), throwing `MissingRevisionError` if a pinned module or revision is missing.
- Keep a draft's pinned `module_revisions` while its `flow_version` matches the current flow version (`frontend/src/lib/flows/draftPins.ts`). When a draft is on an older `flow_version`, upgrade its answers step by step in `frontend/src/lib/flows/migrateFlowAnswers.ts` (`FLOW_MIGRATIONS`, currently `1` to `2` via `bgaAssemblyTypeFirst`) and switch to the latest modules.
- Guard fields and option values that the flow depends on using `BUILD_SHEET_FLOW.guarded` and `frontend/src/lib/flows/flowGuard.ts`.

## Consequences

- Staff can edit fields inside any module through the form builder without redeploying, while in-progress drafts (on the current flow version) and past submissions stay tied to the module revisions they were filled against.
- Shared modules are edited in one place and reused across build types and repeated builds.
- Changing flow structure (adding build types, changing cross-module branching, or bumping `flow_version`) requires a code change and a migration function in `FLOW_MIGRATIONS`.
- Historical rows in `form_schema_versions` that are referenced by active drafts or submissions must be kept; removing one causes `MissingRevisionError`.
