import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { crossRefsFor, formatRange, type XrefData } from './index';

describe('formatRange', () => {
  it('formats single verses, ranges, cross-chapter and cross-book ranges', () => {
    expect(formatRange(45005008, null, 'en')).toBe('Romans 5:8');
    expect(formatRange(62004009, 62004010, 'en')).toBe('1 John 4:9-10');
    expect(formatRange(20008022, 20009001, 'en')).toBe('Proverbs 8:22-9:1');
    expect(formatRange(1050026, 2001001, 'en')).toBe('Genesis 50:26-Exodus 1:1');
    expect(formatRange(45005008, null, 'ta')).toBe('ரோமர் 5:8');
  });
});

describe('crossRefsFor', () => {
  it('unpacks triples in order', () => {
    const data: XrefData = { '43003016': [45005008, 0, 871, 62004009, 62004010, 618] };
    expect(crossRefsFor(data, 43003016)).toEqual([
      { start: 45005008, end: null, votes: 871 },
      { start: 62004009, end: 62004010, votes: 618 },
    ]);
    expect(crossRefsFor(data, 1001001)).toEqual([]);
    expect(crossRefsFor(null, 1001001)).toEqual([]);
  });

  const file = path.resolve(__dirname, '../../../content/dist/xrefs/john.json');
  it.runIf(fs.existsSync(file))('John 3:16 in the real data leads with Romans 5:8', () => {
    const refs = crossRefsFor(JSON.parse(fs.readFileSync(file, 'utf8')), 43003016);
    expect(refs.length).toBeGreaterThan(10);
    expect(formatRange(refs[0]!.start, refs[0]!.end, 'en')).toBe('Romans 5:8');
    for (let i = 1; i < refs.length; i++) expect(refs[i - 1]!.votes).toBeGreaterThanOrEqual(refs[i]!.votes);
  });
});
