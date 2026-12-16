import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { greekTextFor, lexBucketOf, lexLookup, originalLanguage, originalWords, partOfSpeech, type LexBucket, type OriginalBook } from './index';

const dir = path.resolve(__dirname, '../../../content/dist/original');
const read = <T,>(f: string): T | null => (fs.existsSync(path.join(dir, f)) ? JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) : null);

describe('original text helpers', () => {
  it('picks the language by testament and the Greek text by version', () => {
    expect(originalLanguage(1)).toBe('hebrew');
    expect(originalLanguage(40)).toBe('greek');
    expect(greekTextFor('kjv')).toBe('tr');
    expect(greekTextFor('bsb')).toBe('critical');
  });
  it('filters Greek words by edition and keeps Hebrew words', () => {
    const book: OriginalBook = { '1': [['a', 'a', 'a', 'G1', 1], ['b', 'b', 'b', 'G2', 2], ['c', 'c', 'c', 'G3', 3]], '2': [['h', 'h', 'h', 'H1']] };
    expect(originalWords(book, 1, 'critical').map((w) => w[0])).toEqual(['a', 'c']);
    expect(originalWords(book, 1, 'tr').map((w) => w[0])).toEqual(['b', 'c']);
    expect(originalWords(book, 2, 'tr')).toHaveLength(1);
    expect(originalWords(null, 2, 'tr')).toEqual([]);
  });
  it('looks up the lexicon, falling back to the plain number', () => {
    const b: LexBucket = { H7225: ['רֵאשִׁית', 'reshit', 'H:N-F', 'beginning', '…'] };
    expect(lexBucketOf('H7225G')).toBe('H7');
    expect(lexLookup(b, 'H7225G')?.[3]).toBe('beginning');
    expect(lexLookup(b, 'H9999')).toBeNull();
  });
  it('names parts of speech', () => {
    expect(partOfSpeech('H:N-F')).toBe('noun, feminine');
    expect(partOfSpeech('G:V')).toBe('verb');
    expect(partOfSpeech('G:N-PRI')).toBe('proper noun');
    expect(partOfSpeech('G:XYZ')).toBe('XYZ');
  });
});

describe.runIf(fs.existsSync(dir))('real STEPBible data', () => {
  it('Genesis 1:1 is seven Hebrew words, starting with bereshit', () => {
    const gen = read<OriginalBook>('gen.json')!;
    const w = originalWords(gen, 1001001, 'tr');
    expect(w).toHaveLength(7);
    expect(w[0]![1]).toBe('bereshit');
    expect(lexLookup(read<LexBucket>('lex/H7.json'), w[0]![3])?.[0]).toBe('רֵאשִׁית'.normalize('NFC'));
  });
  it('Matthew 17:21 exists in the TR text only', () => {
    const matt = read<OriginalBook>('matt.json')!;
    expect(originalWords(matt, 40017021, 'tr').length).toBeGreaterThan(5);
    expect(originalWords(matt, 40017021, 'critical')).toHaveLength(0);
  });
  it('John 3:16 resolves every word in the Greek lexicon', () => {
    const john = read<OriginalBook>('john.json')!;
    for (const w of originalWords(john, 43003016, 'critical')) expect(lexLookup(read<LexBucket>(`lex/${w[3].slice(0, 2)}.json`), w[3]), w[3]).not.toBeNull();
  });
});
