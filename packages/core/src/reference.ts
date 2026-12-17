import { BOOKS, chapterCount, verseCount } from './books';
import { allowedTypos, editDistance } from './fuzzy';
import type { VerseRef } from './verseKey';

/**
 * Parses typed references in English or Tamil:
 *   "John 3:16", "jn 3 16", "1 cor 13", "1cor13:4", "Ps 23",
 *   "யோவான் 3:16", "1 கொரிந்தியர் 13:4", "சங்கீதம் 23"
 * Forgiving: misspelt or partly typed book names still match ("Thimothy 5:8" -> 1 Timothy 5:8,
 * "jhon 3:16", "revelations 21", "phili 4:13"), and a missing number picks the book where that
 * chapter and verse exist. Such matches carry `fuzzy: true` so the app can say what it opened.
 * Returns null when the text is not a reference (caller can fall back to word search).
 * A missing verse returns verse 1 with `wholeChapter: true`.
 */
export interface ParsedRef extends VerseRef {
  wholeChapter: boolean;
  fuzzy?: boolean;
}

const norm = (s: string) =>
  s
    .normalize('NFC')
    .toLowerCase()
    .replace(/\b(iii)\s*/g, '3 ')
    .replace(/\b(ii)\s*/g, '2 ')
    .replace(/\b(i)\s+(?=[a-z])/g, '1 ')
    .replace(/[.]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// alias -> book number, longest first so "1 john" wins over "john"
const ALIASES: [string, number][] = (() => {
  const out: [string, number][] = [];
  for (const b of BOOKS) {
    const names = new Set<string>([b.name.en, b.name.ta, b.osis, ...b.aliases].map(norm));
    // numbered books inherit the short forms of their base book: "1 jn" from "jn"
    const digit = b.name.en.match(/^(\d) (.+)$/);
    const base = digit && BOOKS.find((x) => x.name.en === digit[2]);
    if (digit && base) for (const a of base.aliases) names.add(norm(`${digit[1]} ${a}`));
    for (const n of names) {
      out.push([n, b.no]);
      out.push([n.replace(/ /g, ''), b.no]); // "1cor", "songofsolomon"
    }
  }
  return out.sort((a, z) => z[0].length - a[0].length);
})();

export function parseReference(input: string): ParsedRef | null {
  // "2 tim 1:7" -> "2tim 1:7": every alias also exists without spaces
  const text = norm(input).replace(/^([1-3]) (?=\S)/, '$1');
  if (!text) return null;

  const exact = exactMatch(text);
  if (exact !== undefined) return exact;
  return fuzzyMatch(text);
}

function valid(book: number, chapter: number, verse: number) {
  return chapter >= 1 && chapter <= chapterCount(book) && verse >= 1 && verse <= verseCount(book, chapter);
}

/** undefined: no book name matched exactly; null: a book matched but the chapter or verse doesn't exist. */
function exactMatch(text: string): ParsedRef | null | undefined {
  for (const [alias, book] of ALIASES) {
    if (!text.startsWith(alias)) continue;
    const rest = text.slice(alias.length);
    // the alias must end at a boundary: space, digit or end of string
    if (rest && !/^[\s\d:]/.test(rest)) continue;
    const m = rest.trim().match(/^(\d{1,3})?(?:\s*[:\s,]\s*(\d{1,3}))?$/);
    if (!m) continue;
    const chapter = m[1] ? Number(m[1]) : 1;
    const verse = m[2] ? Number(m[2]) : 1;
    if (!valid(book, chapter, verse)) return null;
    return { book, chapter, verse, wholeChapter: !m[2] };
  }
  return undefined;
}

// Names to compare typed text against: each book's names without spaces, plus the name without its
// leading number ("timothy" for 1 and 2 Timothy) so a forgotten number still finds the book.
const FUZZY_NAMES: { name: string; book: number; penalty: number }[] = (() => {
  const out: { name: string; book: number; penalty: number }[] = [];
  for (const b of BOOKS) {
    const names = new Set([b.name.en, b.name.ta, ...b.aliases].map((n) => norm(n).replace(/ /g, '')));
    for (const n of names) {
      if (n.length < 3) continue;
      out.push({ name: n, book: b.no, penalty: 0 });
      const bare = n.replace(/^[1-3]/, '');
      if (bare !== n && bare.length >= 3) out.push({ name: bare, book: b.no, penalty: 0.5 });
    }
  }
  return out;
})();

function fuzzyMatch(text: string): ParsedRef | null {
  const m = text.match(/^([1-3]?\s?\D+?)\s*(\d{1,3})(?:\s*[:\s,.]\s*(\d{1,3}))?$/u);  // a number is required: a lone word ("son", "number") is a word search, not a book
  if (!m) return null;
  const typed = m[1]!.replace(/\s/g, '');
  if ([...typed].length < 3) return null;
  const chapter = Number(m[2]);
  const verse = m[3] ? Number(m[3]) : 1;

  // Score every book: a typo-tolerant match on the whole name, or the start of a name ("phili").
  const best = new Map<number, number>();
  const max = allowedTypos([...typed].length);
  for (const { name, book, penalty } of FUZZY_NAMES) {
    let score = Infinity;
    const d = editDistance(typed, name, max);
    if (d <= max) score = d + penalty;
    if (name.startsWith(typed)) score = Math.min(score, 0.25 + penalty);
    else if ([...typed].length >= 4 && [...name].length > [...typed].length) {
      // partly typed with a typo: compare with the same-length start of the name, forgiving one less typo
      const m2 = Math.max(0, max - 1);
      const head = [...name].slice(0, [...typed].length).join('');
      const d2 = editDistance(typed, head, m2);
      if (d2 <= m2) score = Math.min(score, d2 + 0.6 + penalty);
    }
    if (score < (best.get(book) ?? Infinity)) best.set(book, score);
  }
  // Among the closest books, take the first in Bible order where this chapter and verse exist.
  const ranked = [...best.entries()].filter(([book]) => valid(book, chapter, verse)).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  if (!ranked.length) return null;
  return { book: ranked[0]![0], chapter, verse, wholeChapter: !m[3], fuzzy: true };
}

export function formatReference(ref: VerseRef, bookLabel: string, withVerse = true): string {
  return withVerse ? `${bookLabel} ${ref.chapter}:${ref.verse}` : `${bookLabel} ${ref.chapter}`;
}
