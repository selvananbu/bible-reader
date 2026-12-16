import data from './books.json';

export type Lang = 'en' | 'ta';

export interface Book {
  no: number;
  osis: string;
  testament: 'OT' | 'NT';
  name: Record<Lang, string>;
  aliases: string[];
  /** Verse count per chapter in KJV versification; length = chapter count. */
  verses: number[];
}

export const BOOKS: Book[] = data as Book[];

export const getBook = (no: number): Book => {
  const b = BOOKS[no - 1];
  if (!b) throw new RangeError(`no book ${no}`);
  return b;
};

export const chapterCount = (no: number): number => getBook(no).verses.length;

export const verseCount = (no: number, chapter: number): number => getBook(no).verses[chapter - 1] ?? 0;

export const bookName = (no: number, lang: Lang): string => getBook(no).name[lang];
