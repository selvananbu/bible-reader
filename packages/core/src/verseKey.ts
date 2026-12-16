/**
 * Verse key: one integer per verse, BBCCCVVV in KJV versification.
 * John 3:16 -> 43003016. Every version pack is aligned to this key, so a
 * version or language switch is a single lookup with the same key.
 */
export type VerseKey = number;

export interface VerseRef {
  book: number; // 1..66
  chapter: number; // 1..150
  verse: number; // 1..176
}

export function toKey({ book, chapter, verse }: VerseRef): VerseKey {
  if (book < 1 || book > 66) throw new RangeError(`book out of range: ${book}`);
  if (chapter < 1 || chapter > 999) throw new RangeError(`chapter out of range: ${chapter}`);
  if (verse < 0 || verse > 999) throw new RangeError(`verse out of range: ${verse}`);
  return book * 1_000_000 + chapter * 1_000 + verse;
}

export function fromKey(key: VerseKey): VerseRef {
  return {
    book: Math.floor(key / 1_000_000),
    chapter: Math.floor(key / 1_000) % 1_000,
    verse: key % 1_000,
  };
}

/** Key of a whole chapter (verse 0); useful for "open chapter" navigation. */
export const chapterKey = (book: number, chapter: number): VerseKey => toKey({ book, chapter, verse: 0 });
