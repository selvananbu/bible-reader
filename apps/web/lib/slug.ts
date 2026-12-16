import { BOOKS } from '@bible/core';

// Client-safe (no fs): URL slug for a book number, e.g. 43 -> "john".
export const slugOf = (book: number) => BOOKS[book - 1]!.osis.toLowerCase();
