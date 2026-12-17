import { describe, expect, it } from 'vitest';
import { BOOKS, chapterCount, fromKey, parseReference, toKey, versionForLanguage } from './index';

describe('verse keys', () => {
  it('encodes John 3:16 as 43003016 and back', () => {
    expect(toKey({ book: 43, chapter: 3, verse: 16 })).toBe(43003016);
    expect(fromKey(43003016)).toEqual({ book: 43, chapter: 3, verse: 16 });
  });
  it('round-trips every verse in the canon', () => {
    let n = 0;
    for (const b of BOOKS)
      b.verses.forEach((count, ci) => {
        for (let v = 1; v <= count; v++) {
          const ref = { book: b.no, chapter: ci + 1, verse: v };
          expect(fromKey(toKey(ref))).toEqual(ref);
          n++;
        }
      });
    expect(n).toBe(31102);
  });
});

describe('catalogue', () => {
  it('has 66 books and 1,189 chapters', () => {
    expect(BOOKS).toHaveLength(66);
    expect(BOOKS.reduce((s, b) => s + b.verses.length, 0)).toBe(1189);
    expect(chapterCount(19)).toBe(150);
  });
});

describe('parseReference', () => {
  const cases: [string, [number, number, number]][] = [
    ['John 3:16', [43, 3, 16]],
    ['jn 3 16', [43, 3, 16]],
    ['1 John 4:8', [62, 4, 8]],
    ['1jn 4 8', [62, 4, 8]],
    ['I Corinthians 13:4', [46, 13, 4]],
    ['1cor13:4', [46, 13, 4]],
    ['Ps 23', [19, 23, 1]],
    ['psalm 119:105', [19, 119, 105]],
    ['Song of Solomon 2:4', [22, 2, 4]],
    ['Rev 22:21', [66, 22, 21]],
    ['2 Tim 1:7', [55, 1, 7]],
    ['1 Thess 5:16', [52, 5, 16]],
    ['2 Chr 7:14', [14, 7, 14]],
    ['யோவான் 3:16', [43, 3, 16]],
    ['1 யோவான் 4:8', [62, 4, 8]],
    ['சங்கீதம் 23', [19, 23, 1]],
    ['1 கொரிந்தியர் 13:4', [46, 13, 4]],
    ['வெளி 22:21', [66, 22, 21]],
  ];
  for (const [input, [book, chapter, verse]] of cases)
    it(`parses "${input}"`, () => expect(parseReference(input)).toMatchObject({ book, chapter, verse }));

  it('rejects out-of-range and non-references', () => {
    expect(parseReference('John 22:1')).toBeNull();
    expect(parseReference('Ps 23:7')).toBeNull();
    expect(parseReference('love one another')).toBeNull();
    expect(parseReference('')).toBeNull();
  });
});

import { DAILY_REFS, dailyVerseKey } from './index';
describe('daily verse', () => {
  it('every reference in the list is valid', () => {
    for (const r of DAILY_REFS) expect(parseReference(r), r).not.toBeNull();
  });
  it('is stable for a date and changes the next day', () => {
    const a = dailyVerseKey(new Date(2027, 0, 1, 7));
    expect(dailyVerseKey(new Date(2027, 0, 1, 23))).toBe(a);
    expect(dailyVerseKey(new Date(2027, 0, 2, 7))).not.toBe(a);
  });
});

import { greetingKey, sectionBooks, t } from './index';
describe('home helpers', () => {
  it('greets by time of day', () => {
    expect(greetingKey(new Date(2027, 0, 1, 6))).toBe('greetMorning');
    expect(greetingKey(new Date(2027, 0, 1, 13))).toBe('greetAfternoon');
    expect(greetingKey(new Date(2027, 0, 1, 21))).toBe('greetEvening');
    expect(greetingKey(new Date(2027, 0, 1, 3))).toBe('greetEvening');
  });
  it('lists books in sections', () => {
    expect(sectionBooks('oldTestament')).toHaveLength(39);
    expect(sectionBooks('newTestament')).toHaveLength(27);
    expect(sectionBooks('sectionGospels')).toEqual([40, 41, 42, 43]);
  });
  it('fills {n} placeholders, in both languages', () => {
    expect(t('en', 'verseN', { n: 28 })).toBe('Verse 28');
    expect(t('ta', 'booksCount', { n: 39 })).toBe('39 புத்தகங்கள்');
  });
  it('has every English key in Tamil too', async () => {
    const src = (await import('node:fs')).readFileSync(new URL('./i18n.ts', import.meta.url), 'utf8');
    const block = (lang: string) => new Set([...src.split(`  ${lang}: {`)[1]!.split('\n  },')[0]!.matchAll(/^\s{4}(\w+):/gm)].map((m) => m[1]));
    const en = block('en'), ta = block('ta');
    expect([...en].filter((k) => !ta.has(k))).toEqual([]);
  });
});

