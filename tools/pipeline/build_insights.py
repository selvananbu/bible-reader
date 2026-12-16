#!/usr/bin/env python3
"""
Insights (Phase 2): the people and places in each verse, from STEPBible TIPNR
("Translators Individualised Proper Names with all References", CC BY 4.0, credit "STEP Bible").

Input : content/sources/original/TIPNR.txt (downloaded by fetch_stepbible.sh at a pinned commit)
Output: content/dist/insights/entities.json  list of entities (index = id used below):
          {"k": "person"|"place"|"group", "n": name, "d": label, "b": brief, "s": short description,
           "fam": {"father": [i], "mother": [i], "siblings": [i], "spouses": [i], "children": [i]},
           "tribe": str, "geo": [lat, lon], "area": str, "first": verse key, "count": verses}
        content/dist/insights/<osis>.json  {"<verse key>": [entity index, ...]} per book
        content/dist/insights/meta.json

Changes we make (recorded here, as the licence asks): format only; we keep the English name, label, brief
and short descriptions, family links, tribe, area and coordinates; HTML is removed; per-verse occurrence
letters (Gen.22.1a/b) are merged; Psalm titles (verse 0) are joined to verse 1. STEPBible notes that its
brief/short descriptions were written with AI (Claude 3) and checked by its team; the app says so.
"""
from __future__ import annotations

import json
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "content/sources/original/TIPNR.txt"
OUT = ROOT / "content/dist/insights"
BOOKS = json.loads((ROOT / "packages/core/src/books.json").read_text(encoding="utf-8"))
VERSES = {b["no"]: b["verses"] for b in BOOKS}
STEP_CODES = (
    "Gen Exo Lev Num Deu Jos Jdg Rut 1Sa 2Sa 1Ki 2Ki 1Ch 2Ch Ezr Neh Est Job Psa Pro Ecc Sng Isa Jer Lam "
    "Ezk Dan Hos Jol Amo Oba Jon Mic Nam Hab Zep Hag Zec Mal Mat Mrk Luk Jhn Act Rom 1Co 2Co Gal Eph Php "
    "Col 1Th 2Th 1Ti 2Ti Tit Phm Heb Jas 1Pe 2Pe 1Jn 2Jn 3Jn Jud Rev"
).split()
CODE_NO = {c: i + 1 for i, c in enumerate(STEP_CODES)}
KIND = {"PERSON": "person", "PLACE": "place", "OTHER": "group", "PLACE+PERSON": "place"}
REF = re.compile(r"^([1-3]?[A-Z][a-z]{1,2})\.(\d+)\.(\d+)[a-z]?$")
ATTRIBUTION = "People and places: STEP Bible (www.STEPBible.org), CC BY 4.0. Descriptions written with AI and checked by STEPBible."


def vkey(ref: str) -> int | None:
    m = REF.match(ref.strip())
    if not m or m.group(1) not in CODE_NO:
        return None
    b, c, v = CODE_NO[m.group(1)], int(m.group(2)), int(m.group(3)) or 1
    vs = VERSES[b]
    if not (1 <= c <= len(vs) and 1 <= v <= vs[c - 1]):
        return None
    return b * 1_000_000 + c * 1_000 + v


def display_name(raw: str) -> str:
    """TIPNR ids use underscores and numbers: 'Moriah_Mount' -> 'Mount Moriah', 'daughter1_of_Lot' -> 'daughter of Lot'."""
    n = re.sub(r"(?<=[a-z])\d+(?=_|$)", "", raw)
    m = re.fullmatch(r"(.+)_(Mount|River|Sea|Valley|Brook|Wilderness|Desert|Gate|Pool|Spring|Well|Plain)", n)
    if m:
        n = f"{m.group(2)} {m.group(1)}"
    n = n.replace("_", " ")
    return n[0].upper() + n[1:]


def tidy_label(name: str, label: str) -> tuple[str, str]:
    """Place labels look like 'Siloam= in Jerusalem (Jerusalem@Gen.14.18-Rev=H3389)'. Use the English name before '='
    (the Pool of Siloam is filed under its Hebrew form 'Shelah') and drop the raw cross-reference ids."""
    label = re.sub(r"\s*\([^()]*@[^()]*\)", "", label).strip()
    m = re.match(r"^\s*([^=()]+?)\s*=\s*(.*)$", label)
    if m:
        alt, label = m.group(1).strip(), m.group(2).strip()
        core = lambda x: set(x.lower().split()) - {"of", "the"}  # noqa: E731
        if core(alt) and core(alt) == core(name):
            name = alt
        elif alt.lower() != name.lower():
            name = f"{alt} ({name})"
    words, lab = set(name.lower().split()), label.lower().split()
    if lab and words <= set(lab) and len(lab) <= len(words) + 2:
        name, label = label, ""  # 'Valley Achor' + 'Valley of Achor' -> 'Valley of Achor'
    return name, label


def clean(s: str) -> str:
    s = re.sub(r"<[^>]+>", "", s or "")
    return unicodedata.normalize("NFC", re.sub(r"\s+", " ", s)).strip()


