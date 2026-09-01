# Domain Documentation

This is a **single-context** repo. All domain knowledge lives at the repo root.

## Layout

- `CONTEXT.md` - Main domain context document
  - Business domain concepts
  - System architecture overview
  - Key terminology and ubiquitous language
  - Integration points and external dependencies

- `docs/adr/` - Architecture Decision Records
  - One file per decision: `NNN-title.md`
  - Follow the ADR template format
  - Immutable once accepted (new ADRs supersede old ones)

## Consumer rules

When you need domain context:

1. **Always read `CONTEXT.md` first** - it's the entry point
2. **Read relevant ADRs** when making architectural decisions
3. **Update `CONTEXT.md`** when domain understanding changes
4. **Create new ADRs** for significant architectural decisions

## Maintenance

- Keep `CONTEXT.md` current as the system evolves
- ADRs are append-only - don't edit accepted ADRs
- Use ADR status: Proposed, Accepted, Deprecated, Superseded
- Link related ADRs when one supersedes another
