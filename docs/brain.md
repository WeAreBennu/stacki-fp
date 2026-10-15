# Project brain

Token-efficient branch knowledge for agents, with an Obsidian mirror for humans.

## Layout

| Path | Role | Git |
| --- | --- | --- |
| `brain/PACK.md` | Always-warm agent pack (~3k tokens) | commit |
| `brain/Project.canvas` | JSON Canvas 1.0 1:1 graph mirror | commit |
| `brain/meetings/` | Human meeting notes / lessons | commit notes; sync never deletes |
| `brain/reference/` | Diagrams, imports, reference | commit; sync never deletes |
| `graphify-out/` | Machine graph (graphify) | gitignored |
| `.obsidian/` | Local Obsidian config | gitignored |

**Vault = repo root.** Open this folder in Obsidian and open
`brain/Project.canvas`. Managed nodes (tagged `_brain: managed`) are upserted
by sync; Human Notes / Meetings / Reference groups and any other non-managed
nodes are preserved.

**Do not index the brain into the graph.** `.graphifyignore` excludes `brain/`,
`*.canvas`, `graphify-out/`, `.obsidian/`, and `docs/brain.md`. Without that,
`brain/PACK.md` and graphify memory inflate the graph with meta-nodes that are
not product code. After changing `.graphifyignore`, run
`bash scripts/brain refresh` (uses a forced graph rebuild when needed).

Pack sources always fold `CONTEXT.md` (when present) and
`docs/agents/domain.md` so domain context stays warm.

## Agent commands

```bash
bash scripts/brain status
bash scripts/brain query "where is form draft save"
bash scripts/brain path A B
bash scripts/brain explain X
bash scripts/brain affected X
bash scripts/brain refresh          # graph -> PACK.md -> canvas-sync
bash scripts/brain record "q" "a" --outcome useful|dead_end
bash scripts/brain canvas-sync
```

Policy: query the brain first. On a miss, one targeted search, then
`brain record` + `brain refresh` on this branch. See AGENTS.md section 1.

## Regenerate

Requires graphify (`pip install graphifyy`). App tooling stays on **bun**;
graphify is a separate pip/uv CLI. Without graphify, `brain refresh` still
rewrites pack/canvas from whatever graph exists (or a human-groups bootstrap).

```bash
bash scripts/brain refresh
```

CI (`.github/workflows/brain.yml`) refreshes on `main` and uploads
size-guarded pack+canvas artifacts on PR pushes (never `graphify-out/`).
