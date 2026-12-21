import { bookName, chapterCount, t, toKey } from '@bible/core';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TAB_BAR_SPACE, useChrome } from './chrome';
import { isBundled, store } from './content';
import { Button, ButtonRow } from './ui';
import { useSettings } from './settings';
import { guard } from './overlay';
import { highlightBg, useMarks } from './marks';
import { scriptStyle, type Palette } from './theme';
import { VerseActions } from './VerseActions';
import { useNav } from './nav';
import { ThemeToggle } from './ThemeToggle';

const LOGO = require('../assets/logo.png');

export function Reader() {
  const { s, set, switchVersion, colors, scheme } = useSettings();
  const { openPanel, pending, setPending, go } = useNav();
  const pendingRef = useRef(pending);
  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);
  const [initialTool, setInitialTool] = useState<'xrefs' | 'original' | null>(null);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const chrome = useChrome();
  const [barH, setBarH] = useState(60);
  const [verses, setVerses] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[] | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  // While verses are selected the verse action bar takes the tab bar's place, and the top bar stays in view.
  const { setTabsAway, show } = chrome;
  const selecting = selected.length > 0;
  useEffect(() => {
    setTabsAway(selecting);
    if (selecting) show();
  }, [selecting, setTabsAway, show]);
  useEffect(() => () => setTabsAway(false), [setTabsAway]);
  const { marks } = useMarks();
  const toggleVerse = (n: number) => setSelected((cur) => (cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n].sort((a, b) => a - b)));
  const list = useRef<FlatList<number>>(null);
  // Tamil (and other non-bundled) Bibles download the first time they're opened.
  const [failed, setFailed] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const topVerse = useRef(s.verse); // verse at the top of the screen, kept across version switches
  const versions = store.versions();
  const current = versions.find((v) => v.id === s.version) ?? versions[0];
  const other = s.compareWith ? versions.find((v) => v.id === s.compareWith) : undefined;
  const sideBySide = !!other && width >= 768;

  // Opening the reader once means "Continue reading" replaces "Start reading" on Home.
  useEffect(() => {
    if (!s.started) set({ started: true });
  }, [s.started, set]);

  // When the reference changes from outside (search, a link, Home), jump to its verse and briefly
  // light it up so the reader sees exactly where they landed. Opening the reader on a verse does the same.
  // (Chapter starts and our own "where you are" saves don't flash: those land on verse 1 or where you already are.)
  const wantFlash = useRef(s.verse > 1 ? { verse: s.verse, at: `${s.book}:${s.chapter}` } : null);
  const loadedAt = useRef('');
  const [jump, setJump] = useState(0);
  const [flash, setFlash] = useState<{ verse: number; id: number } | null>(null);
  useEffect(() => {
    if (s.verse !== topVerse.current) {
      if (s.verse > 1) wantFlash.current = { verse: s.verse, at: `${s.book}:${s.chapter}` };
      setJump((n) => n + 1);
      // A jump from elsewhere (My marks, search) starts with nothing selected; a study tool from Home selects its own verse.
      if (!pendingRef.current) setSelected([]);
    }
    topVerse.current = s.verse;
  }, [s.book, s.chapter, s.verse]);

  const otherId = other?.id;
  const settled = useRef(false); // true once the remembered verse has landed at the top
  const seenFirst = useRef(0); // first visible verse, tracked even while not settled
  useEffect(() => {
    let live = true;
    // Rows are about to change height (e.g. a compared Tamil text arriving): stop trusting "visible verse" reports,
    // including the last one, which describes the old layout.
    settled.current = false;
    seenFirst.current = 0;
    Promise.all([store.chapter(current.id, s.book, s.chapter), otherId ? store.chapter(otherId, s.book, s.chapter) : Promise.resolve(null)]).then(([a, b]) => {
      if (!live) return;
      loadedAt.current = `${s.book}:${s.chapter}`;
      setVerses(a);
      setCompare(b);
      setFailed(null);
    }).catch(() => live && setFailed(current.id));
    return () => {
      live = false;
    };
  }, [current.id, otherId, s.book, s.chapter, retry]);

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
  //
  // The reader always wins: the moment they touch or scroll the list, landing stops (no snapping back),
  // and the verse highlight still plays, because it is drawn on the verse and doesn't depend on the scroll.
  const landing = useRef<{ cancel: () => void } | null>(null);
  const lastGo = useRef(0); // when we last scrolled the list ourselves
  const lastVisible = useRef(0); // last visible verse (the end of a chapter can't scroll to the top)
  useEffect(() => {
    if (!verses.length) return;
    settled.current = false;
    const target = Math.max(1, Math.min(verses.length, topVerse.current));
    const timers: ReturnType<typeof setTimeout>[] = [];
    const go = () => {
      lastGo.current = Date.now();
      list.current?.scrollToIndex({ index: target - 1, animated: false, viewPosition: 0 });
    };
    const flashNow = () => {
      const want = wantFlash.current;
      // only once the chapter it belongs to is the one on screen
      if (want && want.at === loadedAt.current && want.verse <= verses.length) {
        setFlash({ verse: want.verse, id: Date.now() });
        wantFlash.current = null;
      }
    };
    const finish = () => {
      timers.forEach(clearTimeout);
      settled.current = true;
      landing.current = null;
      flashNow();
    };
    // Landed when the verse is at the top, or is on screen with the chapter's end showing (it can't go higher).
    const landed = () => seenFirst.current === target || (seenFirst.current > 0 && seenFirst.current <= target && lastVisible.current >= verses.length);
    // Rows are measured as they render, so try a few times; check after each try (about 1.5 s at most).
    let tries = 0;
    const attempt = () => {
      if (landed() || tries >= 6) return finish();
      tries += 1;
      go();
      timers.push(setTimeout(attempt, tries === 1 ? 150 : 220));
    };
    go();
    timers.push(setTimeout(attempt, 120));
    landing.current = { cancel: finish };
    return () => {
      timers.forEach(clearTimeout);
      landing.current = null;
    };
  }, [verses, compare, jump]);
  // A scroll we didn't start (finger, wheel, keyboard) means the reader has taken over.
  const userScrolled = useCallback(() => landing.current?.cancel(), []);

  // Remember the verse at the top of the screen (debounced) for "Continue reading".
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const onViewable = useCallback(
    ({ viewableItems }: { viewableItems: { item: number; isViewable: boolean }[] }) => {
      const visible = viewableItems.filter((v) => v.isViewable);
      const first = visible[0];
      if (first?.item) seenFirst.current = first.item;
      if (visible.length) lastVisible.current = visible[visible.length - 1]!.item;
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
          <Text
            style={[{ color: muted || str === '↑' ? colors.muted : colors.text, fontSize: s.textSize, lineHeight: s.textSize * 1.6, writingDirection: 'ltr', textAlign: 'left' }, scriptStyle(str, s.textSize)]}
            accessibilityLabel={str === '↑' ? t(s.uiLang, 'joinedVerse') : undefined}
          >
            {str}
          </Text>
        ) : (
          <Text style={{ color: colors.muted, fontSize: s.textSize * 0.8, fontStyle: 'italic' }}>—</Text>
        );
      const mark = marks[toKey({ book: s.book, chapter: s.chapter, verse: n })];
      const isSel = selected.includes(n);
      return (
        <Pressable
          onPress={guard(() => {
            // Reading mode: the first tap brings the bars back (like an e-reader); the next one selects.
            if (chrome.isHidden() && !selected.length) return chrome.show();
            toggleVerse(n);
          })}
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
          {flash?.verse === n && <VerseFlash key={flash.id} color={colors.accent} />}
        </Pressable>
      );
    },
    [verses, compare, colors, s.textSize, s.uiLang, other, sideBySide, marks, selected, scheme, s.book, s.chapter, flash, chrome],
  );


  return (
    <View style={[styles.root, { backgroundColor: colors.bg, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      {/* Reading mode: the top bar and the page move up together as you read (no overlay, so the verse
          tracking stays exact); the area under the status bar stays covered so text never runs under the clock. */}
      <Animated.View
        style={[
          styles.page,
          { top: insets.top, bottom: -barH, transform: [{ translateY: chrome.hidden.interpolate({ inputRange: [0, 1], outputRange: [0, -barH] }) }] },
        ]}
      >
      <View onLayout={(e) => setBarH(Math.round(e.nativeEvent.layout.height))} style={[styles.header, { borderBottomColor: colors.border, backgroundColor: colors.bg }]}>
        {width >= 380 && (
          <Pressable onPress={guard(() => go('home'))} style={styles.logoBtn} accessibilityRole="button" accessibilityLabel={t(s.uiLang, 'home')}>
            <Image source={LOGO} style={styles.logo} accessibilityIgnoresInvertColors />
          </Pressable>
        )}
        <Chip colors={colors} label={`${bookName(s.book, s.uiLang)} ${s.chapter}`} onPress={guard(() => openPanel('books'))} a11y={t(s.uiLang, 'chooseBook')} />
        <Chip
          colors={colors}
          label={other ? `${current.abbrev} + ${other.abbrev} ▾` : `${current.abbrev} ▾`}
          onPress={guard(() => openPanel('versions'))}
          onLongPress={guard(toggleLast)}
          a11y={t(s.uiLang, 'versions')}
        />
        <View style={{ flex: 1 }} />
        <ThemeToggle style={styles.icon} />
        <Pressable onPress={guard(() => openPanel('settings'))} style={styles.icon} accessibilityRole="button" accessibilityLabel={t(s.uiLang, 'settings')}>
          <Text style={{ fontSize: 22, color: colors.text }}>Aa</Text>
        </Pressable>
      </View>

      {failed === current.id && (
        <View style={styles.notice}>
          <Text style={{ color: colors.text, fontSize: 17, textAlign: 'center' }}>{t(s.uiLang, 'downloadFailed', { v: current.abbrev })}</Text>
          <Button variant="primary" icon="refresh" label={t(s.uiLang, 'tryAgain')} onPress={guard(() => setRetry((n) => n + 1))} />
        </View>
      )}
      {failed !== current.id && !isBundled(current.id) && !verses.length && (
        <View style={styles.notice}>
          <ActivityIndicator color={colors.accent} />
          <Text style={{ color: colors.muted, fontSize: 16, textAlign: 'center' }}>{t(s.uiLang, 'downloading', { v: current.abbrev })}</Text>
        </View>
      )}
      <FlatList
        // A new list for each version / comparison: row heights change completely, and a reused list keeps
        // stale row positions, so jumping back to the verse would land several verses early.
        key={`${current.id}:${otherId ?? ''}`}
        ref={list}
        data={verses.map((_, i) => i + 1)}
        keyExtractor={(n) => String(n)}
        renderItem={renderVerse}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
        onScrollToIndexFailed={({ index, highestMeasuredFrameIndex, averageItemLength }) => {
          // The row isn't measured yet. Step to the furthest measured row (which renders the next ones), or
          // estimate if none are; then try the target again. Row heights change while comparing, so estimates alone drift.
          if (landing.current === null) return; // the reader has taken over: don't pull them back
          lastGo.current = Date.now();
          if (highestMeasuredFrameIndex > 0 && highestMeasuredFrameIndex < index) list.current?.scrollToIndex({ index: highestMeasuredFrameIndex, animated: false, viewPosition: 0 });
          else list.current?.scrollToOffset({ offset: averageItemLength * index, animated: false });
          setTimeout(() => {
            if (landing.current === null) return;
            lastGo.current = Date.now();
            list.current?.scrollToIndex({ index, animated: false, viewPosition: 0 });
          }, 60);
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
        onScrollBeginDrag={userScrolled}
        onScroll={(e) => {
          // Our own jumps report a scroll right away; anything else while landing is the reader.
          if (!settled.current && Date.now() - lastGo.current > 120) userScrolled();
          chrome.onScroll(e, !settled.current);
        }}
        scrollEventThrottle={16}
        contentContainerStyle={[styles.content, { maxWidth: sideBySide ? 1200 : 760, paddingBottom: (selected.length ? 220 : TAB_BAR_SPACE) + insets.bottom + barH }]}
        ListFooterComponent={
          <ButtonRow style={styles.nav}>
            {/* No "Previous" on Genesis 1 or "Next" on Revelation 22: there is nowhere to go. */}
            {s.book === 1 && s.chapter === 1 ? <View style={{ flex: 1 }} /> : <Button label={t(s.uiLang, 'previous')} icon="chevron-back" onPress={guard(() => step(-1))} />}
            {s.book === 66 && s.chapter === chapterCount(66) ? <View style={{ flex: 1 }} /> : <Button label={t(s.uiLang, 'next')} iconRight="chevron-forward" onPress={guard(() => step(1))} />}
          </ButtonRow>
        }
      />
      </Animated.View>
      <View pointerEvents="none" style={[styles.statusCover, { height: insets.top, backgroundColor: colors.bg }]} />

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
    </View>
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

/**
 * A short glow on the verse you landed on: fades in, holds a moment, fades out (about 1.5 s), with a
 * coloured bar at its edge. With Reduce Motion on, it appears and disappears without animating.
 */
function VerseFlash({ color }: { color: string }) {
  const [glow] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let off: ReturnType<typeof setTimeout> | undefined;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (reduce) {
          glow.setValue(1);
          off = setTimeout(() => glow.setValue(0), 1200);
          return;
        }
        Animated.sequence([
          Animated.timing(glow, { toValue: 1, duration: 220, useNativeDriver: true }),
          Animated.delay(650),
          Animated.timing(glow, { toValue: 0, duration: 650, useNativeDriver: true }),
        ]).start();
      });
    return () => clearTimeout(off);
  }, [glow]);
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.flash, { opacity: glow }]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: color, opacity: 0.16, borderRadius: 8 }]} />
      <View style={[styles.flashBar, { backgroundColor: color }]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  notice: { padding: 24, gap: 14, alignItems: 'center' },
  flash: { borderRadius: 8, overflow: 'hidden' },
  flashBar: { position: 'absolute', left: 0, top: 4, bottom: 4, width: 4, borderRadius: 2 },
  root: { flex: 1 },
  page: { position: 'absolute', left: 0, right: 0 },
  statusCover: { position: 'absolute', top: 0, left: 0, right: 0 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, justifyContent: 'center', maxWidth: 220 },
  chipText: { fontSize: 17, fontWeight: '700' },
  logoBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -4 },
  logo: { width: 30, height: 30, borderRadius: 8 },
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
