@AGENTS.md

## Claude Code specifics

- Rules live in `AGENTS.md` (imported above). Do not duplicate them here.
- Prefer `bash scripts/brain *` for orientation (AGENTS.md section 1).
- Package manager is **bun** / `bunx` - never introduce npm lockfiles for app
  tooling. Graphify stays a pip/uv CLI (`pip install graphifyy`).
- SessionStart runs `bash scripts/brain session-start` (refresh + pack inject).
  PreCompact re-injects `brain/PACK.md`.
- Use the `tdd` skill for behavior changes. Domain entry points:
  `CONTEXT.md` (when present) and `docs/agents/domain.md`.
