import { bookName, exportMarks, fromKey, listMarks, removeMark, t } from '@bible/core';
import { useEffect, useMemo, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, SHARE_ICON } from './ui';
import { ConfirmDialog } from './ConfirmDialog';
import { shareGuarded } from './overlay';
import { store } from './content';
import { SWATCH, useMarks } from './marks';
import { scriptStyle } from './theme';
import { useSettings } from './settings';
import { Sheet } from './Sheet';

type Filter = 'all' | 'bookmarks' | 'highlights' | 'notes';

/** My marks: every highlight, bookmark and note, newest first. Tap one to open the verse. */
export function MarksSheet({ visible, onClose, onOpenVerse }: { visible: boolean; onClose: () => void; onOpenVerse?: () => void }) {
  const { s, set, colors } = useSettings();
  const { marks, update } = useMarks();
  // Removing is permanent, so it asks first, in the app's own dialog.
  const [confirm, setConfirm] = useState<{ key: number; label: string } | null>(null);
  const remove = (key: number, label: string) => setConfirm({ key, label });

  const lang = s.uiLang;
  const nl = useSettings().nameLang; // book names follow the Bible being read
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
      {/* No filters while there is nothing to filter. */}
      {listMarks(marks).length > 0 && (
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
      )}
      {items.length === 0 && <Text style={{ color: colors.muted, fontSize: 16, lineHeight: 24, marginVertical: 12 }}>{t(lang, 'noMarks')}</Text>}
      {items.map((m) => {
        const r = fromKey(m.key);
        return (
          <View key={m.key} style={[styles.item, styles.itemRow, { borderColor: colors.border }]}>
            <Pressable
              onPress={() => {
                set({ book: r.book, chapter: r.chapter, verse: r.verse });
                onClose();
                onOpenVerse?.();
              }}
              accessibilityRole="button"
              style={{ flex: 1 }}
            >
              <View style={styles.ref}>
                {m.highlight && <View style={[styles.dot, { backgroundColor: SWATCH[m.highlight] }]} />}
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>
                  {bookName(r.book, nl)} {r.chapter}:{r.verse}
                </Text>
                {m.bookmark && <Text style={{ color: '#C98A00' }}>★</Text>}
              </View>
              {!!texts[m.key] && <Text style={[{ color: colors.text, fontSize: 16, lineHeight: 23, marginTop: 4 }, scriptStyle(texts[m.key], 16)]}>{texts[m.key]}</Text>}
              {!!m.note && <Text style={{ color: colors.muted, fontStyle: 'italic', marginTop: 4 }}>✎ {m.note}</Text>}
            </Pressable>
            <Pressable
              onPress={() => remove(m.key, `${bookName(r.book, nl)} ${r.chapter}:${r.verse}`)}
              accessibilityRole="button"
              accessibilityLabel={`${t(lang, 'removeMark')}: ${bookName(r.book, nl)} ${r.chapter}:${r.verse}`}
              style={styles.trash}
              hitSlop={4}
            >
              <Ionicons name="trash-outline" size={20} color={colors.muted} />
            </Pressable>
          </View>
        );
      })}
      {Object.keys(marks).length > 0 && (
        <View style={{ alignSelf: 'flex-start', marginTop: 16 }}>
          {/* Opens the phone's share sheet with all marks as text, so it uses the platform's share symbol. */}
          <Button label={t(lang, 'exportMarks')} icon={SHARE_ICON} onPress={() => shareGuarded({ message: exportMarks(marks) })} />
        </View>
      )}
      <ConfirmDialog
        visible={confirm !== null}
        title={t(lang, 'removeMarkTitle')}
        message={confirm ? t(lang, 'removeMarkBody', { ref: confirm.label }) : ''}
        confirmLabel={t(lang, 'removeMark')}
        cancelLabel={t(lang, 'cancelLabel')}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm) update((m) => removeMark(m, confirm.key));
          setConfirm(null);
        }}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  itemRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  trash: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginTop: -8, marginRight: -8 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  filter: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  item: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 10 },
  ref: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 12, height: 12, borderRadius: 6 },
});
