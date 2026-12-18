#!/usr/bin/env python3
"""Find the Tamil Bible spelling of each person and place name in the Insights list.

STEPBible's names list is English-only. For every English name we look at the verses that name appears in,
read the same verses in the Tamil IRV, and pick the Tamil word that
  1. appears in most of those verses,
  2. is rare in the rest of the Bible, and
  3. sounds like the English name (compared on a rough consonant skeleton).
Case endings (-இன், -ஐ, -உக்கு, ...) are stripped so the plain name is shown (எருசலேமில் -> எருசலேம்).

Only confident matches are written. Output: content/insights/names-ta.json  {"Pilate": "பிலாத்து", ...}
plus content/insights/names-ta-review.tsv with every name, its pick and a confidence, for human review.
"""
import collections
import glob
import json
import math
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIST = os.path.join(ROOT, 'content', 'dist')
OUT = os.path.join(ROOT, 'content', 'insights', 'names-ta.json')
REVIEW = os.path.join(ROOT, 'content', 'insights', 'names-ta-review.tsv')

TOK = re.compile(r'[\u0B80-\u0BFF]+')
VIRAMA = '\u0BCD'
SIGNS = {chr(c) for c in range(0x0BBE, 0x0BCE)} | {'\u0BD7'}

# Case and clitic endings written as vowel signs after the stem's last consonant, longest first.
ENDINGS = sorted(
    {
        'ினிடத்திலிருந்து', 'ிடத்திலிருந்து', 'ினிடத்திற்கு', 'ிடத்திற்கு', 'ினிடத்தில்', 'ிடத்தில்', 'ிலிருந்து',
        'ினுடைய', 'ுடைய', 'ுடையது', 'ுக்கும்', 'ுக்கு', 'ிற்கும்', 'ிற்கு', 'ிலுள்ள', 'ிலிருந்த', 'ிலும்', 'ிலே', 'ில்',
        'ினால்', 'ால்', 'ின்', 'ையும்', 'ை', 'ும்', 'ோடு', 'ோடே', 'ாகிய', 'ாக', 'ே', 'ிடம்', 'ுமாகிய', 'ினர்', 'ியர்',
        'ிய', 'ுமான', 'ான', 'ுமே', 'ிலேயே', 'ிடமிருந்து', 'ுக்குள்', 'ுக்குமுன்', 'ைப்போல', 'ுக்காக', 'ுக்காகவும்',
    },
    key=len,
    reverse=True,
)
SANDHI = ('க்', 'ச்', 'த்', 'ப்')
# Endings that follow a vowel-final name directly (நினிவே+க்கு, யூதா+வின், எகிப்து+க்கு).
VOWEL_ENDINGS = sorted(
    {
        g + e
        for g in ('வ', 'ய')
        for e in ('ினிடத்தில்', 'ிடத்தில்', 'ிடம்', 'ினுடைய', 'ுடைய', 'ுக்கு', 'ுக்கும்', 'ின்', 'ில்', 'ிலே', 'ிலிருந்து',
                  'ிலுள்ள', 'ை', 'ையும்', 'ும்', 'ோடு', 'ோடே', 'ால்', 'ினால்', 'ாகிய', 'ே', 'ிற்கு', 'ிலும்')
    }
    | {'க்கு', 'க்குச்', 'க்குப்', 'க்குத்', 'க்கும்', 'க்குக்', 'க்காக', 'க்காகவும்'},
    key=len,
    reverse=True,
)

# Rough romanization, reduced to a consonant skeleton for comparing with English names.
CONS = {
    'க': 'k', 'ங': 'n', 'ச': 's', 'ஞ': 'n', 'ட': 't', 'ண': 'n', 'த': 't', 'ந': 'n', 'ப': 'p', 'ம': 'm', 'ய': 'y',
    'ர': 'r', 'ல': 'l', 'வ': 'v', 'ழ': 'l', 'ள': 'l', 'ற': 'r', 'ன': 'n', 'ஜ': 'y', 'ஷ': 's', 'ஸ': 's', 'ஹ': '',
    'ஶ': 's',
}


