#!/usr/bin/env bash
# Keep graphify-out/ current for this checkout (main repo or a git worktree).
#
# Used by: the Claude Code SessionStart hook (.claude/settings.json),
# scripts/brain refresh, and subagents before they start a task. Safe to
# run any time; never fails the caller.
#
#   bash scripts/graph-refresh.sh          # refresh, print a one-line status
#   bash scripts/graph-refresh.sh --quiet  # same, no output (hooks)
#   bash scripts/graph-refresh.sh --force  # full rebuild (after .graphifyignore)
#
# Order of operations:
#   1. graphify missing          -> skip (exit 0)
#   2. no graph in this checkout -> seed it from the main worktree's graph, so
#                                   subagent worktrees start with the doc and
#                                   code knowledge already extracted
#   3. still no graph            -> build a code-only graph (AST, no LLM)
#   4. graph exists              -> `graphify update .` (re-extract changed
#                                   code, no LLM). Uses --force when asked or
#                                   when .graphifyignore is newer than the graph.
set -u
QUIET=0
FORCE=0
for arg in "$@"; do
  case "$arg" in
    --quiet) QUIET=1 ;;
    --force) FORCE=1 ;;
  esac
done
say() { [ "$QUIET" -eq 1 ] || echo "graph-refresh: $*"; }

command -v graphify >/dev/null 2>&1 || { say "graphify not installed, skipping"; exit 0; }

root="$(git rev-parse --show-toplevel 2>/dev/null)" || { say "not a git checkout, skipping"; exit 0; }
cd "$root" || exit 0

if [ ! -f graphify-out/graph.json ]; then
  main="$(git worktree list --porcelain 2>/dev/null | awk 'NR==1 {sub(/^worktree /, ""); print}')"
  if [ -n "$main" ] && [ "$main" != "$root" ] && [ -f "$main/graphify-out/graph.json" ]; then
    mkdir -p graphify-out
    cp -R "$main/graphify-out/." graphify-out/ 2>/dev/null && say "seeded graph from $main"
  fi
fi

if [ ! -f graphify-out/graph.json ]; then
  if graphify extract . --code-only >/dev/null 2>&1; then
    say "built code-only graph (run /graphify . for docs)"
  else
    say "no graph yet and code-only build failed (no code files?)"
  fi
  exit 0
fi

# Rebuild when ignore rules changed so excluded brain/graphify paths are evicted.
if [ "$FORCE" -eq 0 ] && [ -f .graphifyignore ] && [ .graphifyignore -nt graphify-out/graph.json ]; then
  FORCE=1
  say ".graphifyignore newer than graph; forcing rebuild"
fi

if [ "$FORCE" -eq 1 ]; then
  # Drop query-memory corpus so prior brain/self-index lessons cannot reappear.
  rm -rf graphify-out/memory
  if graphify update . --force >/dev/null 2>&1; then
    say "graph force-updated"
  else
    say "graph force-update failed; run 'graphify update . --force' to see why"
  fi
elif graphify update . >/dev/null 2>&1; then
  say "graph updated"
else
  say "graph update failed; run 'graphify update .' to see why"
fi
exit 0
