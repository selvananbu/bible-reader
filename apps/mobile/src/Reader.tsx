import { bookName, chapterCount, t, toKey } from '@bible/core';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { store } from './content';
import { Button, ButtonRow } from './ui';
import { useSettings } from './settings';
import { highlightBg, useMarks } from './marks';
import type { Palette } from './theme';
import { VerseActions } from './VerseActions';
import { useNav } from './nav';

export function Reader() {
  const { s, set, switchVersion, colors, scheme } = useSettings();
  const { openPanel, pending, setPending } = useNav();
  const [initialTool, setInitialTool] = useState<'xrefs' | 'original' | null>(null);
  const { width } = useWindowDimensions();
  const [verses, setVerses] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[] | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const { marks } = useMarks();
  const toggleVerse = (n: number) => setSelected((cur) => (cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n].sort((a, b) => a - b)));
  const list = useRef<FlatList<number>>(null);
  const topVerse = useRef(s.verse); // verse at the top of the screen, kept across version switches
  const versions = store.versions();
  const current = versions.find((v) => v.id === s.version) ?? versions[0];
  const other = s.compareWith ? versions.find((v) => v.id === s.compareWith) : undefined;
  const sideBySide = !!other && width >= 768;

  // Opening the reader once means "Continue reading" replaces "Start reading" on Home.
  useEffect(() => {
    if (!s.started) set({ started: true });
  }, [s.started, set]);

  // When the reference changes from outside (picker, notification), jump to its verse.
  useEffect(() => {
    topVerse.current = s.verse;
  }, [s.book, s.chapter, s.verse]);

  const otherId = other?.id;
  useEffect(() => {
    let live = true;
    Promise.all([store.chapter(current.id, s.book, s.chapter), otherId ? store.chapter(otherId, s.book, s.chapter) : Promise.resolve(null)]).then(([a, b]) => {
      if (!live) return;
      setVerses(a);
      setCompare(b);
    });
    return () => {
      live = false;
    };
  }, [current.id, otherId, s.book, s.chapter]);

  // Clear the selection when the chapter or version changes (reset during render, as React recommends).
  const chapterId = `${current.id}:${s.book}:${s.chapter}`;
  const [selFor, setSelFor] = useState(chapterId);
  if (selFor !== chapterId) {
    setSelFor(chapterId);
    setSelected([]);
  }

  // After the chapter's verses render, bring the remembered verse to the top (FR-5: same verse after a switch).
  // Until that jump has landed, the list's "visible verse" reports must not overwrite the target
  // (otherwise opening at the top would save verse 1 and cancel the jump).
  const settled = useRef(false);
  useEffect(() => {
    if (!verses.length) return;
    settled.current = false;
    const index = Math.max(0, Math.min(verses.length - 1, topVerse.current - 1));
    const go = () => list.current?.scrollToIndex({ index, animated: false, viewPosition: 0 });
    // Rows are measured as they render, so try again shortly after in case the first attempt was early.
    const ids = [0, 120, 350].map((ms) => setTimeout(go, ms));
    const done = setTimeout(() => (settled.current = true), 600);
    return () => [...ids, done].forEach(clearTimeout);
  }, [verses, compare]);

  // Remember the verse at the top of the screen (debounced) for "Continue reading".
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const onViewable = useCallback(
    ({ viewableItems }: { viewableItems: { item: number; isViewable: boolean }[] }) => {
      const first = viewableItems.find((v) => v.isViewable);
      if (!first?.item || !settled.current) return;
      topVerse.current = first.item;
      clearTimeout(saveTimer.current);
      const verse = first.item;
      saveTimer.current = setTimeout(() => set({ verse }), 800);
    },
    [set],
  );
  useEffect(() => () => clearTimeout(saveTimer.current), []);

  // A study tool asked for from Home: select its verse and open the tool once the chapter is shown.
  // (Adjusted during render, as React recommends; the shared request is cleared after.)
  const [consumed, setConsumed] = useState<typeof pending>(null);
  if (pending && verses.length && consumed !== pending) {
    setConsumed(pending);
    setSelected([pending.verse]);
    setInitialTool(pending.tool);
  }
  useEffect(() => {
    if (consumed && pending === consumed) setPending(null);
  }, [consumed, pending, setPending]);

  const step = (dir: 1 | -1) => {
    let book = s.book;
    let chapter = s.chapter + dir;
    if (chapter < 1) {
      if (book === 1) return;
      book -= 1;
      chapter = chapterCount(book);
    } else if (chapter > chapterCount(book)) {
      if (book === 66) return;
      book += 1;
      chapter = 1;
    }
    set({ book, chapter, verse: 1 });
  };

  const toggleLast = () => {
    if (s.previousVersion && versions.some((v) => v.id === s.previousVersion)) switchVersion(s.previousVersion);
  };

  const renderVerse = useCallback(
    ({ item: n }: { item: number }) => {
      const text = verses[n - 1];
      const alt = compare?.[n - 1];
      const body = (str: string | undefined, muted = false) =>
        str ? (
          <Text style={{ color: muted ? colors.muted : colors.text, fontSize: s.textSize, lineHeight: s.textSize * 1.6 }}>{str}</Text>
        ) : (
          <Text style={{ color: colors.muted, fontSize: s.textSize * 0.8, fontStyle: 'italic' }}>—</Text>
        );
      const mark = marks[toKey({ book: s.book, chapter: s.chapter, verse: n })];
      const isSel = selected.includes(n);
      return (
        <Pressable
          onPress={() => toggleVerse(n)}
          accessibilityRole="button"
          accessibilityState={{ selected: isSel }}
          accessibilityLabel={`${n}. ${text ?? ''}`}
          style={[
            styles.verse,
            sideBySide && styles.verseRow,
            mark?.highlight && { backgroundColor: highlightBg(mark.highlight, scheme) },
            isSel && { backgroundColor: mark?.highlight ? highlightBg(mark.highlight, scheme) : colors.chipBg, borderBottomColor: colors.accent, borderBottomWidth: 2 },
          ]}
        >
          <Text style={[styles.no, { color: colors.verseNo, fontSize: s.textSize * 0.7 }]}>
            {n}
            {mark?.bookmark ? <Text style={{ color: '#C98A00' }}> ★</Text> : null}
          </Text>
          <View style={{ flex: 1 }}>
            {body(text)}
            {!!mark?.note && <Text style={{ color: colors.muted, fontStyle: 'italic', fontSize: s.textSize * 0.75, marginTop: 4 }}>✎ {mark.note}</Text>}
            {other && !sideBySide && (
              <View style={[styles.altStack, { borderLeftColor: colors.border }]}>
                <Text style={[styles.altLabel, { color: colors.muted }]}>{other.abbrev}</Text>
                {body(alt ?? undefined, true)}
              </View>
            )}
          </View>
          {other && sideBySide && <View style={styles.altSide}>{body(alt ?? undefined)}</View>}
        </Pressable>
      );
    },
    [verses, compare, colors, s.textSize, other, sideBySide, marks, selected, scheme, s.book, s.chapter],
  );


  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]} edges={['top', 'left', 'right']}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Chip colors={colors} label={`${bookName(s.book, s.uiLang)} ${s.chapter}`} onPress={() => openPanel('books')} a11y={t(s.uiLang, 'chooseBook')} />
        <Chip
          colors={colors}
          label={other ? `${current.abbrev} + ${other.abbrev} ▾` : `${current.abbrev} ▾`}
          onPress={() => openPanel('versions')}
          onLongPress={toggleLast}
          a11y={t(s.uiLang, 'versions')}
        />
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => openPanel('settings')} style={styles.icon} accessibilityRole="button" accessibilityLabel={t(s.uiLang, 'settings')}>
          <Text style={{ fontSize: 22, color: colors.text }}>Aa</Text>
        </Pressable>
      </View>

      <FlatList
        ref={list}
        data={verses.map((_, i) => i + 1)}
        keyExtractor={(n) => String(n)}
        renderItem={renderVerse}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
        onScrollToIndexFailed={({ index, averageItemLength }) => {
          // The row isn't measured yet: jump close to it first, then land on it exactly.
          list.current?.scrollToOffset({ offset: averageItemLength * index, animated: false });
          setTimeout(() => list.current?.scrollToIndex({ index, animated: false, viewPosition: 0 }), 80);
        }}
        ListHeaderComponent={
          sideBySide && other ? (
            <View style={[styles.verse, styles.verseRow, { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth, paddingBottom: 8 }]}>
              <View style={styles.no} />
              <Text style={[styles.colLabel, { color: colors.muted }]}>{current.name}</Text>
              <Text style={[styles.colLabel, { color: colors.muted }]}>{other.name}</Text>
            </View>
          ) : undefined
        }
        contentContainerStyle={[styles.content, { maxWidth: sideBySide ? 1200 : 760, paddingBottom: selected.length ? 200 : 16 }]}
        ListFooterComponent={
          <ButtonRow style={styles.nav}>
            <Button label={t(s.uiLang, 'previous')} icon="chevron-back" onPress={() => step(-1)} />
            <Button label={t(s.uiLang, 'next')} iconRight="chevron-forward" onPress={() => step(1)} />
          </ButtonRow>
        }
      />

      {selected.length > 0 && (
        <VerseActions
          book={s.book}
          chapter={s.chapter}
          selected={selected}
          verses={verses}
          version={current}
          initialTool={initialTool}
          onClear={() => {
            setSelected([]);
            setInitialTool(null);
          }}
        />
      )}
    </SafeAreaView>
  );
}

function Chip({ label, onPress, onLongPress, a11y, colors }: { label: string; onPress: () => void; onLongPress?: () => void; a11y: string; colors: Palette }) {
  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} style={[styles.chip, { backgroundColor: colors.chipBg }]} accessibilityRole="button" accessibilityLabel={a11y}>
      <Text style={[styles.chipText, { color: colors.text }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, justifyContent: 'center', maxWidth: 220 },
  chipText: { fontSize: 17, fontWeight: '700' },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  colLabel: { flex: 1, fontSize: 13, fontWeight: '600' },
  content: { paddingHorizontal: 20, paddingVertical: 16, width: '100%', alignSelf: 'center' },
  verse: { flexDirection: 'row', marginBottom: 6, paddingVertical: 4, paddingHorizontal: 6, marginHorizontal: -6, borderRadius: 8 },
  verseRow: { gap: 24 },
  no: { width: 32, fontWeight: '700', paddingTop: 4 },
  altSide: { flex: 1 },
  altStack: { marginTop: 6, paddingLeft: 10, borderLeftWidth: 3 },
  altLabel: { fontSize: 12, fontWeight: '700' },
  nav: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 24, marginBottom: 48 },
});