import { meditationFor, MEDITATION_STEPS, REFLECTION_PROMPTS } from './index';
describe('meditation', () => {
  it('uses the verse of the day and a daily prompt', () => {
    const d = new Date(2027, 0, 1, 7);
    const m = meditationFor(d);
    expect(m.key).toBe(dailyVerseKey(d));
    expect(m.steps).toHaveLength(MEDITATION_STEPS.length);
    expect(REFLECTION_PROMPTS).toContainEqual(m.steps.find((s) => s.id === 'reflect')!.body);
    expect(meditationFor(new Date(2027, 0, 2)).prompt).not.toEqual(m.prompt);
  });
  it('has Tamil for every step and prompt', () => {
    for (const s of MEDITATION_STEPS) expect(s.title.ta.length).toBeGreaterThan(0);
    for (const p of REFLECTION_PROMPTS) expect(p.ta.length).toBeGreaterThan(0);
  });
});

describe('forgiving references', () => {
  const ref = (q: string) => {
    const r = parseReference(q);
    return r && `${r.book} ${r.chapter}:${r.verse}${r.fuzzy ? ' ~' : ''}`;
  };
  it('matches misspelt book names', () => {
    expect(ref('Thimothy 5:8')).toBe('54 5:8 ~'); // only 1 Timothy has a chapter 5
    expect(ref('Thimothy 2:15')).toBe('54 2:15 ~'); // both have it: the first is chosen
    expect(ref('2 Thimothy 2:15')).toBe('55 2:15 ~');
    expect(ref('jhon 3:16')).toBe('43 3:16 ~');
    expect(ref('mathew 5:3')).toBe('40 5:3 ~');
    expect(ref('revelations 21:4')).toBe('66 21:4 ~');
    expect(ref('genisis 1:1')).toBe('1 1:1 ~');
    expect(ref('psalm 23')).toBe('19 23:1');
    expect(ref('salms 23')).toBe('19 23:1 ~');
    expect(ref('corinthians 13:4')).toBe('46 13:4 ~');
  });
  it('matches partly typed names', () => {
    expect(ref('phili 4:13')).toBe('50 4:13 ~');
    expect(ref('deut 6:5')).toBe('5 6:5');
    expect(ref('eccles 3:1')).toBe('21 3:1 ~');
  });
  it('matches Tamil with a typo', () => {
    expect(ref('யோவன் 3:16')).toBe('43 3:16 ~');
  });
  it('leaves plain words for word search', () => {
    for (const q of ['number', 'sun', 'love one another', 'grace', 'the lord 3']) expect(ref(q)).toBeNull();
    expect(ref('John 99:1')).toBeNull();
  });
});

describe('language follows the Bible', () => {
  const vs = [
    { id: 'kjv', lang: 'en' as const },
    { id: 'bsb', lang: 'en' as const },
    { id: 'tairv', lang: 'ta' as const },
    { id: 'tatcv', lang: 'ta' as const },
  ];
  it('opens a Bible in the chosen language', () => {
    expect(versionForLanguage(vs, 'ta', 'kjv')).toBe('tairv');
    expect(versionForLanguage(vs, 'ta', 'kjv', { ta: 'tatcv' })).toBe('tatcv');
    expect(versionForLanguage(vs, 'en', 'tatcv', { en: 'bsb' })).toBe('bsb');
  });
  it('stays put when already in that language or none exists', () => {
    expect(versionForLanguage(vs, 'en', 'bsb')).toBeNull();
    expect(versionForLanguage(vs.slice(0, 2), 'ta', 'kjv')).toBeNull();
  });
});
