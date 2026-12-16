#!/usr/bin/env python3
"""
Cross-references: OpenBible.info (CC BY) -> per-book JSON keyed by verse.

Input : content/sources/xrefs/openbible-cross-references.txt
        tab-separated "From Verse  To Verse  Votes", OSIS refs, e.g.
        Gen.1.1  Prov.8.22-Prov.8.30  59
Output: content/dist/xrefs/<osis>.json (web, loaded per book) and content/dist/xrefs-all.json (mobile bundle)
         {"<from vkey>": [toStart, toEnd, votes, toStart, toEnd, votes, ...]}
        Flattened triples, highest votes first; toEnd is 0 for a single verse.
        Links with zero or negative votes are dropped; at most MAX_PER_VERSE per verse.
        content/dist/xrefs/meta.json  counts and attribution.

Run from the repo root: python3 tools/pipeline/build_xrefs.py
"""
from __future__ import annotations

import json
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "content/sources/xrefs/openbible-cross-references.txt"
OUT = ROOT / "content/dist/xrefs"
MAX_PER_VERSE = 30
BOOKS = json.loads((ROOT / "packages/core/src/books.json").read_text(encoding="utf-8"))
BOOK_NO = {b["osis"]: b["no"] for b in BOOKS}
VERSES = {b["no"]: b["verses"] for b in BOOKS}
ATTRIBUTION = "Cross-references from OpenBible.info, licensed CC BY (https://www.openbible.info/labs/cross-references/)"


def vkey(ref: str) -> int:
    book, chapter, verse = ref.split(".")
    b, c, v = BOOK_NO[book], int(chapter), int(verse)
    if not (1 <= c <= len(VERSES[b]) and 1 <= v <= VERSES[b][c - 1]):
        raise ValueError(f"outside KJV versification: {ref}")
    return b * 1_000_000 + c * 1_000 + v


def main() -> int:
    by_book: dict[int, dict[int, list[tuple[int, int, int]]]] = defaultdict(lambda: defaultdict(list))
    kept = dropped = bad = 0
    with SRC.open(encoding="utf-8") as f:
        next(f)  # header
        for line in f:
            frm, to, votes = line.rstrip("\n").split("\t")
            v = int(votes)
            if v <= 0:
                dropped += 1
                continue
            try:
                start, _, end = to.partition("-")
                a, s = vkey(frm), vkey(start)
                e = vkey(end) if end else 0
            except (KeyError, ValueError):
                bad += 1
                continue
            if e == s:
                e = 0
            by_book[a // 1_000_000][a].append((s, e, v))
            kept += 1

    OUT.mkdir(parents=True, exist_ok=True)
    verses_with_refs = 0
    combined: dict[str, list[int]] = {}
    for b in BOOKS:
        verses = by_book.get(b["no"], {})
        data: dict[str, list[int]] = {}
        for k in sorted(verses):
            # highest votes first; ties in canonical order
            refs = sorted(verses[k], key=lambda r: (-r[2], r[0]))[:MAX_PER_VERSE]
            data[str(k)] = [n for r in refs for n in r]
        verses_with_refs += len(data)
        combined.update(data)
        (OUT / f"{b['osis'].lower()}.json").write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")

    # One file for the mobile bundle
    (OUT.parent / "xrefs-all.json").write_text(json.dumps(combined, separators=(",", ":")), encoding="utf-8")

    meta = {"source": "OpenBible.info", "licence": "CC BY", "attribution": ATTRIBUTION,
            "links": kept, "droppedNonPositiveVotes": dropped, "unmappable": bad,
            "versesWithRefs": verses_with_refs, "maxPerVerse": MAX_PER_VERSE}
    (OUT / "meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    size = sum(p.stat().st_size for p in OUT.glob("*.json"))
    print(f"xrefs: {kept:,} links kept, {dropped:,} dropped (votes <= 0), {bad} unmappable; "
          f"{verses_with_refs:,} verses; {size / 1e6:.1f} MB in {OUT}")
    return 1 if bad > kept * 0.001 else 0  # fail CI if more than 0.1% can't be placed


if __name__ == "__main__":
    sys.exit(main())
