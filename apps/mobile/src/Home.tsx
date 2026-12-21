import {
  BOOKS, bookName, dailyVerseKey, formatShare, formatToday, fromKey, greetingKey, listMarks, needsNotice, parseReference, SECTIONS, t,
  type SectionKey,
} from '@bible/core';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ComponentProps } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, Image } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { isBundled, store } from './content';
import { passageUrl } from './remote';
import { guard, shareGuarded } from './overlay';
import { Button } from './ui';
import { SWATCH, useMarks } from './marks';
import { useNav } from './nav';
import { BookPicker } from './BookPicker';
import { useSettings } from './settings';
import { TAB_BAR_SPACE, useChrome } from './chrome';
import { scriptStyle, type Palette } from './theme';
import { SINGLE_LANGUAGE } from './variant';
import { ThemeToggle } from './ThemeToggle';

const LOGO = require('../assets/logo.png');

// Verse of the day card: soft tones that follow the time of day (warm morning, clear afternoon, calm evening).
type IconName = ComponentProps<typeof Ionicons>['name'];
type Hero = { bg: string; text: string; accent: string };
const HERO: Record<'light' | 'dark', Record<'greetMorning' | 'greetAfternoon' | 'greetEvening', Hero>> = {
  light: {
    greetMorning: { bg: '#FBF1E6', text: '#3A2A1C', accent: '#9C4A12' },
    greetAfternoon: { bg: '#EAF2FC', text: '#17304F', accent: '#1F5FBF' },
    greetEvening: { bg: '#EEEBF8', text: '#28224F', accent: '#4D45A6' },
  },
  dark: {
    greetMorning: { bg: '#2A231C', text: '#EFE6DC', accent: '#F0B27A' },
    greetAfternoon: { bg: '#1B2532', text: '#E3ECF7', accent: '#8AB4F8' },
    greetEvening: { bg: '#221F33', text: '#E6E3F5', accent: '#B3ACF2' },
  },
};
const SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });

const SECTION_COLOR: Record<SectionKey, string> = {
  oldTestament: '#6B5B3E', newTestament: '#1F5FBF', sectionLaw: '#B5651D', sectionHistory: '#8A6D3B',
  sectionWisdom: '#2E8B57', sectionProphets: '#7B4FA0', sectionGospels: '#C0392B', sectionLetters: '#1F5FBF',
};

