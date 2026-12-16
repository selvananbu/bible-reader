import { bookName, type Lang } from './books';
import { fromKey, type VerseKey } from './verseKey';

/**
 * Cross-references (Phase 2), from OpenBible.info (CC BY).
 * Data per verse key: flattened triples [toStart, toEnd (0 = single verse), votes], highest votes first.
 */
export type XrefData = Record<string, number[]>;

export interface CrossRef {
  start: VerseKey;
  end: VerseKey | null;
  votes: number;
}

export const XREF_ATTRIBUTION = 'Cross-references: OpenBible.info, CC BY';

export function crossRefsFor(data: XrefData | null | undefined, key: VerseKey): CrossRef[] {
  const flat = data?.[String(key)];
  if (!flat) return [];
  const out: CrossRef[] = [];
  for (let i = 0; i + 2 < flat.length; i += 3) out.push({ start: flat[i]!, end: flat[i + 1] || null, votes: flat[i + 2]! });
  return out;
}

/** "Romans 5:8", "1 John 4:9-10", "Proverbs 8:22-9:1", "Genesis 50:26-Exodus 1:1". */
export function formatRange(start: VerseKey, end: VerseKey | null, lang: Lang): string {
  const a = fromKey(start);
  const head = `${bookName(a.book, lang)} ${a.chapter}:${a.verse}`;
  if (!end || end === start) return head;
  const b = fromKey(end);
  if (b.book !== a.book) return `${head}-${bookName(b.book, lang)} ${b.chapter}:${b.verse}`;
  if (b.chapter !== a.chapter) return `${head}-${b.chapter}:${b.verse}`;
  return `${head}-${b.verse}`;
}
