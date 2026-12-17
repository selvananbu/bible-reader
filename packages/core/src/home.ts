import type { StringKey } from './i18n';

/** Time-of-day greeting key, from the device's local clock. 05–11:59 morning, 12–16:59 afternoon, otherwise evening. */
export function greetingKey(date: Date): Extract<StringKey, 'greetMorning' | 'greetAfternoon' | 'greetEvening'> {
  const h = date.getHours();
  if (h >= 5 && h < 12) return 'greetMorning';
  if (h >= 12 && h < 17) return 'greetAfternoon';
  return 'greetEvening';
}

/** Quick jumps from the home page: whole testaments and well-known sections, as [first book, last book]. */
export const SECTIONS = [
  { key: 'oldTestament', first: 1, last: 39 },
  { key: 'newTestament', first: 40, last: 66 },
  { key: 'sectionLaw', first: 1, last: 5 },
  { key: 'sectionHistory', first: 6, last: 17 },
  { key: 'sectionWisdom', first: 18, last: 22 },
  { key: 'sectionProphets', first: 23, last: 39 },
  { key: 'sectionGospels', first: 40, last: 43 },
  { key: 'sectionLetters', first: 45, last: 65 },
] as const satisfies readonly { key: StringKey; first: number; last: number }[];
export type SectionKey = (typeof SECTIONS)[number]['key'];
export const sectionBooks = (key: SectionKey): number[] => {
  const s = SECTIONS.find((x) => x.key === key)!;
  return Array.from({ length: s.last - s.first + 1 }, (_, i) => s.first + i);
};

/** Today's date for the home header, e.g. "Thursday, 17 December" / "வியாழன், 17 டிசம்பர்". */
export function formatToday(date: Date, lang: 'en' | 'ta'): string {
  try {
    return date.toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  } catch {
    return date.toDateString();
  }
}
