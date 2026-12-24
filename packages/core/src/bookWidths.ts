import W from './bookNameWidths.json';

/**
 * Measured width in px at 16 px of each book's name, per language: [widest unit, widest word]. The unit joins a
 * leading "1 "/"2 "/"3 " to the next word (no-break space). English is Roboto 600, Tamil Noto Sans Tamil 400; used
 * to pick the Book picker's columns and size so no name ends in "…" or splits mid-word.
 */
export const BOOK_NAME_WIDTHS = W as unknown as Record<string, Record<'en' | 'ta', [number, number]>>;
