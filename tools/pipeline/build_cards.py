#!/usr/bin/env python3
"""Build 'Did you know?' cards (content/insights/cards.json, hand-written) into content/dist/insights/cards.json.

Output: {"cards": [card...], "index": {"<verse key>": [card index...]}}. Each reference range is expanded to every verse
in it (KJV versification). Fails loudly on a bad reference, a missing source or an unknown status, so mistakes never ship.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "content/insights/cards.json"
OUT = ROOT / "content/dist/insights/cards.json"
BOOKS = json.loads((ROOT / "packages/core/src/books.json").read_text())
CATEGORIES = {"archaeology", "customs", "geography", "history", "language"}

ALIAS = {}
for b in BOOKS:
    for a in [b["osis"], b["name"]["en"], *b["aliases"]]:
        ALIAS[re.sub(r"\s+", "", a.lower())] = b


def parse(ref: str) -> list[int]:
    m = re.fullmatch(r"\s*(.+?)\s+(\d+):(\d+)(?:-(\d+))?\s*", ref)
    if not m:
        raise ValueError(f"bad reference {ref!r}")
    book = ALIAS.get(re.sub(r"\s+", "", m.group(1).lower()))
    if not book:
        raise ValueError(f"unknown book in {ref!r}")
    ch, v1 = int(m.group(2)), int(m.group(3))
    v2 = int(m.group(4) or v1)
    if not (1 <= ch <= len(book["verses"])) or not (1 <= v1 <= v2 <= book["verses"][ch - 1]):
        raise ValueError(f"verse out of range in {ref!r}")
    return [book["no"] * 1_000_000 + ch * 1000 + v for v in range(v1, v2 + 1)]


def main() -> None:
    data = json.loads(SRC.read_text())
    cards, index, seen = [], {}, set()
    for c in data["cards"]:
        cid = c["id"]
        problems = []
        if cid in seen:
            problems.append("duplicate id")
        seen.add(cid)
        if c.get("category") not in CATEGORIES:
            problems.append(f"category must be one of {sorted(CATEGORIES)}")
        if c.get("status") not in {"draft", "reviewed"}:
            problems.append("status must be draft or reviewed")
        if not c.get("sources") or not all(s.get("url", "").startswith("https://") for s in c["sources"]):
            problems.append("needs at least one https source")
        if not c.get("title") or not c.get("body"):
            problems.append("needs a title and body")
        keys = []
        for r in c.get("refs") or []:
            try:
                keys += parse(r)
            except ValueError as e:
                problems.append(str(e))
        if not keys:
            problems.append("needs at least one reference")
        if problems:
            sys.exit(f"card {cid}: " + "; ".join(problems))
        i = len(cards)
        cards.append({k: c[k] for k in ("id", "category", "title", "body", "refs", "sources", "status", "reviewedBy", "ta") if k in c})
        for k in keys:
            index.setdefault(str(k), []).append(i)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"cards": cards, "index": index}, ensure_ascii=False, separators=(",", ":")))
    drafts = sum(c["status"] == "draft" for c in cards)
    print(f"cards: {len(cards)} ({drafts} drafts awaiting review) on {len(index)} verses")


main()
