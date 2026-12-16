import { BOOKS } from './books';
import type { CompactPack } from './content';
import { toKey, type VerseKey } from './verseKey';

/**
 * Offline word search over a whole version, run on the device (FR-9).
 *  - every word must appear (AND), matched at the start of a word: "love" finds "loved", "loveth"
 *  - "quoted phrases" match in order
 *  - case-insensitive; works for Tamil (letters and vowel signs count as part of a word)
 * A full scan of 31,102 verses takes a few tens of milliseconds, so no index file is needed.
 */
export type SearchScope = 'all' | 'OT' | 'NT' | { book: number };

export interface SearchHit {
  key: VerseKey;
  text: string;
  /** [start, end) character ranges of the matches, for highlighting. */
  ranges: [number, number][];
}

export interface SearchResult {
  hits: SearchHit[];
  total: number;
  terms: string[];
}

const WORD = '\\p{L}\\p{M}\\p{N}';
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function parseQuery(query: string): string[] {
  const terms: string[] = [];
  const q = query.normalize('NFC');
  for (const m of q.matchAll(/"([^"]+)"|(\S+)/g)) {
    const term = (m[1] ?? m[2] ?? '').replace(new RegExp(`^[^${WORD}]+|[^${WORD}]+$`, 'gu'), '').trim();
    if (term) terms.push(term);
  }
  return terms;
}

function termRegex(term: string): RegExp {
  const body = term.split(/\s+/).map(escape).join('\\s+');
  return new RegExp(`(?<![${WORD}])${body}`, 'giu');
}

const inScope = (book: number, scope: SearchScope) =>
  scope === 'all' ? true : scope === 'OT' ? book <= 39 : scope === 'NT' ? book >= 40 : book === scope.book;

// A highlight must not end inside a syllable: in Tamil (and other Indic scripts) a vowel sign or virama
// left outside the highlight breaks the syllable's shape. Extend the end over any following combining marks.
const MARK = /\p{M}/u;
function wholeCluster(text: string, end: number): number {
  while (end < text.length && MARK.test(text[end]!)) end++;
  return end;
}

export function searchPack(pack: CompactPack, query: string, opts: { scope?: SearchScope; limit?: number } = {}): SearchResult {
  const scope = opts.scope ?? 'all';
  const limit = opts.limit ?? 200;
  const terms = parseQuery(query);
  const hits: SearchHit[] = [];
  let total = 0;
  if (!terms.length) return { hits, total, terms };

  const regs = terms.map(termRegex);
  for (const b of BOOKS) {
    if (!inScope(b.no, scope)) continue;
    const chapters = pack[b.no - 1] ?? [];
    for (let c = 0; c < chapters.length; c++) {
      const verses = chapters[c]!;
      for (let v = 0; v < verses.length; v++) {
        const text = verses[v]!;
        if (!text) continue;
        let ok = true;
        for (const r of regs) {
          r.lastIndex = 0;
          if (!r.test(text)) {
            ok = false;
            break;
          }
        }
        if (!ok) continue;
        total++;
        if (hits.length >= limit) continue;
        const ranges: [number, number][] = [];
        for (const r of regs) {
          r.lastIndex = 0;
          for (const m of text.matchAll(r)) ranges.push([m.index!, wholeCluster(text, m.index! + m[0].length)]);
        }
        ranges.sort((a, z) => a[0] - z[0]);
        hits.push({ key: toKey({ book: b.no, chapter: c + 1, verse: v + 1 }), text, ranges });
      }
    }
  }
  return { hits, total, terms };
}

/** Splits text into plain and matched parts for rendering highlights. */
export function highlightParts(text: string, ranges: [number, number][]): { text: string; match: boolean }[] {
  const parts: { text: string; match: boolean }[] = [];
  let at = 0;
  for (const [s, e] of ranges) {
    if (s < at) continue; // overlapping match
    if (s > at) parts.push({ text: text.slice(at, s), match: false });
    parts.push({ text: text.slice(s, e), match: true });
    at = e;
  }
  if (at < text.length) parts.push({ text: text.slice(at), match: false });
  return parts;
}
