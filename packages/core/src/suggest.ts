import { BOOKS, bookName, type Lang } from './books';
import { parseReference } from './reference';

/** One row in the header search's drop-down. */
export type Suggestion =
  | { kind: 'ref'; book: number; chapter: number; verse: number; wholeChapter: boolean; label: string }
  | { kind: 'book'; book: number; label: string }
  | { kind: 'search'; q: string; label: string };

/** Passages offered before anything is typed, when there are no recent searches yet. */
export const POPULAR: { book: number; chapter: number; verse: number }[] = [
  { book: 43, chapter: 3, verse: 16 }, // John 3:16
  { book: 19, chapter: 23, verse: 1 }, // Psalm 23
  { book: 45, chapter: 8, verse: 28 }, // Romans 8:28
  { book: 40, chapter: 5, verse: 1 }, // Matthew 5
  { book: 46, chapter: 13, verse: 4 }, // 1 Corinthians 13:4
];

const fold = (s: string) => s.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();

/**
 * What the header search suggests while typing: the reference it reads ("John 3:16"), books whose name starts
 * with the text (in either language), and a word search for the text. A row for each, at most `max` in all.
 */
export function suggest(input: string, lang: Lang, max = 6): Suggestion[] {
  const q = input.trim();
  if (!q) return [];
  const out: Suggestion[] = [];
  const r = /\d/.test(q) ? parseReference(q) : null;
  if (r) {
    const label = `${bookName(r.book, lang)} ${r.chapter}${r.wholeChapter ? '' : `:${r.verse}`}`;
    out.push({ kind: 'ref', book: r.book, chapter: r.chapter, verse: r.verse, wholeChapter: r.wholeChapter, label });
  } else {
    const f = fold(q);
    const seen = new Set<number>();
    for (const b of BOOKS) {
      const names = [b.name[lang], b.name.en, b.name.ta].map(fold);
      if (names.some((n) => n.startsWith(f) || n.replace(/^\d /, '').startsWith(f))) {
        if (!seen.has(b.no)) out.push({ kind: 'book', book: b.no, label: bookName(b.no, lang) });
        seen.add(b.no);
      }
      if (out.length >= max - 1) break;
    }
  }
  out.push({ kind: 'search', q, label: q });
  return out.slice(0, max);
}

/** Keeps recent searches newest first, without repeats, at most `max`. */
export function addRecent(list: string[], q: string, max = 6): string[] {
  const t = q.trim();
  if (!t) return list;
  return [t, ...list.filter((x) => fold(x) !== fold(t))].slice(0, max);
}

/** The popular passages as rows; a passage starting at verse 1 opens (and is labelled as) the whole chapter. */
export const popularRows = (lang: Lang): Suggestion[] =>
  POPULAR.map((r) => ({
    kind: 'ref',
    ...r,
    wholeChapter: r.verse === 1,
    label: `${bookName(r.book, lang)} ${r.chapter}${r.verse === 1 ? '' : `:${r.verse}`}`,
  }));
