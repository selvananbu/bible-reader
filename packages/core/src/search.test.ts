import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BOOKS, fromKey, highlightParts, parseQuery, searchPack, suggestQuery, type CompactPack } from './index';

const packPath = path.resolve(__dirname, '../../../content/dist/packs/kjv.json');
const kjv: CompactPack | null = fs.existsSync(packPath) ? JSON.parse(fs.readFileSync(packPath, 'utf8')) : null;

// Small synthetic pack: John 3 with English and Tamil verses.
const tiny: CompactPack = BOOKS.map((b) => b.verses.map((n) => Array.from({ length: n }, () => '')));
tiny[42]![2]![15] = 'For God so loved the world, that he gave his only begotten Son.';
tiny[42]![2]![16] = 'தேவன், தம்முடைய ஒரேபேறான குமாரனை விசுவாசிக்கிறவன் கெட்டுப்போகாமல்';
tiny[0]![0]![0] = 'In the beginning God created the heaven and the earth.';

describe('parseQuery', () => {
  it('splits words and keeps quoted phrases, dropping punctuation', () => {
    expect(parseQuery('love "only begotten" world,')).toEqual(['love', 'only begotten', 'world']);
  });
});

describe('searchPack', () => {
  it('matches word prefixes, case-insensitively, all words required', () => {
    const r = searchPack(tiny, 'LOVE world');
    expect(r.total).toBe(1);
    expect(fromKey(r.hits[0]!.key)).toEqual({ book: 43, chapter: 3, verse: 16 });
  });
  it('does not match inside a word', () => {
    expect(searchPack(tiny, 'orld').total).toBe(0);
  });
  it('matches quoted phrases in order only', () => {
    expect(searchPack(tiny, '"only begotten"').total).toBe(1);
    expect(searchPack(tiny, '"begotten only"').total).toBe(0);
  });
  it('finds Tamil words by prefix', () => {
    expect(searchPack(tiny, 'குமார').total).toBe(1);
    expect(searchPack(tiny, 'விசுவாச').total).toBe(1);
  });
  it('filters by scope', () => {
    expect(searchPack(tiny, 'God', { scope: 'OT' }).total).toBe(1);
    expect(searchPack(tiny, 'God', { scope: 'NT' }).total).toBe(1);
    expect(searchPack(tiny, 'God', { scope: { book: 1 } }).total).toBe(1);
  });
  it('never ends a highlight inside a Tamil syllable', () => {
    // "குமா" matches the start of "குமாரனை"; a query ending in a bare consonant must still take its vowel sign
    const hit = searchPack(tiny, 'குமார').hits[0]!;
    const [s, e] = hit.ranges[0]!;
    expect(hit.text.slice(s, e)).toBe('குமார');
    const hit2 = searchPack(tiny, 'கும').hits[0]!;
    expect(hit2.text.slice(...hit2.ranges[0]!)).toBe('குமா');
  });
  it('returns highlight ranges', () => {
    const hit = searchPack(tiny, 'loved world').hits[0]!;
    const parts = highlightParts(hit.text, hit.ranges).filter((p) => p.match).map((p) => p.text);
    expect(parts).toEqual(['loved', 'world']);
  });
});

describe.runIf(kjv)('searchPack on the full KJV', () => {
  it('finds the well-known verses quickly', () => {
    const t0 = performance.now();
    const r = searchPack(kjv!, '"so loved the world"');
    const ms = performance.now() - t0;
    expect(r.total).toBe(1);
    expect(fromKey(r.hits[0]!.key)).toEqual({ book: 43, chapter: 3, verse: 16 });
    expect(ms).toBeLessThan(500);
  });
  it('caps hits at the limit but counts all', () => {
    const r = searchPack(kjv!, 'lord', { limit: 50 });
    expect(r.hits).toHaveLength(50);
    expect(r.total).toBeGreaterThan(6000);
  });
});

describe('spelling help', () => {
  const pack = [[["In the beginning God created the heaven and the earth.", "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish."]], [["Blessed are they which do hunger and thirst after righteousness: for they shall be filled."]]] as unknown as CompactPack;
  it('corrects misspelt words', () => {
    expect(suggestQuery(pack, 'rightousness')).toBe('righteousness');
    expect(suggestQuery(pack, 'beleiveth')).toBe('believeth');
    expect(suggestQuery(pack, 'begining God')).toBe('beginning God');
  });
  it('leaves words that already match', () => {
    expect(suggestQuery(pack, 'love')).toBeNull(); // "loved" starts with it
    expect(suggestQuery(pack, 'zzzzqqq')).toBeNull();
  });
});

describe.runIf(fs.existsSync(packPath))('spelling help on the KJV', () => {
  it('finds the intended word', () => {
    const kjv = JSON.parse(fs.readFileSync(packPath, 'utf8')) as CompactPack;
    const t0 = Date.now();
    expect(suggestQuery(kjv, 'rightousness')).toBe('righteousness');
    expect(suggestQuery(kjv, 'shephered')).toBe('shepherd');
    expect(Date.now() - t0).toBeLessThan(3000);
  });
});

describe('apostrophes', () => {
  it("finds God’s when typing God's", () => {
    const pack = [[["the LORD God’s house", 'other']]] as unknown as Parameters<typeof searchPack>[0];
    expect(searchPack(pack, "God's").total).toBe(1);
    expect(searchPack(pack, 'God’s').total).toBe(1);
  });
});
