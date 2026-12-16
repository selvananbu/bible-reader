import { bookName, fromKey, highlightParts, searchPack, t, type CompactPack, type SearchResult, type SearchScope } from '@bible/core';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { store } from './content';
import { useSettings } from './settings';
import { Sheet } from './Sheet';
import type { Palette } from './theme';

const PAGE = 50;
type ScopeKey = 'all' | 'OT' | 'NT';

/** FR-9: offline word search over the current version. Tap a result to open the verse. */
export function SearchSheet({ visible, initialQuery, onClose, onOpenVerse }: { visible: boolean; initialQuery: string; onClose: () => void; onOpenVerse?: () => void }) {
  const { s, set, colors } = useSettings();
  const lang = s.uiLang;
  const [input, setInput] = useState(initialQuery);
  const [query, setQuery] = useState(initialQuery);
  const [scope, setScope] = useState<ScopeKey>('all');
  const [pack, setPack] = useState<CompactPack | null>(null);
  const [shown, setShown] = useState(PAGE);

  // A new query from outside (the picker's box) replaces the current one when the sheet opens.
  const [seen, setSeen] = useState(initialQuery);
  if (visible && initialQuery !== seen) {
    setSeen(initialQuery);
    setInput(initialQuery);
    setQuery(initialQuery);
    setScope('all');
    setShown(PAGE);
  }

  useEffect(() => {
    if (!visible) return;
    let live = true;
    store.pack(s.version).then((p) => live && setPack(p));
    return () => {
      live = false;
    };
  }, [visible, s.version]);

  const result: SearchResult | null = useMemo(
    () => (pack && query.trim() ? searchPack(pack, query, { scope: scope as SearchScope, limit: 2000 }) : null),
    [pack, query, scope],
  );

  const submit = () => {
    setQuery(input);
    setShown(PAGE);
  };
  const open = (key: number) => {
    const r = fromKey(key);
    set({ book: r.book, chapter: r.chapter, verse: r.verse });
    onClose();
    onOpenVerse?.();
  };

  const scopes: [ScopeKey, Parameters<typeof t>[1]][] = [['all', 'scopeAll'], ['OT', 'oldTestament'], ['NT', 'newTestament']];
  return (
    <Sheet visible={visible} title={t(lang, 'search')} onClose={onClose}>
      <View style={styles.row}>
        <TextInput
          value={input}
          onChangeText={setInput}
          onSubmitEditing={submit}
          placeholder={t(lang, 'searchPlaceholder')}
          placeholderTextColor={colors.muted}
          returnKeyType="search"
          autoCorrect={false}
          autoFocus={!initialQuery}
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
          accessibilityLabel={t(lang, 'search')}
        />
        <Pressable onPress={submit} style={[styles.go, { backgroundColor: colors.chipBg }]} accessibilityRole="button" accessibilityLabel={t(lang, 'search')}>
          <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>{t(lang, 'search')}</Text>
        </Pressable>
      </View>
      <Text style={[styles.hint, { color: colors.muted }]}>{t(lang, 'searchHint')}</Text>

      {result && (
        <>
          <View style={[styles.row, { flexWrap: 'wrap', marginVertical: 8 }]}>
            {scopes.map(([k, label]) => (
              <Pressable
                key={k}
                onPress={() => (setScope(k), setShown(PAGE))}
                accessibilityRole="button"
                accessibilityState={{ selected: scope === k }}
                style={[styles.scope, { borderColor: scope === k ? colors.accent : colors.border, backgroundColor: scope === k ? colors.chipBg : colors.surface }]}
              >
                <Text style={{ color: colors.text, fontWeight: scope === k ? '700' : '500' }}>{t(lang, label)}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={[styles.hint, { color: colors.muted }]} accessibilityLiveRegion="polite">
            {result.total.toLocaleString()} {t(lang, result.total === 1 ? 'resultOne' : 'results')}
          </Text>
          {result.total === 0 && <Text style={{ color: colors.text, fontSize: 16, marginTop: 8 }}>{t(lang, 'noResults')}</Text>}
          {result.hits.slice(0, shown).map((h) => (
            <Hit key={h.key} hitKey={h.key} text={h.text} ranges={h.ranges} lang={lang} colors={colors} textSize={s.textSize} onPress={open} />
          ))}
          {result.hits.length > shown && (
            <Pressable onPress={() => setShown((n) => n + PAGE)} style={[styles.scope, { borderColor: colors.border, alignSelf: 'flex-start', marginTop: 4 }]} accessibilityRole="button">
              <Text style={{ color: colors.accent, fontWeight: '600' }}>{t(lang, 'showMore')}</Text>
            </Pressable>
          )}
        </>
      )}
    </Sheet>
  );
}

function Hit(props: { hitKey: number; text: string; ranges: [number, number][]; lang: 'en' | 'ta'; colors: Palette; textSize: number; onPress: (k: number) => void }) {
  const { hitKey, text, ranges, lang, colors, textSize, onPress } = props;
  const r = fromKey(hitKey);
  return (
    <Pressable onPress={() => onPress(hitKey)} accessibilityRole="button" style={[styles.hit, { borderColor: colors.border }]}>
      <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 15, marginBottom: 4 }}>
        {bookName(r.book, lang)} {r.chapter}:{r.verse}
      </Text>
      <Text style={{ color: colors.text, fontSize: Math.max(15, textSize * 0.85), lineHeight: Math.max(15, textSize * 0.85) * 1.5 }}>
        {highlightParts(text, ranges).map((p, i) =>
          p.match ? (
            <Text key={i} style={{ backgroundColor: 'rgba(255,214,10,0.4)', fontWeight: '600' }}>
              {p.text}
            </Text>
          ) : (
            p.text
          ),
        )}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, minHeight: 52, borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 14, fontSize: 17 },
  go: { minHeight: 52, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  hint: { fontSize: 14, lineHeight: 20, marginTop: 6 },
  scope: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  hit: { borderWidth: 1, borderRadius: 12, padding: 12, marginTop: 8 },
});
