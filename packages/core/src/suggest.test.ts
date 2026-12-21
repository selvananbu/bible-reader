import { describe, expect, it } from 'vitest';
import { addRecent, suggest } from './suggest';

describe('suggest', () => {
  it('reads a reference first, then offers a word search', () => {
    const s = suggest('john 3:16', 'en');
    expect(s[0]).toMatchObject({ kind: 'ref', book: 43, chapter: 3, verse: 16, label: 'John 3:16' });
    expect(s.at(-1)).toMatchObject({ kind: 'search', q: 'john 3:16' });
  });
  it('a whole chapter has no verse in its label', () => {
    expect(suggest('ps 23', 'en')[0]).toMatchObject({ kind: 'ref', book: 19, label: 'Psalms 23' });
  });
  it('matches books by the start of their name, numbered books included', () => {
    expect(suggest('jo', 'en').filter((x) => x.kind === 'book').map((x) => x.label)).toContain('Joshua');
    expect(suggest('joh', 'en').filter((x) => x.kind === 'book').map((x) => x.label)).toEqual(['John', '1 John', '2 John', '3 John']);
  });
  it('matches Tamil book names', () => {
    expect(suggest('யோவான்', 'ta').some((x) => x.kind === 'book' && x.book === 43)).toBe(true);
  });
  it('plain words become a word search', () => {
    expect(suggest('shepherd', 'en')).toEqual([{ kind: 'search', q: 'shepherd', label: 'shepherd' }]);
  });
  it('empty input suggests nothing', () => {
    expect(suggest('  ', 'en')).toEqual([]);
  });
  it('recent searches: newest first, no repeats, capped', () => {
    expect(addRecent(['a', 'B', 'c'], 'b')).toEqual(['b', 'a', 'c']);
    expect(addRecent(['1', '2', '3'], '4', 3)).toEqual(['4', '1', '2']);
  });
});

describe('popularRows', () => {
  it('labels whole chapters without a verse', async () => {
    const { popularRows } = await import('./suggest');
    const labels = popularRows('en').map((r) => r.label);
    expect(labels).toContain('John 3:16');
    expect(labels).toContain('Psalms 23');
  });
});
