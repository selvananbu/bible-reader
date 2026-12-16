import type { VerseKey } from './verseKey';

/**
 * Original-language text (Phase 2), from STEPBible-Data (CC BY 4.0).
 * Per book: {"<verse key>": OriginalWord[]}. Hebrew for books 1-39, Greek for 40-66.
 */
export type OriginalWord = [word: string, translit: string, gloss: string, strong: string, editions?: number];
export type OriginalBook = Record<string, OriginalWord[]>;
/** [lemma, transliteration, part of speech, gloss, short definition] */
export type LexEntry = [lemma: string, translit: string, pos: string, gloss: string, definition: string];
export type LexBucket = Record<string, LexEntry>;

export const ORIGINAL_ATTRIBUTION = 'Hebrew and Greek: STEP Bible (STEPBible.org), CC BY 4.0';
export const ORIGINAL_URL = 'https://www.STEPBible.org';

/** Greek NT editions: the critical text (NA28) or the Textus Receptus behind the KJV. */
export type GreekText = 'critical' | 'tr';
export const ED_CRITICAL = 1;
export const ED_TR = 2;

export const originalLanguage = (book: number): 'hebrew' | 'greek' => (book <= 39 ? 'hebrew' : 'greek');

/** KJV (and later Tamil O.V.) translate the Textus Receptus; modern versions such as BSB follow the critical text. */
export const greekTextFor = (versionId: string): GreekText => (['kjv', 'taov'].includes(versionId) ? 'tr' : 'critical');

/** Words of a verse; Greek words are filtered to the chosen edition. */
export function originalWords(book: OriginalBook | null | undefined, key: VerseKey, text: GreekText): OriginalWord[] {
  const words = book?.[String(key)] ?? [];
  const bit = text === 'tr' ? ED_TR : ED_CRITICAL;
  return words.filter((w) => w[4] === undefined || (w[4] & bit) !== 0);
}

/** Lexicon file for a Strong's number, e.g. "H7225G" -> "H7", "G0025" -> "G0". */
export const lexBucketOf = (strong: string) => strong.slice(0, 2);

/** Looks up "H7225G"; falls back to the plain number ("H7225") when the extended form is missing. */
export function lexLookup(bucket: LexBucket | null | undefined, strong: string): LexEntry | null {
  if (!bucket || !strong) return null;
  return bucket[strong] ?? bucket[strong.replace(/[A-Za-z]+$/, '')] ?? null;
}

/** Readable part of speech from the lexicon's code, e.g. "H:N-F" -> "noun, feminine". Unknown codes are returned as-is. */
export function partOfSpeech(code: string): string {
  const rest = code.includes(':') ? code.slice(code.indexOf(':') + 1) : code;
  const whole: Record<string, string> = {
    'N-PRI': 'proper noun', 'N-LI': 'letter', 'A-NUI': 'number', 'N-M/F': 'noun, masculine or feminine',
  };
  if (whole[rest]) return whole[rest]!;
  const [main = '', gender] = rest.split('-');
  const names: Record<string, string> = {
    N: 'noun', V: 'verb', A: 'adjective', ADV: 'adverb', Adv: 'adverb', CONJ: 'conjunction', Conj: 'conjunction',
    PREP: 'preposition', Prep: 'preposition', PRT: 'particle', Prt: 'particle', Intj: 'interjection', INJ: 'interjection',
    COND: 'conditional', D: 'demonstrative', P: 'pronoun', Pron: 'pronoun', T: 'article', Art: 'article',
  };
  const genders: Record<string, string> = { M: 'masculine', F: 'feminine', N: 'neuter' };
  const name = names[main];
  if (!name) return rest;
  return gender && genders[gender] ? `${name}, ${genders[gender]}` : name;
}