# Names the sound check can't match (the Tamil Bible uses a different form), checked by hand.
OVERRIDES = {
    'Caiaphas': 'காய்பா', 'Isaiah': 'ஏசாயா', 'James': 'யாக்கோபு', 'Nazareth': 'நாசரேத்', 'Augustus': 'அகுஸ்து',
    'Tiberius': 'திபேரியு', 'Gideoni': 'கீதெயோனி', 'Jeremiah': 'எரேமியா', 'Elisha': 'எலிசா', 'Jonah': 'யோனா',
    'Mary': 'மரியாள்', 'Eve': 'ஏவாள்', 'Noah': 'நோவா', 'Leah': 'லேயாள்', 'Rome': 'ரோம்', 'Matthew': 'மத்தேயு',
    'Silas': 'சீலா',
}


def tamil_skeleton(w: str) -> str:
    out = []
    for ch in w:
        c = CONS.get(ch)
        if c is not None and c and (not out or out[-1] != c):
            out.append(c)
    return ''.join(out)


def english_skeleton(name: str) -> str:
    s = name.lower()
    s = re.sub(r'[^a-z]', '', s)
    for a, b in (('ph', 'p'), ('th', 't'), ('sh', 's'), ('ch', 'k'), ('ck', 'k'), ('qu', 'kv'), ('x', 'ks'), ('gh', 'k')):
        s = s.replace(a, b)
    s = re.sub(r'(?<=[aeiou])h(?=[aeiou])', 'k', s)  # Abraham -> ஆபிரகாம்
    s = s[0] + re.sub(r'y', 'i', s[1:]) if s else s  # Egypt: y is a vowel after the first letter
    table = {'b': 'p', 'f': 'p', 'g': 'k', 'c': 'k', 'q': 'k', 'd': 't', 'z': 's', 'j': 'y', 'w': 'v', 'h': ''}
    out = []
    for ch in s:
        if ch in 'aeiou':
            continue
        c = table.get(ch, ch)
        if c and (not out or out[-1] != c):
            out.append(c)
    return ''.join(out)


def sim(a: str, b: str) -> float:
    if not a or not b:
        return 0.0
    # Levenshtein ratio on skeletons.
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return 1 - prev[-1] / max(len(a), len(b))


def stems(w: str):
    """The word itself and plausible plain-name stems after removing a case ending."""
    out = {w}
    for t in (w, w[:-2] if w.endswith(SANDHI) else None):
        if not t:
            continue
        for e in VOWEL_ENDINGS:
            if t.endswith(e) and len(t) - len(e) >= 2 and (t[-len(e) - 1] in SIGNS or t[-len(e) - 1] not in CONS):
                out.add(t[: -len(e)])  # நினிவேக்கு -> நினிவே, யூதாவின் -> யூதா
                break
        for e in ENDINGS:
            if t.endswith(e) and len(t) - len(e) >= 2:
                base = t[: -len(e)]
                if base[-1] in SIGNS or base[-1] == VIRAMA or base[-1] not in CONS:
                    continue
                if base[-1] in 'வய' and (base[-2] in SIGNS or base[-2] not in CONS):
                    continue  # a glide after a vowel-final name (காய்பாவும்): handled by VOWEL_ENDINGS
                out.add(base + VIRAMA)  # எருசலேமில் -> எருசலேம்
                out.add(base + '\u0BC1')  # தாவீதின் -> தாவீது (final உ drops before a case ending)
                break
    return {s for s in out if len(s) >= 2 and s[-1] not in 'வய' or s == w}


def fix_name(s: str) -> str:
    # A stem ending in a doubled consonant can get a second virama (ஆமாத்த் -> ஆமாத்).
    return re.sub('(.)\u0BCD\\1\u0BCD$', lambda m: m.group(1) + VIRAMA, s)


