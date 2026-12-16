#!/usr/bin/env python3
"""
Original-language text, word by word (Phase 2), from STEPBible-Data (CC BY 4.0, credit "STEP Bible").

Input  (fetched by tools/pipeline/fetch_stepbible.sh into content/sources/original/):
  TAHOT-*.txt  Hebrew OT (Leningrad codex), one word per line, English (KJV/NRSV) verse numbers first
  TAGNT-*.txt  Greek NT, every word of NA27/28, TR and other editions, with the editions that contain it
  TBESH.txt, TBESG.txt  brief Hebrew and Greek lexicons keyed by extended Strong's numbers

Output (content/dist/original/):
  <osis>.json     {"<verse key>": [[word, transliteration, gloss, strong, editions?], ...]}
                  editions (Greek only): 1 = critical text (NA28), 2 = Textus Receptus / KJV, 3 = both
  lex/<H|G><n>.json  lexicon buckets by the first digit of the number:
                  {"H7225G": [lemma, transliteration, part of speech, gloss, short definition]}
  meta.json       counts, source commit, attribution

Changes we make (recorded here, as the licence asks): file format only; morpheme separators, the
Hebrew verse-end mark and ¶ are removed; transliterations are lower-cased; Hebrew words that exist
only in the Greek LXX (type X) are left out; Psalm titles (verse 0) are joined to verse 1; Greek words in neither NA28 nor TR/KJV are left out;
lexicon definitions are converted to plain text and shortened; all text is Unicode NFC.
"""
from __future__ import annotations

import html
import json
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "content/sources/original"
OUT = ROOT / "content/dist/original"
BOOKS = json.loads((ROOT / "packages/core/src/books.json").read_text(encoding="utf-8"))
VERSES = {b["no"]: b["verses"] for b in BOOKS}
ATTRIBUTION = "Hebrew and Greek: STEP Bible (www.STEPBible.org), Tyndale House Cambridge, CC BY 4.0"
DEF_MAX = 400

# STEPBible book codes, canonical order
STEP_CODES = (
    "Gen Exo Lev Num Deu Jos Jdg Rut 1Sa 2Sa 1Ki 2Ki 1Ch 2Ch Ezr Neh Est Job Psa Pro Ecc Sng Isa Jer Lam "
    "Ezk Dan Hos Jol Amo Oba Jon Mic Nam Hab Zep Hag Zec Mal Mat Mrk Luk Jhn Act Rom 1Co 2Co Gal Eph Php "
    "Col 1Th 2Th 1Ti 2Ti Tit Phm Heb Jas 1Pe 2Pe 1Jn 2Jn 3Jn Jud Rev"
).split()
CODE_NO = {c: i + 1 for i, c in enumerate(STEP_CODES)}

REF_HEB = re.compile(r"^([1-3]?[A-Z][a-z]{1,2})\.(\d+)\.(\d+)(?:\([^)]*\))?#\d+=(\S+)")
REF_GRK = re.compile(r"^([1-3]?[A-Z][a-z]{1,2})\.(\d+)\.(\d+)(?:\[(\d+)\.(\d+)\])?(?:[({][^)}]*[)}])?#\d+=(\S+)")


def nfc(s: str) -> str:
    return unicodedata.normalize("NFC", s)


def vkey(book: int, chapter: int, verse: int) -> int | None:
    v = VERSES.get(book)
    if not v or not (1 <= chapter <= len(v)) or not (1 <= verse <= v[chapter - 1]):
        return None
    return book * 1_000_000 + chapter * 1_000 + verse


def clean_translit(s: str) -> str:
    return s.replace("/", "").replace(".", "").replace("\\", "").strip().lower()


