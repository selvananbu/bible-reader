import { BOOKS, bookName, chapterCount, parseReference, t, type SectionKey } from '@bible/core';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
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
  const lang = s.uiLang;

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
                {
                  width: lang === 'ta' ? '48.5%' : '31.5%',
                  backgroundColor: current ? colors.chipBg : colors.surface,
                  borderColor: current ? colors.accent : colors.border,
                  borderWidth: current ? 2 : 1,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: current }}
              accessibilityLabel={`${b.name[lang]}, ${n === 1 ? t(lang, 'oneChapter') : t(lang, 'chaptersN', { n })}`}
            >
              <Text style={[styles.bookText, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                {b.name[lang]}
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

  return (
    <Sheet visible={visible} title={book ? bookName(book, lang) : section ? t(lang, section.key) : t(lang, 'chooseBook')} onClose={close}>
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
        <>
          <Pressable onPress={() => setBook(null)} style={styles.back} accessibilityRole="button">
            <Text style={{ color: colors.accent, fontSize: 16, fontWeight: '600' }}>‹ {section ? t(lang, section.key) : t(lang, 'chooseBook')}</Text>
          </Pressable>
          <Text style={[styles.section, { color: colors.muted }]}>{t(lang, 'chooseChapter')}</Text>
          <View style={styles.grid}>
            {Array.from({ length: chapterCount(book) }, (_, i) => i + 1).map((c) => (
              <Pressable key={c} onPress={() => go(book, c)} style={[styles.chapter, { backgroundColor: colors.surface, borderColor: colors.border }]} accessibilityRole="button">
                <Text style={[styles.chapterText, { color: colors.text }]}>{c}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 52, borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 14, fontSize: 17, marginBottom: 6 },
  error: { color: '#C62828', fontSize: 14, marginBottom: 6 },
  section: { fontSize: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 14, marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  book: { height: 64, borderRadius: 12, paddingHorizontal: 12, justifyContent: 'center', gap: 2 },
  bookText: { fontSize: 16, fontWeight: '600' },
  bookSub: { fontSize: 12 },
  back: { minHeight: 48, justifyContent: 'center' },
  chapter: { width: 56, height: 56, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chapterText: { fontSize: 18, fontWeight: '600' },
});
