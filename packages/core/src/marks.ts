import { bookName, type Lang } from './books';
import { fromKey, toKey, type VerseKey } from './verseKey';

/**
 * Personal marks on verses: highlights, bookmarks, notes (FR-11).
 * Keyed by verse key, so a mark made in KJV shows in BSB and Tamil too.
 * Stored only on the device; export and import as a JSON file.
 */
export const HIGHLIGHTS = ['yellow', 'green', 'blue', 'pink'] as const;
export type Highlight = (typeof HIGHLIGHTS)[number];

export interface Mark {
  highlight?: Highlight;
  bookmark?: true;
  note?: string;
  updatedAt: number;
}
export type Marks = Record<string, Mark>; // key: String(verseKey)

const isEmpty = (m: Mark) => !m.highlight && !m.bookmark && !m.note;

function update(marks: Marks, keys: VerseKey[], change: (m: Mark) => Mark, now: number): Marks {
  const next = { ...marks };
  for (const k of keys) {
    const m = change({ ...(next[k] ?? { updatedAt: now }) });
    m.updatedAt = now;
    if (isEmpty(m)) delete next[k];
    else next[k] = m;
  }
  return next;
}

/** Highlight colour, or null to remove. */
export const setHighlight = (marks: Marks, keys: VerseKey[], color: Highlight | null, now = Date.now()) =>
  update(marks, keys, (m) => {
    if (color) m.highlight = color;
    else delete m.highlight;
    return m;
  }, now);

/** Bookmarks all if any is unbookmarked; otherwise removes them all. */
export function toggleBookmark(marks: Marks, keys: VerseKey[], now = Date.now()): Marks {
  const add = keys.some((k) => !marks[k]?.bookmark);
  return update(marks, keys, (m) => {
    if (add) m.bookmark = true;
    else delete m.bookmark;
    return m;
  }, now);
}

export const setNote = (marks: Marks, key: VerseKey, note: string, now = Date.now()) =>
  update(marks, [key], (m) => {
    const text = note.trim();
    if (text) m.note = text;
    else delete m.note;
    return m;
  }, now);

/** Removes everything saved on a verse (highlight, bookmark and note). */
export function removeMark(marks: Marks, key: VerseKey): Marks {
  const next = { ...marks };
  delete next[key];
  return next;
}

/** Marks as a list, newest first. */
export const listMarks = (marks: Marks): ({ key: VerseKey } & Mark)[] =>
  Object.entries(marks)
    .map(([k, m]) => ({ key: Number(k), ...m }))
    .sort((a, b) => b.updatedAt - a.updatedAt);

/** "3:16", "3:16-18", "3:16-18, 20" for verses in one chapter. */
export function verseRangeLabel(chapter: number, verses: number[]): string {
  const vs = [...new Set(verses)].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < vs.length; i++) {
    const start = vs[i]!;
    let end = start;
    while (vs[i + 1] === end + 1) end = vs[++i]!;
    parts.push(start === end ? `${start}` : `${start}-${end}`);
  }
  return `${chapter}:${parts.join(', ')}`;
}

export interface ShareInput {
  book: number;
  chapter: number;
  verses: { n: number; text: string }[];
  lang: Lang;
  versionAbbrev: string;
  /** Copyright notice for licensed versions; omitted for public-domain texts. */
  notice?: string;
  url?: string;
}

/** Plain text for share and copy: reference, verse text, version, and any required notice. */
export function formatShare({ book, chapter, verses, lang, versionAbbrev, notice, url }: ShareInput): string {
  const sorted = [...verses].filter((v) => v.text).sort((a, b) => a.n - b.n);
  const ref = `${bookName(book, lang)} ${verseRangeLabel(chapter, sorted.map((v) => v.n))} (${versionAbbrev})`;
  const body = sorted.length === 1 ? sorted[0]!.text : sorted.map((v) => `${v.n} ${v.text}`).join('\n');
  return [ref, body, notice, url].filter(Boolean).join('\n\n');
}

/** Public-domain and CC0 texts need no notice when shared. */
export const needsNotice = (licence: string) => !/public domain|cc0/i.test(licence);

const EXPORT_FORMAT = 'bible-reader-marks';

export const exportMarks = (marks: Marks): string =>
  JSON.stringify({ format: EXPORT_FORMAT, version: 1, exportedAt: new Date().toISOString(), marks }, null, 1);

/** Merges an export into existing marks; the newer mark wins per verse. Throws on a file that isn't an export. */
export function importMarks(existing: Marks, json: string): { marks: Marks; added: number } {
  const data = JSON.parse(json);
  if (data?.format !== EXPORT_FORMAT || typeof data.marks !== 'object') throw new Error('Not a marks export file');
  const next = { ...existing };
  let added = 0;
  for (const [k, m] of Object.entries(data.marks as Marks)) {
    const ref = fromKey(Number(k));
    if (!Number.isInteger(Number(k)) || toKey(ref) !== Number(k)) continue;
    if (!next[k] || (m.updatedAt ?? 0) > next[k]!.updatedAt) {
      next[k] = m;
      added++;
    }
  }
  return { marks: next, added };
}