def ids_in(field: str) -> list[str]:
    """'Nahor@Gen.11.26-, Haran@Gen.11.26-' -> ['Nahor@Gen.11.26-', 'Haran@Gen.11.26-']"""
    return [x.strip() for x in re.split(r"[,;]", field or "") if "@" in x]


def main() -> int:
    if not SRC.exists():
        print("missing TIPNR.txt: run tools/pipeline/fetch_stepbible.sh first", file=sys.stderr)
        return 1
    records: list[dict] = []
    section = None
    cur: dict | None = None
    for raw in SRC.open(encoding="utf-8"):
        line = raw.rstrip("\n")
        if line.startswith("$=========="):
            section = line.strip("$= \t").split("\t")[0].replace("(s)", "").strip()
            cur = None
            continue
        if section not in KIND:
            continue
        cols = line.split("\t")
        head = cols[0]
        if head and not head.startswith(("–", "@", "‖", "*", "#", " ")) and "@" in head and "=" in head:
            cur = {"id": head.split("=")[0].strip(), "section": section, "cols": cols, "refs": set(), "brief": "", "short": ""}
            records.append(cur)
            continue
        if cur is None:
            continue
        if head.startswith("–") and "Total" not in head:
            # the reference list is the first column after the names that looks like "Gen.35.19; Gen.48.7"
            ref_col = next((x for x in cols[3:] if re.match(r"^\s*[1-3]?[A-Z][a-z]{1,2}\.\d+\.\d+", x)), "")
            for r in re.split(r"[;,]", ref_col):
                k = vkey(r)
                if k:
                    cur["refs"].add(k)
                elif r.strip():
                    cur.setdefault("bad", 0)
                    cur["bad"] = cur.get("bad", 0) + 1
        elif line.startswith("@Brief="):
            cur["brief"] = clean(line.split("=", 1)[1])
        elif line.startswith("@Short="):
            cur["short"] = clean(line.split("=", 1)[1].split("& @Article")[0])

    index = {r["id"]: i for i, r in enumerate(records)}
    resolve = lambda field: [index[x] for x in ids_in(field) if x in index]  # noqa: E731

    entities = []
    by_book: dict[int, dict[int, list[int]]] = defaultdict(lambda: defaultdict(list))
    unplaced = 0
    for i, r in enumerate(records):
        c = r["cols"] + [""] * 10
        kind = KIND[r["section"]]
        name, label = tidy_label(display_name(r["id"].split("@")[0].split("|")[-1]), clean(c[1]))
        e: dict = {"k": kind, "n": name, "d": label, "b": r["brief"], "s": r["short"]}
        if kind == "person":
            parents = (c[2] or "").split("+")
            fam = {"father": resolve(parents[0]), "mother": resolve(parents[1] if len(parents) > 1 else ""),
                   "siblings": resolve(c[3]), "spouses": resolve(c[4]), "children": resolve(c[5])}
            fam = {k: v for k, v in fam.items() if v}
            if fam:
                e["fam"] = fam
            if c[6].strip():
                e["tribe"] = clean(c[6])
        else:
            m = re.search(r"@(-?\d+\.\d+),(-?\d+\.\d+)", c[4])
            if m:
                e["geo"] = [round(float(m.group(1)), 5), round(float(m.group(2)), 5)]
            if c[6].strip():
                e["area"] = clean(c[6])
            if kind == "place" and e["d"] and "_" in e["d"]:
                e["d"] = ""  # OpenBible identifier, not a label
        refs = sorted(r["refs"])
        unplaced += r.get("bad", 0)
        if refs:
            e["first"] = refs[0]
            e["count"] = len(refs)
        entities.append(e)
        for k in refs:
            by_book[k // 1_000_000][k].append(i)

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "entities.json").write_text(json.dumps(entities, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    verses = 0
    for b in BOOKS:
        data = {str(k): v for k, v in sorted(by_book.get(b["no"], {}).items())}
        verses += len(data)
        (OUT / f"{b['osis'].lower()}.json").write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
    counts = {k: sum(1 for e in entities if e["k"] == k) for k in ("person", "place", "group")}
    links = sum(len(v) for book in by_book.values() for v in book.values())
    meta = {"attribution": ATTRIBUTION, "licence": "CC BY 4.0", "source": "STEPBible-Data TIPNR",
            "sourceCommit": (ROOT / "content/sources/original/COMMIT").read_text().strip(),
            "entities": counts, "versesWithEntities": verses, "verseLinks": links, "unplacedRefs": unplaced,
            "withGeo": sum(1 for e in entities if "geo" in e)}
    (OUT / "meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    size = sum(p.stat().st_size for p in OUT.glob("*.json"))
    print(f"insights: {counts} ; {links:,} verse links in {verses:,} verses ; {meta['withGeo']} places with coordinates ; "
          f"{unplaced} refs not placed ; {size / 1e6:.1f} MB")
    return 1 if unplaced > links * 0.01 else 0


if __name__ == "__main__":
    sys.exit(main())
