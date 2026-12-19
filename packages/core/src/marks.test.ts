import { describe, expect, it } from 'vitest';
import { exportMarks, formatShare, importMarks, listMarks, needsNotice, setHighlight, setNote, toggleBookmark, verseRangeLabel } from './index';

const J316 = 43003016, J317 = 43003017;

describe('marks', () => {
  it('highlights, then removes a highlight and drops empty marks', () => {
    let m = setHighlight({}, [J316, J317], 'yellow', 1);
    expect(m[J316]?.highlight).toBe('yellow');
    m = setHighlight(m, [J316], null, 2);
    expect(m[J316]).toBeUndefined();
    expect(m[J317]?.highlight).toBe('yellow');
  });
  it('bookmark toggles: adds all if any missing, removes all if all present', () => {
    let m = toggleBookmark({}, [J316], 1);
    m = toggleBookmark(m, [J316, J317], 2);
    expect(m[J316]?.bookmark && m[J317]?.bookmark).toBe(true);
    m = toggleBookmark(m, [J316, J317], 3);
    expect(Object.keys(m)).toHaveLength(0);
  });
  it('notes trim, and an empty note removes it', () => {
    let m = setNote({}, J316, '  God so loved  ', 1);
    expect(m[J316]?.note).toBe('God so loved');
    m = setNote(m, J316, '   ', 2);
    expect(m[J316]).toBeUndefined();
  });
  it('lists newest first', () => {
    let m = setNote({}, J316, 'a', 1);
    m = toggleBookmark(m, [J317], 5);
    expect(listMarks(m).map((x) => x.key)).toEqual([J317, J316]);
  });
});

describe('share', () => {
  it('labels ranges', () => {
    expect(verseRangeLabel(3, [16])).toBe('3:16');
    expect(verseRangeLabel(3, [18, 16, 17, 20])).toBe('3:16-18, 20');
  });
  it('formats one verse without its number, several with numbers', () => {
    const one = formatShare({ book: 43, chapter: 3, verses: [{ n: 16, text: 'For God so loved…' }], lang: 'en', versionAbbrev: 'KJV' });
    expect(one).toBe('“For God so loved…”\n— John 3:16 · KJV\n\nShared from Firstlight, the Bible app · free, no ads');
    const two = formatShare({ book: 43, chapter: 3, verses: [{ n: 17, text: 'B' }, { n: 16, text: 'A' }], lang: 'ta', versionAbbrev: 'O.V.', notice: '© BSI', url: 'https://x' });
    expect(two).toBe('“¹⁶ A ¹⁷ B”\n— யோவான் 3:16–17 · O.V.\n\n© BSI\nவேதாகமம் செயலியிலிருந்து பகிரப்பட்டது · இலவசம், விளம்பரமில்லை\nhttps://x');
  });
  it('needs a notice only for licensed texts', () => {
    expect(needsNotice('Public domain (Crown rights apply in the UK)')).toBe(false);
    expect(needsNotice('CC0 1.0 (public domain dedication)')).toBe(false);
    expect(needsNotice('Copyright Bible Society of India')).toBe(true);
  });
});

describe('export and import', () => {
  it('round-trips and keeps the newer mark', () => {
    const mine = setNote({}, J316, 'old', 1);
    const theirs = setNote(toggleBookmark({}, [J317], 2), J316, 'new', 9);
    const r = importMarks(mine, exportMarks(theirs));
    expect(r.marks[J316]?.note).toBe('new');
    expect(r.marks[J317]?.bookmark).toBe(true);
    expect(r.added).toBe(2);
  });
  it('rejects other files', () => {
    expect(() => importMarks({}, '{"hello":1}')).toThrow();
  });
});
