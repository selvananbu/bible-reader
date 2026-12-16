import { BOOKS, chapterCount, verseCount } from './books';
import type { VerseRef } from './verseKey';

/**
 * Parses typed references in English or Tamil:
 *   "John 3:16", "jn 3 16", "1 cor 13", "1cor13:4", "Ps 23",
 *   "யோவான் 3:16", "1 கொரிந்தியர் 13:4", "சங்கீதம் 23"
 * Returns null when the text is not a reference (caller can fall back to word search).
 * A missing verse returns verse 1 with `wholeChapter: true`.
 */
export interface ParsedRef extends VerseRef {
  wholeChapter: boolean;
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

  for (const [alias, book] of ALIASES) {
    if (!text.startsWith(alias)) continue;
    const rest = text.slice(alias.length);
    // the alias must end at a boundary: space, digit or end of string
    if (rest && !/^[\s\d:]/.test(rest)) continue;
    const m = rest.trim().match(/^(\d{1,3})?(?:\s*[:\s,]\s*(\d{1,3}))?$/);
    if (!m) continue;
    const chapter = m[1] ? Number(m[1]) : 1;
    const verse = m[2] ? Number(m[2]) : 1;
    if (chapter < 1 || chapter > chapterCount(book)) return null;
    if (verse < 1 || verse > verseCount(book, chapter)) return null;
    return { book, chapter, verse, wholeChapter: !m[2] };
  }
  return null;
}

export function formatReference(ref: VerseRef, bookLabel: string, withVerse = true): string {
  return withVerse ? `${bookLabel} ${ref.chapter}:${ref.verse}` : `${bookLabel} ${ref.chapter}`;
}
