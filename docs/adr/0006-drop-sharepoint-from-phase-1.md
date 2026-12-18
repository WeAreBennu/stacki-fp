# 0006. Drop SharePoint integration from Phase 1

- Status: Accepted
- Date: 2026-09-25
- Recorded: 2026-12-17 (WeAreBennu/stacki-fp#175)
- Related: #114 (scope update recorded), #153 (confirmed still out of Phase 1), ADR 0002

## Context

SharePoint integration was originally listed as deliverable 9 in Phase 1 (`AGENTS.md`, scope updated 2026-09-14). On 2026-09-25, in the same `AGENTS.md` update merged with PR #114, it was removed from the Phase 1 deliverables list and moved to the out-of-scope (Phase 2) list.

## Decision

Drop SharePoint integration from Phase 1. Store structured submission records, uploaded files, and generated PDFs in Supabase (PostgreSQL and Storage). Do not add SharePoint client code, authentication setup, or sync jobs to the portal in Phase 1.

When PR #153 removed ITAR controls on 2026-10-21, it kept SharePoint out of Phase 1.

## Consequences

- Both `AGENTS.md` and `README.md` record SharePoint integration as out of scope.
- External systems that need submission data can use the read-only v1 REST API (`docs/api.md`, added in PR #257 on 2026-12-07) rather than a SharePoint sync.
- Reintroducing SharePoint in a later phase will require a separate scope decision and a new ADR.
