import { addRecent, popularRows, suggest, t, type Suggestion } from '@bible/core';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, FlatList, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { overlayClosed, overlayOpened } from './overlay';
import { usePresence } from './motion';
import { KEEP_WORDS } from './ui';
import { useSettings } from './settings';
import { isTamil, scriptStyle, TAMIL_FONT } from './theme';

type Row = Suggestion | { kind: 'recent'; q: string; label: string };
// No browser focus box in the web preview: the round field around the input already shows focus.
const NO_OUTLINE = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;
const ICON: Record<Row['kind'], keyof typeof Ionicons.glyphMap> = { recent: 'time-outline', ref: 'book-outline', book: 'book-outline', search: 'search-outline' };

/**
 * The search, opened from the Search tab or the header's magnifier instead of always on screen: a box across the
 * top, the screen dimmed behind, and suggestions (recent searches or popular passages first; then the reference,
 * matching books and a word search). Tapping the dimmed screen only closes it.
 */
export function SearchOverlay({ visible, onClose, onRead, onSearch }: {
  visible: boolean;
  onClose: () => void;
  onRead: (book: number, chapter: number, verse: number) => void;
  onSearch: (q: string) => void;
}) {
  const { s, set, colors } = useSettings();
  const lang = s.uiLang;
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setQ('');
  }
  useEffect(() => {
    if (!visible) return;
    overlayOpened();
    const id = setTimeout(() => input.current?.focus(), 80);
    return () => (clearTimeout(id), overlayClosed());
  }, [visible]);

  // Drops down from the top with the app's motion, and lifts away before closing (motion.tsx).
  const { mounted, progress } = usePresence(visible);
  const recent = s.recentSearches ?? [];
  const rows: Row[] = q.trim()
    ? suggest(q, lang)
    : recent.length
      ? recent.map((r) => ({ kind: 'recent' as const, q: r, label: r }))
      : popularRows(lang);

  const rowLabel = (row: Row) => (row.kind === 'search' ? t(lang, 'searchFor', { q: row.q }) : row.label);
  const choose = (row: Row): void => {
    if (row.kind === 'recent') {
      const first = suggest(row.q, lang)[0];
      return choose(first?.kind === 'ref' ? first : { kind: 'search', q: row.q, label: row.q });
    }
    set({ recentSearches: addRecent(recent, row.kind === 'search' ? row.q : row.label) });
    onClose();
    if (row.kind === 'ref') onRead(row.book, row.chapter, row.verse);
    else if (row.kind === 'book') onRead(row.book, 1, 1);
    else onSearch(row.q);
  };

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityRole="button" accessibilityLabel={t(lang, 'closeSearch')} />
      </Animated.View>
      <Animated.View
        style={[
          styles.panel,
          { backgroundColor: colors.bg, paddingTop: insets.top + 8 },
          { opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }] },
        ]}
      >
        <View style={[styles.bar, { borderBottomColor: colors.border }]}>
          <Pressable onPress={onClose} style={styles.round} accessibilityRole="button" accessibilityLabel={t(lang, 'closeSearch')} hitSlop={4}>
            <Ionicons name="chevron-back" size={26} color={colors.text} />
          </Pressable>
          <View style={[styles.field, { borderColor: colors.accent }]}>
            <Ionicons name="search-outline" size={20} color={colors.muted} />
            <TextInput
              ref={input}
              value={q}
              onChangeText={setQ}
              onSubmitEditing={() => rows[0] && choose(rows[0])}
              placeholder={t(lang, 'goTo')}
              placeholderTextColor={colors.muted}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
              style={[styles.input, NO_OUTLINE, { color: colors.text }, isTamil(q || t(lang, 'goTo')) && { fontFamily: TAMIL_FONT }]}
              accessibilityLabel={t(lang, 'openSearch')}
            />
            {q.length > 0 && (
              <Pressable onPress={() => (setQ(''), input.current?.focus())} style={styles.round} accessibilityRole="button" accessibilityLabel={t(lang, 'clearRecent')}>
                <Ionicons name="close" size={22} color={colors.muted} />
              </Pressable>
            )}
          </View>
        </View>
        {!q.trim() && (
          <View style={styles.head}>
            <Text style={[styles.headText, { color: colors.muted }]}>{t(lang, recent.length ? 'recentSearches' : 'popularPassages')}</Text>
            {recent.length > 0 && (
              <Pressable onPress={() => set({ recentSearches: [] })} style={styles.headBtn} accessibilityRole="button">
                <Text style={{ color: colors.accent, fontSize: 16, fontWeight: '600' }}>{t(lang, 'clearRecent')}</Text>
              </Pressable>
            )}
          </View>
        )}
        <FlatList
          data={rows}
          keyboardShouldPersistTaps="handled"
          keyExtractor={(r) => `${r.kind}-${r.label}`}
          style={{ maxHeight: 420 }}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => choose(item)}
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.chipBg }]}
              accessibilityRole="button"
            >
              <Ionicons name={ICON[item.kind]} size={22} color={colors.muted} />
              <Text style={[styles.rowText, { color: colors.text }, scriptStyle(rowLabel(item), 17), KEEP_WORDS]} numberOfLines={2}>
                {rowLabel(item)}
              </Text>
            </Pressable>
          )}
        />
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)' },
  panel: { borderBottomLeftRadius: 18, borderBottomRightRadius: 18, paddingBottom: 8, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 12 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  round: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  field: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 50, borderWidth: 1.5, borderRadius: 25, paddingLeft: 14 },
  input: { flex: 1, minWidth: 0, fontSize: 18, minHeight: 46 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 20, paddingRight: 8, minHeight: 44 },
  headText: { fontSize: 14, fontWeight: '700' },
  headBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52, paddingHorizontal: 20 },
  rowText: { flex: 1, fontSize: 17 },
});
