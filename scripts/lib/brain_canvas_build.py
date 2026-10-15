"""Build managed JSON Canvas nodes/edges from a graphify graph dict."""
from __future__ import annotations

import hashlib
from collections import defaultdict
from typing import Any

MANAGED = "managed"
# Paths that must never appear as canvas file nodes (brain must not mirror itself).
SKIP_PREFIXES = ("brain/", "graphify-out/", ".obsidian/")
SKIP_SUFFIXES = (".canvas",)
SKIP_FILES = frozenset({"docs/brain.md"})


def skip_source(src: str) -> bool:
    """True when source_file is brain/graphify/Obsidian meta (not product)."""
    if not src:
        return False
    if src in SKIP_FILES:
        return True
    if any(src.startswith(p) for p in SKIP_PREFIXES):
        return True
    if any(src.endswith(s) for s in SKIP_SUFFIXES):
        return True
    return False


def gid(key: str) -> str:
    return hashlib.sha256(f"graph:{key}".encode()).hexdigest()[:16]


def hid(key: str) -> str:
    return hashlib.sha256(f"human:{key}".encode()).hexdigest()[:16]


def human_groups() -> list[dict[str, Any]]:
    specs = [
        ("Human Notes", 0, -400, 480, 200),
        ("Meetings", 520, -400, 480, 200),
        ("Reference", 1040, -400, 480, 200),
    ]
    return [
        {
            "id": hid(label),
            "type": "group",
            "x": x,
            "y": y,
            "width": w,
            "height": h,
            "label": label,
            "color": "5",
        }
        for label, x, y, w, h in specs
    ]


def build_managed(graph: dict[str, Any]) -> tuple[list[dict], list[dict]]:
    nodes = graph.get("nodes") or []
    links = graph.get("links") or graph.get("edges") or []
    by_comm: dict[int, list[dict]] = defaultdict(list)
    for n in nodes:
        by_comm[int(n.get("community", 0))].append(n)

    managed_nodes: list[dict] = []
    id_map: dict[str, str] = {}
    col = 0
    row = 0
    for cid, members in sorted(by_comm.items()):
        gx = (col % 4) * 700
        gy = 200 + (row // 4) * 900
        if col % 4 == 3:
            row += 4
        col += 1
        name = members[0].get("community_name") or f"Community {cid}"
        managed_nodes.append(
            {
                "id": gid(f"community:{cid}"),
                "type": "group",
                "x": gx,
                "y": gy,
                "width": 640,
                "height": 720,
                "label": name,
                "color": "4",
                "_brain": MANAGED,
            }
        )
        for i, n in enumerate(members[:40]):
            src = n.get("source_file") or ""
            if skip_source(src):
                continue
            nid = gid(n["id"])
            id_map[n["id"]] = nid
            sx = gx + 40 + (i % 3) * 190
            sy = gy + 60 + (i // 3) * 110
            if src and not src.startswith(("http://", "https://")):
                managed_nodes.append(
                    {
                        "id": nid,
                        "type": "file",
                        "file": src,
                        "x": sx,
                        "y": sy,
                        "width": 170,
                        "height": 90,
                        "_brain": MANAGED,
                    }
                )
            else:
                label = n.get("label") or n["id"]
                managed_nodes.append(
                    {
                        "id": nid,
                        "type": "text",
                        "text": f"**{label}**\n`{n['id']}`",
                        "x": sx,
                        "y": sy,
                        "width": 170,
                        "height": 90,
                        "_brain": MANAGED,
                    }
                )

    managed_edges: list[dict] = []
    for e in links:
        s, t = e.get("source"), e.get("target")
        if s not in id_map or t not in id_map:
            continue
        rel = e.get("relation") or e.get("context") or "relates"
        managed_edges.append(
            {
                "id": gid(f"edge:{s}:{t}:{rel}"),
                "fromNode": id_map[s],
                "toNode": id_map[t],
                "label": str(rel),
                "toEnd": "arrow",
                "_brain": MANAGED,
            }
        )
    return managed_nodes, managed_edges
