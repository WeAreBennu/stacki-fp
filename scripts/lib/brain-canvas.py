#!/usr/bin/env python3
"""Sync graphify-out/graph.json into brain/Project.canvas (JSON Canvas 1.0)."""
from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

_LIB = Path(__file__).resolve().parent
if str(_LIB) not in sys.path:
    sys.path.insert(0, str(_LIB))

from brain_canvas_build import MANAGED, build_managed, human_groups  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
GRAPH = ROOT / "graphify-out" / "graph.json"
CANVAS = ROOT / "brain" / "Project.canvas"


def load_canvas() -> dict[str, Any]:
    if not CANVAS.is_file():
        return {"nodes": [], "edges": []}
    data = json.loads(CANVAS.read_text(encoding="utf-8"))
    data.setdefault("nodes", [])
    data.setdefault("edges", [])
    return data


def validate(canvas: dict[str, Any]) -> list[str]:
    errs: list[str] = []
    ids = [n["id"] for n in canvas["nodes"]] + [e["id"] for e in canvas["edges"]]
    if len(ids) != len(set(ids)):
        errs.append("duplicate ids")
    node_ids = {n["id"] for n in canvas["nodes"]}
    for e in canvas["edges"]:
        if e.get("fromNode") not in node_ids or e.get("toNode") not in node_ids:
            errs.append(f"dangling edge {e.get('id')}")
    for n in canvas["nodes"]:
        t = n.get("type")
        if t not in ("text", "file", "link", "group"):
            errs.append(f"bad type {t}")
        if t == "file" and "file" not in n:
            errs.append("file node missing file")
        if t == "text" and "text" not in n:
            errs.append("text node missing text")
        for req in ("id", "type", "x", "y", "width", "height"):
            if req not in n:
                errs.append(f"node missing {req}")
        if len(str(n.get("id", ""))) != 16:
            errs.append(f"id not 16-char: {n.get('id')}")
    return errs


def merge(existing: dict[str, Any], m_nodes: list[dict], m_edges: list[dict]) -> dict:
    human_nodes = [n for n in existing["nodes"] if n.get("_brain") != MANAGED]
    human_edges = [e for e in existing["edges"] if e.get("_brain") != MANAGED]
    have = {n["id"] for n in human_nodes}
    for g in human_groups():
        if g["id"] not in have:
            human_nodes.append(g)
    old_pos = {
        n["id"]: (n["x"], n["y"], n.get("width"), n.get("height"))
        for n in existing["nodes"]
        if n.get("_brain") == MANAGED
    }
    for n in m_nodes:
        if n["id"] in old_pos:
            x, y, w, h = old_pos[n["id"]]
            n["x"], n["y"] = x, y
            if w:
                n["width"] = w
            if h:
                n["height"] = h
    return {"nodes": human_nodes + m_nodes, "edges": human_edges + m_edges}


def main() -> int:
    CANVAS.parent.mkdir(parents=True, exist_ok=True)
    existing = load_canvas()
    if not GRAPH.is_file():
        canvas = merge(existing, [], [])
        print("brain-canvas: bootstrap (no graph.json)", file=sys.stderr)
    else:
        graph = json.loads(GRAPH.read_text(encoding="utf-8"))
        m_nodes, m_edges = build_managed(graph)
        canvas = merge(existing, m_nodes, m_edges)
        print(
            f"brain-canvas: {len(m_nodes)} managed nodes, {len(m_edges)} edges",
            file=sys.stderr,
        )
    errs = validate(canvas)
    if errs:
        print("brain-canvas: validate failed:", "; ".join(errs), file=sys.stderr)
        return 1
    CANVAS.write_text(json.dumps(canvas, indent=2) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
