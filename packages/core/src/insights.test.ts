import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { entityName, entityText, regionLabel, cardsFor, entitiesFor, mapUrl, type CardData, type Entity, type InsightIndex } from './index';

const dir = path.resolve(__dirname, '../../../content/dist/insights');
const read = <T,>(f: string): T => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));

describe('insights helpers', () => {
  it('orders people, then places, then groups, without duplicates', () => {
    const all: Entity[] = [
      { k: 'place', n: 'Bethlehem', d: '', b: '', s: '' },
      { k: 'person', n: 'Jesus', d: '', b: '', s: '' },
      { k: 'group', n: 'Magi', d: '', b: '', s: '' },
    ];
    const idx: InsightIndex = { '40002001': [2, 0, 1, 0] };
    expect(entitiesFor(idx, 40002001, all).map((x) => x.e.n)).toEqual(['Jesus', 'Bethlehem', 'Magi']);
    expect(entitiesFor(idx, 1, all)).toEqual([]);
  });
  it('builds a map link', () => {
    expect(mapUrl([31.70536, 35.21027])).toContain('mlat=31.70536&mlon=35.21027');
  });
});

describe.runIf(fs.existsSync(dir))('real STEPBible people and places', () => {
  // Read lazily: describe bodies run even when the suite is skipped.
  let cache: Entity[] | undefined;
  const all = new Proxy([] as Entity[], { get: (_t, p) => Reflect.get((cache ??= read<Entity[]>('entities.json')), p) });
  it('Matthew 2:1 names Herod, Jesus, Bethlehem, Jerusalem and Judea', () => {
    const names = entitiesFor(read<InsightIndex>('matt.json'), 40002001, all).map((x) => x.e.n);
    for (const n of ['Herod', 'Jesus', 'Bethlehem', 'Jerusalem', 'Judea']) expect(names).toContain(n);
  });
  it("Abraham's family links resolve to people", () => {
    const abraham = all.find((e) => e.n === 'Abraham' && e.k === 'person')!;
    expect(abraham.fam?.father?.map((i) => all[i]!.n)).toContain('Terah');
    expect(abraham.fam?.children?.map((i) => all[i]!.n)).toEqual(expect.arrayContaining(['Isaac', 'Ishmael']));
  });
  it('Bethlehem has coordinates in Judea', () => {
    const b = all.find((e) => e.n === 'Bethlehem' && e.k === 'place')!;
    expect(b.geo![0]).toBeCloseTo(31.7, 1);
    expect(b.geo![1]).toBeCloseTo(35.2, 1);
  });
});

describe('fact cards', () => {
  const data: CardData = {
    cards: [{ id: 'a', category: 'customs', title: 'T', body: 'B', refs: ['Matthew 20:2'], sources: [{ title: 's', url: 'https://x' }], status: 'draft', ta: { title: 'தலைப்பு', body: 'உடல்' } }],
    index: { '40020002': [0, 0] },
  };
  it('finds cards for a verse once, in the reader language when available', () => {
    expect(cardsFor(data, 40020002).map((c) => c.shownTitle)).toEqual(['T']);
    expect(cardsFor(data, 40020002, 'ta')[0]!.shownBody).toBe('உடல்');
    expect(cardsFor(data, 1)).toEqual([]);
  });
});

describe.runIf(fs.existsSync(path.join(dir, 'cards.json')))('real fact cards', () => {
  it('every card has sources and lands on its verses', () => {
    const data = read<CardData>('cards.json');
    for (const c of data.cards) expect(c.sources.length).toBeGreaterThan(0);
    expect(cardsFor(data, 44018012).map((c) => c.id)).toContain('gallio-inscription');
    expect(cardsFor(data, 4006025).map((c) => c.id)).toContain('ketef-hinnom');
  });
});

describe('entityName', () => {
  it('shows the Tamil spelling in Tamil when known, English otherwise', () => {
    expect(entityName({ n: 'Pilate', t: 'பிலாத்து' }, 'ta')).toBe('பிலாத்து');
    expect(entityName({ n: 'Pilate', t: 'பிலாத்து' }, 'en')).toBe('Pilate');
    expect(entityName({ n: 'Abi' }, 'ta')).toBe('Abi');
    expect(entityName(undefined, 'ta')).toBe('');
  });
});

describe('regionLabel', () => {
  it('drops the empty marker and translates tribes and regions into Tamil', () => {
    expect(regionLabel('>', 'ta')).toBe('');
    expect(regionLabel('>', 'en')).toBe('');
    expect(regionLabel('Tribe of Judah', 'en')).toBe('Tribe of Judah');
    expect(regionLabel('Tribe of Judah', 'ta')).toBe('யூதா கோத்திரம்');
    expect(regionLabel('Tribe of Judah(?)', 'ta')).toBe('யூதா கோத்திரம் (?)');
    expect(regionLabel('>Tribe of Judah', 'ta')).toBe('யூதா கோத்திரம்');
    expect(regionLabel('Edom', 'ta')).toBe('ஏதோம்');
    expect(regionLabel('Tribe of Simeon then Judah', 'ta')).toBe('சிமியோன், பின்பு யூதா கோத்திரம்');
    expect(regionLabel('Mesopotamia(?)', 'ta')).toBe('மெசொப்பொத்தாமியா (?)');
  });
});

describe('entityText', () => {
  const e = { b: 'Roman governor', d: '', s: 'Pontius Pilate…', tb: 'ரோம அதிபதி', ts: 'பொந்தியு பிலாத்து…' };
  it('uses the Tamil descriptions in Tamil when present', () => {
    expect(entityText(e, 'ta')).toEqual({ brief: 'ரோம அதிபதி', summary: 'பொந்தியு பிலாத்து…', english: false });
  });
  it('falls back to English, and says so', () => {
    expect(entityText({ b: 'x', d: '', s: 'y' }, 'ta').english).toBe(true);
    expect(entityText(e, 'en')).toEqual({ brief: 'Roman governor', summary: 'Pontius Pilate…', english: false });
  });
});