/** Home: search, date and greeting, verse of the day, continue reading, jumps, quick access, marks, study tools. */
export function Home() {
  const { s, set, colors, scheme, switchLanguage } = useSettings();
  const narrow = useWindowDimensions().width < 360;
  const chrome = useChrome();
  const insets = useSafeAreaInsets();
  const nav = useNav();
  const { marks } = useMarks();
  const lang = s.uiLang;
  const version = store.versions().find((v) => v.id === s.version) ?? store.versions()[0]!;
  const [now] = useState(() => new Date());
  const greet = greetingKey(now);
  const hero = HERO[scheme === 'dark' ? 'dark' : 'light'][greet];
  const votdKey = dailyVerseKey(now);
  const votd = fromKey(votdKey);
  const [votdText, setVotdText] = useState('');
  const [contText, setContText] = useState('');
  const [texts, setTexts] = useState<Record<number, string>>({});
  const [query, setQuery] = useState('');
  // The section stays set after closing so the sheet keeps its content while it slides away.
  const [sheet, setSheet] = useState<(typeof SECTIONS)[number] | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const recent = listMarks(marks).slice(0, 3);
  const recentIds = recent.map((m) => m.key).join(',');

  // Text is cleared on a version change, so a Tamil Bible still downloading never shows English labelled as Tamil.
  const [votdState, setVotdState] = useState<'loading' | 'ok' | 'failed'>('loading');
  const [votdRetry, setVotdRetry] = useState(0);
  const loadKey = `${version.id}:${votd.book}:${votd.chapter}:${votd.verse}:${s.book}:${s.chapter}:${s.verse}:${votdRetry}`;
  const [loadedFor, setLoadedFor] = useState(loadKey);
  if (loadedFor !== loadKey) {
    setLoadedFor(loadKey);
    setVotdText('');
    setContText('');
    setVotdState('loading');
  }
  useEffect(() => {
    let live = true;
    store
      .chapter(version.id, votd.book, votd.chapter)
      .then((vs) => {
        if (!live) return;
        setVotdText(vs[votd.verse - 1] ?? '');
        setVotdState('ok');
      })
      .catch(() => live && setVotdState('failed'));
    store
      .chapter(version.id, s.book, s.chapter)
      .then((vs) => live && setContText(vs[s.verse - 1] ?? ''))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [version.id, votd.book, votd.chapter, votd.verse, s.book, s.chapter, s.verse, votdRetry]);

  useEffect(() => {
    store.pack(version.id).then((pk) => {
      const out: Record<number, string> = {};
      for (const k of recentIds ? recentIds.split(',').map(Number) : []) {
        const r = fromKey(k);
        out[k] = pk[r.book - 1]?.[r.chapter - 1]?.[r.verse - 1] ?? '';
      }
      setTexts(out);
    });
  }, [version.id, recentIds]);

  const read = (book: number, chapter: number, verse = 1) => {
    set({ book, chapter, verse });
    nav.go('read');
  };
  const submit = () => {
    const q = query.trim();
    if (!q) return;
    const r = parseReference(q);
    setQuery('');
    if (r) read(r.book, r.chapter, r.verse);
    else nav.search(q);
  };
  const shareVotd = () =>
    shareGuarded({
      message: formatShare({
        book: votd.book, chapter: votd.chapter, verses: [{ n: votd.verse, text: votdText }], lang, versionAbbrev: version.abbrev,
        notice: needsNotice(version.licence) ? (version.shareCredit ?? version.attribution) : undefined,
        url: passageUrl(version.id, BOOKS[votd.book - 1]!.osis, votd.chapter, votd.verse),
      }),
    });
  const tool = (which: 'xrefs' | 'original') => {
    nav.setPending({ tool: which, verse: s.verse });
    nav.go('read');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={[styles.page, { paddingBottom: TAB_BAR_SPACE + insets.bottom }]} keyboardShouldPersistTaps="handled" onScroll={chrome.onScroll} scrollEventThrottle={16}>
        {/* Top bar: language in its own script, and text size */}
        <View style={styles.topbar}>
          <Image source={LOGO} style={styles.logo} accessibilityIgnoresInvertColors />
          <Text style={[styles.brand, { color: colors.text }, narrow && { fontSize: 20 }]} numberOfLines={1} accessibilityRole="header">{t(lang, 'appName')}</Text>
          <View style={{ flex: 1 }} />
          {!SINGLE_LANGUAGE && (
          <Pressable onPress={guard(() => switchLanguage(lang === 'en' ? 'ta' : 'en'))} style={[styles.chip, { backgroundColor: colors.chipBg }]} accessibilityRole="button" accessibilityLabel={t(lang, 'switchLang')}>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>{narrow ? '' : '🌐 '}{lang === 'en' ? 'தமிழ்' : 'English'}</Text>
          </Pressable>
          )}
          <ThemeToggle style={[styles.chip, styles.square, { backgroundColor: colors.chipBg }]} />
          <Pressable onPress={guard(() => nav.openPanel('settings'))} style={[styles.chip, styles.square, { backgroundColor: colors.chipBg }]} accessibilityRole="button" accessibilityLabel={t(lang, 'settings')}>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 17 }}>Aa</Text>
          </Pressable>
        </View>

        <View style={[styles.goto, { borderColor: colors.border, backgroundColor: colors.bg }]}>
          <Ionicons name="search-outline" size={20} color={colors.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={submit}
            placeholder={t(lang, 'goTo')}
            placeholderTextColor={colors.muted}
            returnKeyType="go"
            autoCorrect={false}
            style={[styles.gotoInput, { color: colors.text }]}
            accessibilityLabel={t(lang, 'goTo')}
          />
        </View>

        <View>
          <Text style={[styles.date, { color: colors.muted }]}>{formatToday(now, lang).toUpperCase()}</Text>
          <Text style={[styles.greet, { color: colors.text }]} accessibilityRole="header">{t(lang, greet)}</Text>
        </View>

        {/* Verse of the day, with today's meditation */}
        <Pressable
          onPress={guard(() => read(votd.book, votd.chapter, votd.verse))}
          onLongPress={guard(shareVotd)}
          delayLongPress={450}
          accessibilityRole="button"
          accessibilityLabel={`${t(lang, 'dailyVerse')}: ${bookName(votd.book, lang)} ${votd.chapter}:${votd.verse}`}
          accessibilityHint={t(lang, 'votdHint')}
          accessibilityActions={[{ name: 'activate' }, { name: 'longpress', label: t(lang, 'share') }]}
          onAccessibilityAction={(e) => (e.nativeEvent.actionName === 'longpress' ? shareVotd() : read(votd.book, votd.chapter, votd.verse))}
          style={({ pressed }) => [styles.hero, { backgroundColor: hero.bg, transform: [{ scale: pressed ? 0.98 : 1 }] }]}
        >
          <View style={[styles.orb, { top: -60, right: -40, width: 180, height: 180, backgroundColor: `${hero.accent}14` }]} />
          <View style={[styles.orb, { bottom: -80, left: -50, width: 200, height: 200, backgroundColor: `${hero.accent}0F` }]} />
          <Text style={[styles.heroEyebrow, { color: hero.accent }]}>{t(lang, 'dailyVerse').toUpperCase()}</Text>
          {votdState === 'ok' && (
            <Text style={[styles.heroVerse, { color: hero.text, fontSize: s.textSize + 2, lineHeight: (s.textSize + 2) * 1.5 }, scriptStyle(votdText, s.textSize + 2)]}>{`“${votdText}”`}</Text>
          )}
          {votdState === 'loading' && (
            <View style={styles.heroStatus}>
              <ActivityIndicator color={hero.accent} />
              {!isBundled(version.id) && <Text style={[styles.heroNote, { color: hero.text, marginTop: 0, flex: 1 }]}>{t(lang, 'downloading', { v: version.abbrev })}</Text>}
            </View>
          )}
          {votdState === 'failed' && (
            <View style={{ gap: 10, marginBottom: 12 }}>
              <Text style={[styles.heroNote, { color: hero.text, marginTop: 0 }]}>{t(lang, 'downloadFailed', { v: version.abbrev })}</Text>
              <Button size="md" variant="secondary" icon="refresh" label={t(lang, 'tryAgain')} onPress={guard(() => setVotdRetry((n) => n + 1))} style={{ alignSelf: 'flex-start' }} />
            </View>
          )}
          <View style={styles.heroFoot}>
            <Text style={[styles.heroRef, { color: hero.accent }]}>
              {bookName(votd.book, lang)} {votd.chapter}:{votd.verse} · {version.abbrev}
            </Text>
            <Ionicons name="arrow-forward" size={20} color={hero.accent} />
          </View>
          <Text style={[styles.heroNote, { color: hero.text, opacity: 0.85 }]}>{t(lang, 'votdHint')}</Text>
        </Pressable>
        {/* Meditation belongs to today's verse, so it sits right under it (Books, Search and Saved are in the tab bar). */}
        <View style={[styles.medRow, { backgroundColor: colors.surface }]}>
          <ToolRow colors={colors} icon="leaf-outline" title={t(lang, 'meditation')} desc={t(lang, 'about5min')} onPress={guard(() => nav.go('meditation'))} />
        </View>


        {/* The first-run "Start reading" card is hidden for now; Continue shows once reading starts. */}
        {s.started && (
          <Pressable
            onPress={guard(() => nav.go('read'))}
            accessibilityRole="button"
            accessibilityLabel={`${t(lang, 'continueReading')}: ${bookName(s.book, lang)} ${s.chapter}, ${t(lang, 'verseN', { n: s.verse })}`}
            style={({ pressed }) => [styles.card, { backgroundColor: colors.surface, borderLeftWidth: 4, borderLeftColor: colors.accent, opacity: pressed ? 0.75 : 1 }]}
          >
            <View style={styles.contHead}>
              <Text style={[styles.eyebrow, { color: colors.muted, marginBottom: 0 }]}>{t(lang, 'continueReading')}</Text>
              <Ionicons name="chevron-forward" size={22} color={colors.accent} />
            </View>
            <Text style={[styles.contRef, { color: colors.text }]}>
              {bookName(s.book, lang)} {s.chapter} <Text style={[styles.pill, { color: colors.muted }]}> {version.abbrev} </Text>
            </Text>
            <Text style={{ color: colors.muted, marginBottom: contText ? 8 : 0 }}>{t(lang, 'verseN', { n: s.verse })}</Text>
            {!!contText && <Text style={[styles.excerpt, { color: colors.text, marginBottom: 0 }, scriptStyle(contText, 17)]} numberOfLines={3}>“{contText}”</Text>}
          </Pressable>
        )}

        <Text style={[styles.sec, { color: colors.text }]} accessibilityRole="header">{t(lang, 'jumpTo')}</Text>
        <View style={styles.tiles}>
          {SECTIONS.map((sec) => (
            <Pressable
              key={sec.key}
              onPress={guard(() => (setSheet(sec), setSheetOpen(true)))}
              accessibilityRole="button"
              accessibilityHint={t(lang, 'chooseBook')}
              style={({ pressed }) => [styles.jtab, { borderColor: colors.border, borderLeftColor: SECTION_COLOR[sec.key], backgroundColor: pressed ? colors.chipBg : colors.bg }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{t(lang, sec.key)}</Text>
                <Text style={{ color: colors.muted, fontSize: 13 }}>{t(lang, 'booksCount', { n: sec.last - sec.first + 1 })}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
          ))}
        </View>
        <BookPicker visible={sheetOpen} section={sheet} onClose={() => setSheetOpen(false)} onSearch={(q) => nav.search(q)} onPicked={() => nav.go('read')} />

        <View style={styles.secRow}>
          <Text style={[styles.sec, { color: colors.text }]} accessibilityRole="header">{t(lang, 'myMarks')}</Text>
          {recent.length > 0 && (
            <Pressable onPress={guard(() => nav.openPanel('marks'))} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
              <Text style={{ color: colors.accent, fontWeight: '700' }}>{t(lang, 'seeAll')} ›</Text>
            </Pressable>
          )}
        </View>
        {recent.length === 0 ? (
          <Text style={[styles.empty, { color: colors.muted, borderColor: colors.border }]}>{t(lang, 'noMarks')}</Text>
        ) : (
          recent.map((m) => {
            const r = fromKey(m.key);
            const kind = m.note ? 'markNote' : m.bookmark ? 'markBookmark' : 'markHighlight';
            return (
              <Pressable
                key={m.key}
                onPress={guard(() => read(r.book, r.chapter, r.verse))}
                accessibilityRole="button"
                style={[styles.mark, { borderColor: colors.border, borderLeftColor: m.highlight ? SWATCH[m.highlight] : colors.border }]}
              >
                <View style={styles.row}>
                  <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16, flex: 1 }}>{bookName(r.book, lang)} {r.chapter}:{r.verse}</Text>
                  <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '600' }}>{m.note ? '✎' : m.bookmark ? '★' : '●'} {t(lang, kind)}</Text>
                </View>
                {!!texts[m.key] && <Text style={[{ color: colors.text, fontSize: 15, lineHeight: 22 }, scriptStyle(texts[m.key], 15)]} numberOfLines={2}>{texts[m.key]}</Text>}
                {!!m.note && <Text style={{ color: colors.muted, fontStyle: 'italic', marginTop: 2 }}>✎ {m.note}</Text>}
              </Pressable>
            );
          })
        )}

        <Text style={[styles.sec, { color: colors.text }]} accessibilityRole="header">{t(lang, 'studyTools')}</Text>
        <View style={[styles.tools, { backgroundColor: colors.border }]}>
          <ToolRow colors={colors} icon="git-compare-outline" title={t(lang, 'compareVersions')} desc={t(lang, 'compareDesc')} onPress={guard(() => nav.openPanel('versions'))} />
          <ToolRow colors={colors} icon="link-outline" title={t(lang, 'crossRefs')} desc={t(lang, 'crossRefsDesc')} onPress={guard(() => tool('xrefs'))} />
          <ToolRow colors={colors} icon="language-outline" title={t(lang, 'originalLong')} desc={t(lang, 'originalDesc')} onPress={guard(() => tool('original'))} />
        </View>

        <View style={[styles.foot, { borderTopColor: colors.border }]}>
          <Text style={{ color: colors.text, fontWeight: '700' }}><Text style={{ color: '#D14' }}>♥ </Text>{t(lang, 'noAds')}</Text>
          <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 4 }}>{t(lang, 'worksOffline')}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ToolRow({ colors, icon, title, desc, onPress }: { colors: Palette; icon: IconName; title: string; desc: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.toolRow, { backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityHint={desc}>
      <View style={[styles.tileIcon, { backgroundColor: colors.chipBg }]}>
        <Ionicons name={icon} size={22} color={colors.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontWeight: '700', fontSize: 17 }}>{title}</Text>
        <Text style={{ color: colors.muted, fontSize: 14 }}>{desc}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.muted} />
    </Pressable>
  );
}
const styles = StyleSheet.create({
  heroStatus: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, marginBottom: 12 },
  contHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  page: { paddingHorizontal: 20, paddingBottom: 32, gap: 16, width: '100%', maxWidth: 760, alignSelf: 'center' },
  topbar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 8 },
  logo: { width: 32, height: 32, borderRadius: 8 },
  brand: { flexShrink: 1, fontSize: 24, fontWeight: '800', letterSpacing: -0.4, fontFamily: SERIF },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  square: { width: 44, paddingHorizontal: 0 },
  date: { fontSize: 13, fontWeight: '700', letterSpacing: 1.2 },
  greet: { fontSize: 30, fontWeight: '800', lineHeight: 38, letterSpacing: -0.5, marginTop: 2 },
  hero: { borderRadius: 24, padding: 22, overflow: 'hidden', gap: 10 },
  orb: { position: 'absolute', borderRadius: 999 },
  heroEyebrow: { fontSize: 13, fontWeight: '800', letterSpacing: 1.2 },
  heroVerse: { fontFamily: SERIF },
  heroRef: { fontWeight: '700', fontSize: 16 },
  heroNote: { fontSize: 14, opacity: 0.8 },
  heroFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  goto: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, borderWidth: 1.5, borderRadius: 28, paddingHorizontal: 18 },
  gotoInput: { flex: 1, fontSize: 17, minHeight: 52 },
  card: { borderRadius: 16, padding: 18 },
  cardTitle: { fontSize: 19, fontWeight: '800', marginBottom: 10 },
  eyebrow: { fontSize: 14, fontWeight: '700', marginBottom: 4 },
  contRef: { fontSize: 28, fontWeight: '800' },
  pill: { fontSize: 13, fontWeight: '700' },
  excerpt: { fontSize: 17, lineHeight: 26, marginBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sec: { fontSize: 19, fontWeight: '800', marginTop: 8 },
  secRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '48%', flexGrow: 1, minHeight: 104, borderRadius: 16, padding: 14, gap: 4, justifyContent: 'flex-end' },
  tileIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 'auto' },
  jtab: { width: '48%', flexGrow: 1, height: 64, borderRadius: 14, borderWidth: 1.5, borderLeftWidth: 5, paddingLeft: 12, paddingRight: 8, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 4 },
  empty: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 14, padding: 18, textAlign: 'center', lineHeight: 23, fontSize: 16 },
  mark: { borderWidth: 1, borderLeftWidth: 5, borderRadius: 12, padding: 12, gap: 4 },
  tools: { borderRadius: 16, overflow: 'hidden', gap: StyleSheet.hairlineWidth },
  medRow: { borderRadius: 16, overflow: 'hidden', marginTop: 12 },
  toolRow: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, paddingHorizontal: 16, paddingVertical: 10 },
  foot: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 20, alignItems: 'center', marginTop: 8 },
});
