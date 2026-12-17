import { bookName, exportMarks, fromKey, listMarks, t } from '@bible/core';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { store } from './content';
import { SWATCH, useMarks } from './marks';
import { scriptStyle } from './theme';
import { useSettings } from './settings';
import { Sheet } from './Sheet';

type Filter = 'all' | 'bookmarks' | 'highlights' | 'notes';

/** My marks: every highlight, bookmark and note, newest first. Tap one to open the verse. */
export function MarksSheet({ visible, onClose, onOpenVerse }: { visible: boolean; onClose: () => void; onOpenVerse?: () => void }) {
  const { s, set, colors } = useSettings();
  const { marks } = useMarks();
  const lang = s.uiLang;
  const [filter, setFilter] = useState<Filter>('all');
  const [texts, setTexts] = useState<Record<number, string>>({});

  const items = useMemo(
    () => listMarks(marks).filter((m) => (filter === 'all' ? true : filter === 'bookmarks' ? m.bookmark : filter === 'highlights' ? m.highlight : m.note)),
    [marks, filter],
  );

  useEffect(() => {
    if (!visible) return;
    let live = true;
    Promise.all(
      items.map(async (m) => {
        const r = fromKey(m.key);
        const vs = await store.chapter(s.version, r.book, r.chapter);
        return [m.key, vs[r.verse - 1] ?? ''] as const;
      }),
    ).then((pairs) => live && setTexts(Object.fromEntries(pairs)));
    return () => {
      live = false;
    };
  }, [visible, items, s.version]);

  const filters: [Filter, Parameters<typeof t>[1]][] = [['all', 'all'], ['bookmarks', 'bookmarks'], ['highlights', 'highlights'], ['notes', 'notes']];
  return (
    <Sheet visible={visible} title={t(lang, 'myMarks')} onClose={onClose}>
      <View style={styles.filters}>
        {filters.map(([f, k]) => (
          <Pressable
            key={f}
            onPress={() => setFilter(f)}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === f }}
            style={[styles.filter, { borderColor: filter === f ? colors.accent : colors.border, backgroundColor: filter === f ? colors.chipBg : colors.surface }]}
          >
            <Text style={{ color: colors.text, fontWeight: filter === f ? '700' : '500' }}>{t(lang, k)}</Text>
          </Pressable>
        ))}
      </View>
      {items.length === 0 && <Text style={{ color: colors.muted, fontSize: 16, lineHeight: 24, marginVertical: 12 }}>{t(lang, 'noMarks')}</Text>}
      {items.map((m) => {
        const r = fromKey(m.key);
        return (
          <Pressable
            key={m.key}
            onPress={() => {
              set({ book: r.book, chapter: r.chapter, verse: r.verse });
              onClose();
              onOpenVerse?.();
            }}
            accessibilityRole="button"
            style={[styles.item, { borderColor: colors.border }]}
          >
            <View style={styles.ref}>
              {m.highlight && <View style={[styles.dot, { backgroundColor: SWATCH[m.highlight] }]} />}
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>
                {bookName(r.book, lang)} {r.chapter}:{r.verse}
              </Text>
              {m.bookmark && <Text style={{ color: '#C98A00' }}>★</Text>}
            </View>
            {!!texts[m.key] && <Text style={[{ color: colors.text, fontSize: 16, lineHeight: 23, marginTop: 4 }, scriptStyle(texts[m.key], 16)]}>{texts[m.key]}</Text>}
            {!!m.note && <Text style={{ color: colors.muted, fontStyle: 'italic', marginTop: 4 }}>✎ {m.note}</Text>}
          </Pressable>
        );
      })}
      {Object.keys(marks).length > 0 && (
        <Pressable onPress={() => Share.share({ message: exportMarks(marks) }).catch(() => {})} style={[styles.filter, { borderColor: colors.border, alignSelf: 'flex-start', marginTop: 12 }]} accessibilityRole="button">
          <Text style={{ color: colors.text }}>⇩ {t(lang, 'exportMarks')}</Text>
        </Pressable>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  filter: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  item: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 10 },
  ref: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 12, height: 12, borderRadius: 6 },
});
