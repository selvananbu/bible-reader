import { BOOKS, bookName, chapterCount, parseReference, t } from '@bible/core';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSettings } from './settings';
import { Sheet } from './Sheet';

/** FR-7 (any verse in <= 3 taps) and FR-8 (typed references in English or Tamil). */
export function BookPicker({ visible, onClose, onSearch, onPicked }: { visible: boolean; onClose: () => void; onSearch: (q: string) => void; onPicked?: () => void }) {
  const { s, set, colors } = useSettings();
  const [book, setBook] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState(false);
  const lang = s.uiLang;

  const close = () => {
    setBook(null);
    setQuery('');
    setError(false);
    onClose();
  };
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

  const grid = (testament: 'OT' | 'NT') => (
    <>
      <Text style={[styles.section, { color: colors.muted }]}>{t(lang, testament === 'OT' ? 'oldTestament' : 'newTestament')}</Text>
      <View style={styles.grid}>
        {BOOKS.filter((b) => b.testament === testament).map((b) => (
          <Pressable
            key={b.no}
            onPress={() => (chapterCount(b.no) === 1 ? go(b.no, 1) : setBook(b.no))}
            style={[styles.book, { backgroundColor: b.no === s.book ? colors.chipBg : colors.surface, borderColor: colors.border }]}
            accessibilityRole="button"
          >
            <Text style={[styles.bookText, { color: colors.text }]} numberOfLines={2}>
              {b.name[lang]}
            </Text>
          </Pressable>
        ))}
      </View>
    </>
  );

  return (
    <Sheet visible={visible} title={book ? bookName(book, lang) : t(lang, 'chooseBook')} onClose={close}>
      {!book && (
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
          {grid('OT')}
          {grid('NT')}
        </>
      )}
      {book && (
        <>
          <Pressable onPress={() => setBook(null)} style={styles.back} accessibilityRole="button">
            <Text style={{ color: colors.accent, fontSize: 16, fontWeight: '600' }}>‹ {t(lang, 'chooseBook')}</Text>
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
  book: { width: '31.5%', minHeight: 56, borderRadius: 10, borderWidth: 1, padding: 8, justifyContent: 'center' },
  bookText: { fontSize: 15, fontWeight: '600' },
  back: { minHeight: 48, justifyContent: 'center' },
  chapter: { width: 56, height: 56, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chapterText: { fontSize: 18, fontWeight: '600' },
});
