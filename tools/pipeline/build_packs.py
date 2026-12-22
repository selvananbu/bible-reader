#!/usr/bin/env python3
"""
Content pipeline: source texts -> aligned version packs.

For every enabled version in content/versions.json it:
  1. reads the source (CSV or USFM),
  2. maps every verse to the shared verse key (BBCCCVVV, KJV versification),
  3. checks alignment against packages/core/src/books.json,
  4. writes   content/dist/packs/<id>.sqlite  (verses + FTS5 search, for the app's SQLite store)
              content/dist/packs/<id>.json    (compact [book][chapter][verse] for the spike reader)
              content/dist/manifest.json      (catalogue with licence and attribution)
  5. exits non-zero if any pack fails alignment, so CI blocks a bad release.

Run from the repo root:  python3 tools/pipeline/build_packs.py
"""
from __future__ import annotations

import csv
import datetime as dt
import json
import re
import sqlite3
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BOOKS = json.loads((ROOT / "packages/core/src/books.json").read_text(encoding="utf-8"))
OUT = ROOT / "content/dist"
PACKS = OUT / "packs"

# CSV book labels (scrollmapper style) differ from ours; map by canonical order.
CSV_BOOK_ORDER: dict[str, int] = {}
OSIS_TO_NO = {b["osis"].upper(): b["no"] for b in BOOKS}
# Paratext/USFM book codes for the 66 books, canonical order
USFM_CODES = (
    "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM "
    "EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP "
    "COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV"
).split()
USFM_TO_NO = {code: i + 1 for i, code in enumerate(USFM_CODES)}


def key(book: int, chapter: int, verse: int) -> int:
    return book * 1_000_000 + chapter * 1_000 + verse


def clean(text: str) -> str:
    return unicodedata.normalize("NFC", re.sub(r"\s+", " ", text)).strip()


def read_csv(path: Path) -> dict[int, str]:
    verses: dict[int, str] = {}
    order: list[str] = []
    with path.open(encoding="utf-8") as f:
        for row in csv.DictReader(f):
            label = row["Book"]
            if label not in order:
                order.append(label)
            book = order.index(label) + 1
            verses[key(book, int(row["Chapter"]), int(row["Verse"]))] = clean(row["Text"])
    if len(order) != 66:
        raise SystemExit(f"{path.name}: expected 66 books, found {len(order)}")
    return verses


# Marks a verse whose text is printed with the verse before it (shown as a small arrow in the apps).
JOINED = "\u2191"


def read_usfm(folder: Path) -> dict[int, str]:
    """Minimal USFM reader: \\id, \\c, \\v; strips footnotes, cross-refs and character markers."""
    verses: dict[int, str] = {}
    files = sorted(folder.glob("*.usfm")) + sorted(folder.glob("*.SFM"))
    if not files:
        raise SystemExit(f"no USFM files in {folder}")
    for file in files:
        raw = file.read_text(encoding="utf-8-sig")
        raw = re.sub(r"\\(f|x|fe)\s.*?\\\1\*", "", raw, flags=re.S)  # notes
        m = re.search(r"\\id\s+(\w{3})", raw)
        if not m or m.group(1).upper() not in USFM_TO_NO:
            continue  # skip front matter, deuterocanon, glossary
        book = USFM_TO_NO[m.group(1).upper()]
        chapter = 0
        cur: int | None = None
        for line in raw.splitlines():
            if cm := re.match(r"\\c\s+(\d+)", line):
                chapter, cur = int(cm.group(1)), None
                continue
            for part in re.split(r"(?=\\v\s+\d+)", line):
                if vm := re.match(r"\\v\s+(\d+)(?:-(\d+))?\s*(.*)", part):
                    cur = key(book, chapter, int(vm.group(1)))
                    verses[cur] = vm.group(3)
                    # Joined verses ("\v 1-2"): the text sits at the first; the rest are marked as joined.
                    for n in range(int(vm.group(1)) + 1, int(vm.group(2) or 0) + 1):
                        verses[key(book, chapter, n)] = JOINED
                elif cur and not re.match(r"\\(s\d?|ms|mr|r|d|h|toc\d|mt\d?|id|ide)\b", part.strip()):
                    verses[cur] += " " + part
    return {k: v if v == JOINED else clean(re.sub(r"\\\+?\w+\*?", " ", v)) for k, v in verses.items()}


