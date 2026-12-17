# Architecture Decision Records

This directory records architectural and scope decisions for the QP Build Sheet Portal, including the context behind each choice and its consequences.

## Index

| Number | Title | Status | Date |
|---|---|---|---|
| 0001 | [Align the portal with the Phase II SOW](./0001-phase-ii-sow-alignment.md) | Accepted (D1 to D3 agreed; D4 and D5 recommendations) | 2026-11-12 |
| 0002 | [Keep ITAR-controlled data out of scope](./0002-itar-out-of-scope.md) | Accepted | 2026-10-21 |
| 0003 | [Host the portal on Cloudflare Workers with the Astro adapter](./0003-cloudflare-workers-hosting.md) | Accepted | 2026-11-18 |
| 0004 | [Generate PDFs with pdf-lib and bundled Fira TTF fonts](./0004-pdf-lib-bundled-fira-fonts.md) | Accepted | 2026-11-02 |
| 0005 | [Compose the build sheet from versioned modules with pinned revisions](./0005-versioned-build-sheet-modules.md) | Accepted | 2026-10-21 |
| 0006 | [Drop SharePoint integration from Phase 1](./0006-drop-sharepoint-from-phase-1.md) | Accepted | 2026-09-25 |

## Adding a new ADR

1. Pick the next zero-padded four-digit number and create `NNNN-short-title.md` in `docs/adr/`.
2. Start with `# NNNN. Short title` and metadata lines for `Status`, `Date`, and `Related` (linking the issue or PR).
3. Use one of these statuses: `Proposed`, `Accepted`, `Deprecated`, or `Superseded` (see [docs/agents/domain.md](../agents/domain.md)).
4. Include `## Context`, `## Decision`, and `## Consequences`. Keep each record short and factual; link to exact files, migrations, and PRs rather than copying code.
5. Add a row for the new ADR to the index table above.
6. Treat accepted ADRs as append-only. When a decision changes, write a new ADR that supersedes it and update the old ADR's status to point to the new one.
7. Follow the formatting rules in `AGENTS.md`: no emojis, no em-dashes, no double-hyphen substitutes, and no AI attribution.
