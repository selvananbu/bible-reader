import { bookName, fromKey, highlightParts, parseReference, searchPack, suggestQuery, t, type CompactPack, type SearchResult, type SearchScope } from '@bible/core';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { store } from './content';
import { Button, KEEP_WORDS } from './ui';
import { useSettings } from './settings';
import { Sheet } from './Sheet';
import { isTamil, scriptStyle, TAMIL_FONT_BOLD, type Palette } from './theme';

const PAGE = 50;
type ScopeKey = 'all' | 'OT' | 'NT';

/** FR-9: offline word search over the current version. Tap a result to open the verse. */
export function SearchSheet({ visible, initialQuery, onClose, onOpenVerse }: { visible: boolean; initialQuery: string; onClose: () => void; onOpenVerse?: () => void }) {
  const { s, set, colors } = useSettings();
  const lang = s.uiLang;
  const nl = useSettings().nameLang; // book names follow the Bible being read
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

  // Nothing found? Try again with misspelt words corrected, and say so (with a way back).
  const [strict, setStrict] = useState(false);
  const result = useMemo((): (SearchResult & { corrected?: string }) | null => {
    if (!pack || !query.trim()) return null;
    const exact = searchPack(pack, query, { scope: scope as SearchScope, limit: 2000 });
    // A Bible reference ("John 3:16", "Thimothy 5:8") is answered by its own button: no "0 verses" or spelling fix under it.
    if (!exact.total && parseReference(query.trim())) return null;
    if (exact.total || strict) return exact;
    const fixed = suggestQuery(pack, query);
    return fixed ? { ...searchPack(pack, fixed, { scope: scope as SearchScope, limit: 2000 }), corrected: fixed } : exact;
  }, [pack, query, scope, strict]);
  const ref = query.trim() ? parseReference(query) : null;

  const submit = () => {
    setStrict(false);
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
        <Button variant="primary" label={t(lang, 'search')} onPress={submit} style={{ paddingHorizontal: 16, flexShrink: 0 }} />
      </View>
      <Text style={[styles.hint, { color: colors.muted }]}>{t(lang, 'searchHint')}</Text>

      {ref && (
        <Button
          variant="tonal"
          icon="book-outline"
          label={`${bookName(ref.book, nl)} ${ref.chapter}${ref.wholeChapter ? '' : `:${ref.verse}`}`}
          onPress={() => {
            set({ book: ref.book, chapter: ref.chapter, verse: ref.verse });
            onClose();
            onOpenVerse?.();
          }}
          style={{ marginTop: 8, alignSelf: 'stretch' }}
        />
      )}

      {result && (
        <>
          {result.corrected && (
            <View style={{ marginTop: 8 }}>
              <Text style={{ color: colors.text, fontSize: 16 }}>{t(lang, 'showingFor', { q: result.corrected })}</Text>
              <Pressable onPress={() => setStrict(true)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text style={{ color: colors.accent, fontWeight: '600' }}>{t(lang, 'searchInstead', { q: query })}</Text>
              </Pressable>
            </View>
          )}
          <View style={[styles.row, { marginVertical: 8, alignItems: 'stretch' }]}>
            {scopes.map(([k, label]) => (
              <Pressable
                key={k}
                onPress={() => (setScope(k), setShown(PAGE))}
                accessibilityRole="button"
                accessibilityState={{ selected: scope === k }}
                accessibilityLabel={t(lang, label)}
                style={[styles.scope, styles.scopeCell, { borderColor: scope === k ? colors.accent : colors.border, backgroundColor: scope === k ? colors.chipBg : colors.surface }]}
              >
                {/* Always bold (the chosen one shows by its border and fill), so picking a chip never re-wraps it; a shorter
                    Tamil word on screen for the whole Bible, the full words for the screen reader. */}
                <Text style={[{ color: colors.text, fontSize: 14, textAlign: 'center', fontWeight: '700' }, KEEP_WORDS]} numberOfLines={2} maxFontSizeMultiplier={1.2}>
                  {t(lang, k === 'all' ? 'scopeAllShort' : label)}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={[styles.hint, { color: colors.muted }]} accessibilityLiveRegion="polite">
            {result.total.toLocaleString()} {t(lang, result.total === 1 ? 'resultOne' : 'results')}
          </Text>
          {result.total === 0 && <Text style={{ color: colors.text, fontSize: 16, marginTop: 8 }}>{t(lang, 'noResults')}</Text>}
          {result.hits.slice(0, shown).map((h) => (
            <Hit key={h.key} hitKey={h.key} text={h.text} ranges={h.ranges} lang={nl} colors={colors} textSize={s.textSize} onPress={open} />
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
      <Text style={[{ color: colors.text, fontSize: Math.max(15, textSize * 0.85), lineHeight: Math.max(15, textSize * 0.85) * 1.5 }, scriptStyle(text, Math.max(15, textSize * 0.85))]}>
        {highlightParts(text, ranges).map((p, i) =>
          p.match ? (
            <Text key={i} style={[{ backgroundColor: 'rgba(255,214,10,0.4)', fontWeight: '600' }, isTamil(p.text) && { fontFamily: TAMIL_FONT_BOLD, fontWeight: 'normal' }]}>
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
  input: { flex: 1, minWidth: 0, minHeight: 52, borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 14, fontSize: 17 },
  hint: { fontSize: 14, lineHeight: 20, marginTop: 6 },
  scopeCell: { flex: 1, minHeight: 52, paddingHorizontal: 4 },
  scope: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  hit: { borderWidth: 1, borderRadius: 12, padding: 12, marginTop: 8 },
});