def parse_hebrew(stats: dict) -> dict[int, dict[int, list]]:
    out: dict[int, dict[int, list]] = defaultdict(lambda: defaultdict(list))
    for f in sorted(SRC.glob("TAHOT-*.txt")):
        for line in f.open(encoding="utf-8"):
            m = REF_HEB.match(line)
            if not m:
                continue
            code, ch, vs, typ = m.groups()
            if typ.startswith("X"):  # LXX-only reconstruction
                stats["heb_skipped_lxx"] += 1
                continue
            cols = line.rstrip("\n").split("\t")
            if len(cols) < 5 or code not in CODE_NO:
                stats["heb_bad"] += 1
                continue
            # Psalm titles are verse 0 in STEPBible; the app's English texts carry them in verse 1
            k = vkey(CODE_NO[code], int(ch), int(vs) or 1)
            if k is None:
                stats["heb_unplaced"] += 1
                continue
            word = re.sub(r"\\[׃פס׀]+", "", cols[1]).replace("/", "").replace("\\", "").strip()
            strong = re.search(r"\{(H\d{4}[A-Za-z]?)\}", cols[4])
            gloss = re.sub(r"\s*/\s*", " ", cols[3]).strip()
            out[k // 1_000_000][k].append([nfc(word), clean_translit(cols[2]), gloss, strong.group(1) if strong else ""])
            stats["heb_words"] += 1
    return out


def parse_greek(stats: dict) -> dict[int, dict[int, list]]:
    out: dict[int, dict[int, list]] = defaultdict(lambda: defaultdict(list))
    for f in sorted(SRC.glob("TAGNT-*.txt")):
        for line in f.open(encoding="utf-8"):
            m = REF_GRK.match(line)
            if not m:
                continue
            code, ch, vs, kch, kvs, _typ = m.groups()
            cols = line.rstrip("\n").split("\t")
            if len(cols) < 6 or code not in CODE_NO:
                stats["grk_bad"] += 1
                continue
            eds = cols[5]
            flags = (1 if "NA28" in eds else 0) | (2 if re.search(r"\b(TR|KJV)\b", eds) else 0)
            if not flags:
                stats["grk_other_editions"] += 1
                continue
            # KJV versification where it differs (square brackets), otherwise NRSV
            k = vkey(CODE_NO[code], int(kch or ch), int(kvs or vs))
            if k is None:
                stats["grk_unplaced"] += 1
                continue
            gm = re.match(r"^(.*?)\s*\(([^)]*)\)\s*$", cols[1].strip())
            word, translit = (gm.group(1), gm.group(2)) if gm else (cols[1].strip(), "")
            word = word.replace("¶", "").strip()
            strong = cols[3].split("=")[0].strip()
            out[k // 1_000_000][k].append([nfc(word), nfc(translit.lower()), cols[2].strip(), strong, flags])
            stats["grk_words"] += 1
    return out


def plain(defn: str) -> str:
    s = re.sub(r"<br\s*/?>", "\n", defn, flags=re.I)
    s = re.sub(r"<[^>]+>", "", s)
    s = html.unescape(s)
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"\n\s*", "\n", s).strip()
    if len(s) > DEF_MAX:
        cut = s[:DEF_MAX]
        s = cut[: max(cut.rfind(" "), DEF_MAX - 40)].rstrip(" ,;:") + " …"
    return s


def parse_lexicon(stats: dict) -> dict[str, dict[str, list]]:
    buckets: dict[str, dict[str, list]] = defaultdict(dict)
    for name in ("TBESH.txt", "TBESG.txt"):
        for line in (SRC / name).open(encoding="utf-8"):
            cols = line.rstrip("\n").split("\t")
            if len(cols) < 8 or not re.match(r"^[HG]\d{4}", cols[0]):
                continue
            dstrong = cols[1].split("=")[0].strip() or cols[0]
            entry = [nfc(cols[3].strip()), nfc(cols[4].strip().replace(".", "").lower()), cols[5].strip(), cols[6].strip(), nfc(plain(cols[7]))]
            for key in {dstrong, cols[0].strip()}:
                if key and key not in buckets[key[:2]]:
                    buckets[key[:2]][key] = entry
            stats["lex_entries"] += 1
    return buckets


def main() -> int:
    if not any(SRC.glob("TAHOT-*.txt")):
        print("missing sources: run tools/pipeline/fetch_stepbible.sh first", file=sys.stderr)
        return 1
    stats: dict[str, int] = defaultdict(int)
    words = parse_hebrew(stats)
    words.update(parse_greek(stats))
    lex = parse_lexicon(stats)

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "lex").mkdir(exist_ok=True)
    verses = 0
    for b in BOOKS:
        data = {str(k): ws for k, ws in sorted(words.get(b["no"], {}).items())}
        verses += len(data)
        (OUT / f"{b['osis'].lower()}.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    for prefix, entries in lex.items():
        (OUT / "lex" / f"{prefix}.json").write_text(json.dumps(entries, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # every Strong's number used by a word should resolve in the lexicon (exact, or without its letter suffix)
    missing = set()
    for book in words.values():
        for ws in book.values():
            for w in ws:
                s = w[3]
                if s and s not in lex.get(s[:2], {}) and s.rstrip("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz") not in lex.get(s[:2], {}):
                    missing.add(s)

    total_verses = sum(sum(v) for v in VERSES.values())
    source_commit = (SRC / "COMMIT").read_text().strip() if (SRC / "COMMIT").exists() else "unknown"
    meta = {"attribution": ATTRIBUTION, "licence": "CC BY 4.0", "source": "https://github.com/STEPBible/STEPBible-Data",
            "sourceCommit": source_commit, "versesWithWords": verses, "totalVerses": total_verses,
            "unresolvedStrongs": len(missing), **stats}
    (OUT / "meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    size = sum(p.stat().st_size for p in OUT.rglob("*.json"))
    print(f"original: {stats['heb_words']:,} Hebrew + {stats['grk_words']:,} Greek words in {verses:,}/{total_verses:,} verses; "
          f"lexicon {stats['lex_entries']:,} entries; {len(missing)} unresolved Strong's; "
          f"unplaced heb {stats['heb_unplaced']} grk {stats['grk_unplaced']}; {size / 1e6:.1f} MB")
    # fail CI if more than 1% of verses have no words, or many words can't be placed
    unplaced = stats["heb_unplaced"] + stats["grk_unplaced"]
    return 1 if verses < total_verses * 0.99 or unplaced > (stats["heb_words"] + stats["grk_words"]) * 0.001 else 0


if __name__ == "__main__":
    sys.exit(main())
