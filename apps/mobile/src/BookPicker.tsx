import { BOOKS, bookName, chapterCount, parseReference, t, type SectionKey } from '@bible/core';
import { useState } from 'react';
import { scriptStyle } from './theme';
import { KEEP_WORDS, pageMargin } from './ui';
import { FadeIn } from './motion';
import { Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSettings } from './settings';
import { Sheet } from './Sheet';

/**
 * FR-7 (any verse in <= 3 taps) and FR-8 (typed references in English or Tamil).
 * With `section` (from Home's "Jump to"), it lists just that part of the Bible: tap a book, then a chapter.
 */
export function BookPicker({
  visible,
  onClose,
  onSearch,
  onPicked,
  section,
}: {
  visible: boolean;
  onClose: () => void;
  onSearch: (q: string) => void;
  onPicked?: () => void;
  section?: { key: SectionKey; first: number; last: number } | null;
}) {
  const { s, set, colors } = useSettings();
  const [book, setBook] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState(false);
  const [gridW, setGridW] = useState(0);
  const lang = s.uiLang;
  const nl = useSettings().nameLang; // book names follow the Bible being read
  // A Tamil book name with one very long word (நியாயாதிபதிகள்) can't wrap, so that name alone gets a slightly
  // smaller size that fits its tile (two tiles a row, 12 px padding; Tamil is about 0.66 em a letter). Floor 13.
  const { width } = useWindowDimensions();
  // Under 360 wide the Tamil tiles use 15 px names and 8 px side padding.
  const tight = nl === 'ta' && width < 360;
  const tile = (Math.min(width, 720) - 2 * pageMargin(width) - 8) / 2 - (tight ? 20 : 28);
  const nameSize = (name: string) =>
    nl === 'ta' ? Math.max(13, Math.min(tight ? 15 : 16, Math.floor(tile / (0.66 * Math.max(...name.split(' ').map((w) => w.length)))))) : 16;

  // Start fresh each time it opens, not while it's closing (that made the sheet change as it slid away).
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setBook(null);
      setQuery('');
      setError(false);
    }
  }
  const close = onClose;
  const go = (b: number, c: number, v = 1) => {
    set({ book: b, chapter: c, verse: v });
    close();
    onPicked?.();
  };
  // A reference opens it; anything else becomes a word search.
  const submit = () => {
    const q = query.trim();
    if (!q) return;
    const ref = parseReference(q);
    if (ref) return go(ref.book, ref.chapter, ref.verse);
    close();
    onSearch(q);
  };

  const grid = (label: string | null, books: typeof BOOKS) => (
    <>
      {label && <Text style={[styles.section, { color: colors.muted }]}>{label}</Text>}
      <View style={styles.grid}>
        {books.map((b) => {
          const n = chapterCount(b.no);
          const current = b.no === s.book;
          return (
            <Pressable
              key={b.no}
              onPress={() => (n === 1 ? go(b.no, 1) : setBook(b.no))}
              style={({ pressed }) => [
                styles.book,
                tight && { paddingHorizontal: 8 },
                {
                  width: nl === 'ta' ? '48.5%' : '31.5%',
                  backgroundColor: current ? colors.chipBg : colors.surface,
                  borderColor: current ? colors.accent : colors.border,
                  borderWidth: current ? 2 : 1,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: current }}
              accessibilityLabel={`${b.name[nl]}, ${n === 1 ? t(lang, 'oneChapter') : t(lang, 'chaptersN', { n })}`}
            >
              <Text style={[styles.bookText, { color: colors.text, fontSize: nameSize(b.name[nl]) }, scriptStyle(b.name[nl], nameSize(b.name[nl]), false, 1.35), KEEP_WORDS]} numberOfLines={2}>
                {b.name[nl]}
              </Text>
              <Text style={[styles.bookSub, { color: colors.muted }]} numberOfLines={1}>
                {n === 1 ? t(lang, 'oneChapter') : t(lang, 'chaptersN', { n })}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );

  // Chapter tiles fill the row evenly: as many 56+ px tiles as fit, sized from the measured width.
  const cols = gridW ? Math.max(4, Math.floor((gridW + 8) / 64)) : 0;
  const cell = cols ? { width: Math.floor((gridW - 8 * (cols - 1)) / cols), height: Math.floor((gridW - 8 * (cols - 1)) / cols) } : null;

  return (
    <Sheet visible={visible} title={book ? bookName(book, nl) : section ? t(lang, section.key) : t(lang, 'chooseBook')} onClose={close}>
      {!book && section && grid(t(lang, 'booksCount', { n: section.last - section.first + 1 }), BOOKS.filter((b) => b.no >= section.first && b.no <= section.last))}
      {!book && !section && (
        <>
          <TextInput
            value={query}
            onChangeText={(q) => {
              setQuery(q);
              setError(false);
            }}
            onSubmitEditing={submit}
            placeholder={t(lang, 'goTo')}
            placeholderTextColor={colors.muted}
            returnKeyType="go"
            autoCorrect={false}
            style={[styles.input, { color: colors.text, borderColor: error ? '#C62828' : colors.border, backgroundColor: colors.surface }]}
            accessibilityLabel={t(lang, 'goTo')}
          />
          {error && <Text style={styles.error}>{t(lang, 'notFound')}</Text>}
          {grid(t(lang, 'oldTestament'), BOOKS.filter((b) => b.testament === 'OT'))}
          {grid(t(lang, 'newTestament'), BOOKS.filter((b) => b.testament === 'NT'))}
        </>
      )}
      {book && (
        <FadeIn key={book}>
          <Pressable onPress={() => setBook(null)} style={styles.back} accessibilityRole="button">
            <Text style={{ color: colors.accent, fontSize: 16, fontWeight: '600' }}>‹ {section ? t(lang, section.key) : t(lang, 'chooseBook')}</Text>
          </Pressable>
          <Text style={[styles.section, { color: colors.muted }]}>{t(lang, 'chooseChapter')}</Text>
          <View style={styles.grid} onLayout={(e) => setGridW(e.nativeEvent.layout.width)}>
            {Array.from({ length: chapterCount(book) }, (_, i) => i + 1).map((c) => (
              <Pressable key={c} onPress={() => go(book, c)} style={[styles.chapter, cell, { backgroundColor: colors.surface, borderColor: colors.border }]} accessibilityRole="button">
                <Text style={[styles.chapterText, { color: colors.text }]}>{c}</Text>
              </Pressable>
            ))}
          </View>
        </FadeIn>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 52, borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 14, fontSize: 17, marginBottom: 6 },
  error: { color: '#C62828', fontSize: 14, marginBottom: 6 },
  section: { fontSize: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 14, marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  book: { minHeight: 64, paddingVertical: 10, borderRadius: 12, paddingHorizontal: 12, justifyContent: 'center', gap: 2 },
  bookText: { fontSize: 16, fontWeight: '600' },
  bookSub: { fontSize: 13 },
  back: { minHeight: 48, justifyContent: 'center' },
  chapter: { width: 56, height: 56, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chapterText: { fontSize: 18, fontWeight: '600' },
});