def align(verses: dict[int, str]) -> tuple[list[list[list[str]]], dict]:
    """Place verses on the canonical grid. Extra verses fail; missing verses are reported.
    A verse past the end of a KJV chapter (modern Bibles split 3 John 1:14 into 14 and 15) joins the
    chapter's last KJV verse, which holds the same words in the KJV."""
    expected = {key(b["no"], ci + 1, v) for b in BOOKS for ci, n in enumerate(b["verses"]) for v in range(1, n + 1)}
    verses = dict(verses)
    for k in sorted(set(verses) - expected):
        b, c, v = k // 1_000_000, k // 1000 % 1000, k % 1000
        counts = BOOKS[b - 1]["verses"] if 1 <= b <= len(BOOKS) else []
        if 1 <= c <= len(counts) and v > counts[c - 1]:
            last = key(b, c, counts[c - 1])
            extra_text = verses.pop(k)
            if extra_text and extra_text != JOINED:
                verses[last] = f"{verses.get(last, '')} {extra_text}".strip()
    extra = sorted(set(verses) - expected)
    missing = sorted(expected - {k for k, t in verses.items() if t})
    grid = [[[verses.get(key(b["no"], ci + 1, v), "") for v in range(1, n + 1)] for ci, n in enumerate(b["verses"])] for b in BOOKS]
    return grid, {"extra": extra, "missing": missing}


def write_sqlite(path: Path, info: dict, grid: list) -> None:
    path.unlink(missing_ok=True)
    db = sqlite3.connect(path)
    db.executescript(
        """
        PRAGMA page_size = 4096;
        CREATE TABLE version (id TEXT PRIMARY KEY, abbrev TEXT, name TEXT, lang TEXT, licence TEXT, attribution TEXT, pack_version TEXT);
        CREATE TABLE books (book_no INTEGER PRIMARY KEY, osis TEXT, name TEXT, chapters INTEGER);
        CREATE TABLE verses (vkey INTEGER PRIMARY KEY, text TEXT NOT NULL) WITHOUT ROWID;
        CREATE VIRTUAL TABLE verses_fts USING fts5(text, content='', tokenize="unicode61 remove_diacritics 0");
        """
    )
    db.execute("INSERT INTO version VALUES (?,?,?,?,?,?,?)",
               (info["id"], info["abbrev"], info["name"], info["lang"], info["licence"], info["attribution"], info["packVersion"]))
    db.executemany("INSERT INTO books VALUES (?,?,?,?)",
                   [(b["no"], b["osis"], b["name"][info["lang"]], len(b["verses"])) for b in BOOKS])
    rows = [(key(bi + 1, ci + 1, vi + 1), t) for bi, ch in enumerate(grid) for ci, vs in enumerate(ch) for vi, t in enumerate(vs) if t]
    db.executemany("INSERT INTO verses VALUES (?,?)", rows)
    db.executemany("INSERT INTO verses_fts(rowid, text) VALUES (?,?)", rows)
    db.execute("INSERT INTO verses_fts(verses_fts) VALUES ('optimize')")
    db.commit()
    db.execute("VACUUM")
    db.close()


def main() -> int:
    versions = json.loads((ROOT / "content/versions.json").read_text(encoding="utf-8"))
    PACKS.mkdir(parents=True, exist_ok=True)
    pack_version = dt.date.today().strftime("%Y.%m.%d")
    manifest = {"generatedAt": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"), "versions": []}
    failed = False

    for v in versions:
        if not v.get("enabled"):
            print(f"- {v['id']}: skipped (not enabled: {v['licence']})")
            manifest.setdefault("upcoming", []).append({k: v[k] for k in ("id", "abbrev", "name", "lang")})
            continue
        src = ROOT / v["source"]["path"]
        if not src.exists() or (src.is_dir() and not any(src.glob("*.[uU][sS][fF][mM]")) and not any(src.glob("*.SFM"))):
            # Licensed and ready, but the source files haven't been added yet: list it as coming soon.
            print(f"- {v['id']}: skipped (source not added yet: {v['source']['path']})")
            manifest.setdefault("upcoming", []).append({k: v[k] for k in ("id", "abbrev", "name", "lang")})
            continue
        verses = read_csv(src) if v["source"]["format"] == "csv" else read_usfm(src)
        grid, report = align(verses)
        info = {k: v[k] for k in ("id", "abbrev", "name", "lang", "licence", "attribution")} | {"packVersion": pack_version}
        if v.get("shareCredit"):
            info["shareCredit"] = v["shareCredit"]  # short credit line for shared verses
        if v.get("short"):
            info["short"] = v["short"]  # label for the header chip when abbrev is long

        status = "OK"
        if report["extra"]:
            status, failed = f"FAIL: {len(report['extra'])} verses outside KJV versification (add a TVTMS mapping)", True
        elif report["missing"]:
            status = f"OK with {len(report['missing'])} verses absent in this version"
        print(f"- {v['id']}: {len(verses):,} verses -> {status}")
        (OUT / f"alignment-{v['id']}.json").write_text(json.dumps(report), encoding="utf-8")
        if report["extra"]:
            continue

        json_path, db_path = PACKS / f"{v['id']}.json", PACKS / f"{v['id']}.sqlite"
        json_path.write_text(json.dumps(grid, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        write_sqlite(db_path, info, grid)
        info |= {"verseCount": len(verses) - len(report["missing"]),
                 "bytes": {"json": json_path.stat().st_size, "sqlite": db_path.stat().st_size}}
        manifest["versions"].append(info)

    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"manifest: {len(manifest['versions'])} versions -> {OUT / 'manifest.json'}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
