import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { entitiesFor, mapUrl, type Entity, type InsightIndex } from './index';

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