def main() -> None:
    ents = json.load(open(os.path.join(DIST, 'insights', 'entities.json')))
    pack = json.load(open(os.path.join(DIST, 'packs', 'tairv.json')))

    verse_words = {}
    for b, book in enumerate(pack):
        for c, chap in enumerate(book):
            for v, text in enumerate(chap):
                verse_words[(b + 1) * 1000000 + (c + 1) * 1000 + v + 1] = TOK.findall(text or '')
    n_verses = len(verse_words)

    verse_stems = {k: set(s for w in ws for s in stems(w)) for k, ws in verse_words.items()}
    df = collections.Counter()
    for ss in verse_stems.values():
        df.update(ss)
    form_count = collections.Counter(w for ws in verse_words.values() for w in ws)

    by_name = collections.defaultdict(set)
    for f in glob.glob(os.path.join(DIST, 'insights', '*.json')):
        if f.endswith(('entities.json', 'cards.json')):
            continue
        for k, ids in json.load(open(f)).items():
            if not k.isdigit():
                continue
            for i in ids:
                n = ents[i].get('n') or ''
                if n and re.match(r'^[A-Za-z]', n):
                    by_name[n].add(int(k))

    picked, rows = {}, []
    for name in sorted(by_name):
        verses = [k for k in by_name[name] if verse_words.get(k)]
        if not verses:
            continue
        eng = english_skeleton(name.split(' ')[0] if ' ' in name and not name.startswith(('Mount', 'Valley')) else name)
        cover = collections.Counter()
        for k in verses:
            cover.update(verse_stems[k])
        best = None
        for s, c in cover.items():
            cov = c / len(verses)
            ph = sim(tamil_skeleton(s), eng)
            if ph < 0.5:
                continue
            spec = math.log(n_verses / df[s]) / math.log(n_verses)
            inflected = any(s.endswith(e) for e in ENDINGS if len(e) >= 2 or e == 'ை') or any(s.endswith(e) for e in VOWEL_ENDINGS)
            score = 1.7 * ph + 2.0 * cov + 0.8 * spec + (0.3 if s in form_count else 0) - (0.6 if inflected else 0)
            if best is None or score > best[0]:
                best = (score, s, cov, ph, spec)
        if not best and name in OVERRIDES:
            best = (0, OVERRIDES[name], 1, 1, 1)
        if not best:
            rows.append((name, '', 0, len(verses), 'none'))
            continue
        _, s, cov, ph, spec = best
        if name in OVERRIDES:
            s, conf = OVERRIDES[name], 'checked'
        elif (ph >= 0.75 and cov >= 0.5) or (ph >= 0.6 and cov >= 0.7 and len(verses) >= 5):
            conf = 'high'
        else:
            conf = 'medium' if ph >= 0.6 and cov >= 0.34 else 'low'
        rows.append((name, s, round(ph, 2), len(verses), conf))
        if conf in ('high', 'checked'):
            picked[name] = s

    json.dump(picked, open(OUT, 'w'), ensure_ascii=False, indent=1, sort_keys=True)
    # Add the Tamil name to each entity in the built names list (field `t`), then the hand-translated
    # descriptions for the most-mentioned people and places (content/insights/entities-ta.json, reviewed by hand):
    # `tb` (one line) and `ts` (paragraph); a reviewed name there overrides the matched one.
    for e in ents:
        if e.get('n') in picked:
            e['t'] = fix_name(picked[e['n']])
    manual_path = os.path.join(ROOT, 'content', 'insights', 'entities-ta.json')
    manual = json.load(open(manual_path)) if os.path.exists(manual_path) else {}
    used = 0
    for e in ents:
        m = manual.get(f"{e.get('n')}|{e.get('first', '')}")
        if not m:
            continue
        used += 1
        e['tb'], e['ts'] = m['b'], m['s']
        if m.get('t'):
            e['t'] = m['t']
    print(f'tamil descriptions: {used} of {len(manual)}', file=sys.stderr)
    with open(os.path.join(DIST, 'insights', 'entities.json'), 'w') as fh:
        json.dump(ents, fh, ensure_ascii=False, separators=(',', ':'))
    with open(REVIEW, 'w') as fh:
        fh.write('english\ttamil\tsound_match\tverses\tconfidence\n')
        for r in rows:
            fh.write('\t'.join(map(str, r)) + '\n')
    c = collections.Counter(r[4] for r in rows)
    print(f'tamil names: {len(picked)} of {len(rows)} names ({dict(c)})', file=sys.stderr)


if __name__ == '__main__':
    main()
