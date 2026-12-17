import {
  bookName, dailyVerseKey, formatShare, formatToday, fromKey, greetingKey, listMarks, needsNotice, parseReference, SECTIONS, sectionBooks, t,
  type SectionKey,
} from '@bible/core';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { store } from './content';
import { SWATCH, useMarks } from './marks';
import { useNav } from './nav';
import { useSettings } from './settings';
import type { Palette } from './theme';

// Verse of the day card colour follows the time of day: warm morning, clear afternoon, deep evening.
const HERO = { greetMorning: '#B4501A', greetAfternoon: '#1F5FBF', greetEvening: '#2E2A6B' } as const;
const SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });

const SECTION_COLOR: Record<SectionKey, string> = {
  oldTestament: '#6B5B3E', newTestament: '#1F5FBF', sectionLaw: '#B5651D', sectionHistory: '#8A6D3B',
  sectionWisdom: '#2E8B57', sectionProphets: '#7B4FA0', sectionGospels: '#C0392B', sectionLetters: '#1F5FBF',
};

/** Home: date and greeting, verse of the day and meditation, search, continue reading, jumps, quick access, marks, study tools. */
export function Home() {
  const { s, set, colors, scheme } = useSettings();
  const nav = useNav();
  const { marks } = useMarks();
  const lang = s.uiLang;
  const version = store.versions().find((v) => v.id === s.version) ?? store.versions()[0]!;
  const [now] = useState(() => new Date());
  const greet = greetingKey(now);
  const votdKey = dailyVerseKey(now);
  const votd = fromKey(votdKey);
  const [votdText, setVotdText] = useState('');
  const [contText, setContText] = useState('');
  const [texts, setTexts] = useState<Record<number, string>>({});
  const [query, setQuery] = useState('');
  const [section, setSection] = useState<SectionKey>('oldTestament');
  const recent = listMarks(marks).slice(0, 3);
  const recentIds = recent.map((m) => m.key).join(',');

  useEffect(() => {
    store.chapter(version.id, votd.book, votd.chapter).then((vs) => setVotdText(vs[votd.verse - 1] ?? ''));
    store.chapter(version.id, s.book, s.chapter).then((vs) => setContText(vs[s.verse - 1] ?? ''));
  }, [version.id, votd.book, votd.chapter, votd.verse, s.book, s.chapter, s.verse]);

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
    Share.share({
      message: formatShare({
        book: votd.book, chapter: votd.chapter, verses: [{ n: votd.verse, text: votdText }], lang, versionAbbrev: version.abbrev,
        notice: needsNotice(version.licence) ? version.attribution : undefined,
      }),
    }).catch(() => {});
  const tool = (which: 'xrefs' | 'original') => {
    nav.setPending({ tool: which, verse: s.verse });
    nav.go('read');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        {/* Top bar: language in its own script, and text size */}
        <View style={styles.topbar}>
          <Text style={[styles.brand, { color: colors.text }]}>{t(lang, 'appName')}</Text>
          <View style={{ flex: 1 }} />
          <Pressable onPress={() => set({ uiLang: lang === 'en' ? 'ta' : 'en' })} style={[styles.chip, { backgroundColor: colors.chipBg }]} accessibilityRole="button" accessibilityLabel={t(lang, 'switchLang')}>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>🌐 {lang === 'en' ? 'தமிழ்' : 'English'}</Text>
          </Pressable>
          <Pressable onPress={() => nav.openPanel('settings')} style={[styles.chip, styles.square, { backgroundColor: colors.chipBg }]} accessibilityRole="button" accessibilityLabel={t(lang, 'settings')}>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 17 }}>Aa</Text>
          </Pressable>
        </View>

        <View>
          <Text style={[styles.date, { color: colors.muted }]}>{formatToday(now, lang).toUpperCase()}</Text>
          <Text style={[styles.greet, { color: colors.text }]} accessibilityRole="header">{t(lang, greet)}</Text>
        </View>

        {/* Verse of the day, with today's meditation */}
        <View style={[styles.hero, { backgroundColor: HERO[greet] }]}>
          <View style={[styles.orb, { top: -60, right: -40, width: 180, height: 180 }]} />
          <View style={[styles.orb, { bottom: -80, left: -50, width: 200, height: 200 }]} />
          <Text style={styles.heroEyebrow}>{t(lang, 'dailyVerse').toUpperCase()}</Text>
          <Text style={[styles.heroVerse, { fontSize: s.textSize + 2, lineHeight: (s.textSize + 2) * 1.5 }]}>{votdText ? `“${votdText}”` : ' '}</Text>
          <Text style={styles.heroRef}>
            {bookName(votd.book, lang)} {votd.chapter}:{votd.verse} · {version.abbrev}
          </Text>
          {lang === 'ta' && <Text style={styles.heroNote}>{t(lang, 'tamilSoon')}</Text>}
          <View style={styles.row}>
            <Pressable onPress={shareVotd} style={styles.heroBtn} accessibilityRole="button">
              <Text style={styles.heroBtnText}>{t(lang, 'share')}</Text>
            </Pressable>
            <Pressable onPress={() => read(votd.book, votd.chapter, votd.verse)} style={[styles.heroBtn, styles.heroBtnSolid]} accessibilityRole="button">
              <Text style={[styles.heroBtnText, { color: HERO[greet] }]}>{t(lang, 'open')} →</Text>
            </Pressable>
          </View>
          <Pressable onPress={() => nav.go('meditation')} style={styles.heroMed} accessibilityRole="button">
            <Text style={{ fontSize: 22 }} accessibilityElementsHidden>🕊</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 17 }}>{t(lang, 'meditation')}</Text>
              <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14 }}>{t(lang, 'meditationDesc')} · {t(lang, 'about5min')}</Text>
            </View>
            <Text style={{ color: '#FFFFFF', fontSize: 22 }}>›</Text>
          </Pressable>
        </View>

        <View style={[styles.goto, { borderColor: colors.border, backgroundColor: colors.bg }]}>
          <Text style={{ fontSize: 18, color: colors.muted }} accessibilityElementsHidden>🔍</Text>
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

        {/* The first-run "Start reading" card is hidden for now; Continue shows once reading starts. */}
        {s.started && (
          <Card colors={colors} accent>
            <Text style={[styles.eyebrow, { color: colors.muted }]}>{t(lang, 'continueReading')}</Text>
            <Text style={[styles.contRef, { color: colors.text }]}>
              {bookName(s.book, lang)} {s.chapter} <Text style={[styles.pill, { color: colors.muted }]}> {version.abbrev} </Text>
            </Text>
            <Text style={{ color: colors.muted, marginBottom: 8 }}>{t(lang, 'verseN', { n: s.verse })}</Text>
            {!!contText && <Text style={[styles.excerpt, { color: colors.text }]} numberOfLines={4}>“{contText}”</Text>}
            <Primary colors={colors} label={`${t(lang, 'continueReading')} →`} onPress={() => nav.go('read')} />
          </Card>
        )}

        <Text style={[styles.sec, { color: colors.text }]} accessibilityRole="header">{t(lang, 'jumpTo')}</Text>
        <View style={styles.tiles}>
          {SECTIONS.map((sec) => {
            const on = section === sec.key;
            return (
              <Pressable
                key={sec.key}
                onPress={() => setSection(sec.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={[styles.jtab, { borderColor: on ? colors.accent : colors.border, borderLeftColor: SECTION_COLOR[sec.key], backgroundColor: on ? colors.chipBg : colors.bg }]}
              >
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }} numberOfLines={2}>{t(lang, sec.key)}</Text>
                <Text style={{ color: colors.muted, fontSize: 13 }}>{t(lang, 'booksCount', { n: sec.last - sec.first + 1 })}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={[styles.tiles, { marginTop: 10 }]}>
          {sectionBooks(section).map((b) => (
            <Pressable key={b} onPress={() => read(b, 1)} style={[styles.jbook, { backgroundColor: colors.surface }]} accessibilityRole="button">
              <Text style={{ color: colors.text, fontWeight: '600', fontSize: 16 }} numberOfLines={2}>{bookName(b, lang)}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.sec, { color: colors.text }]} accessibilityRole="header">{t(lang, 'quickAccess')}</Text>
        <View style={styles.tiles}>
          <Tile colors={colors} icon="📖" label={t(lang, 'books')} onPress={() => nav.openPanel('books')} />
          <Tile colors={colors} icon="🔍" label={t(lang, 'search')} onPress={() => nav.search('')} />
          <Tile colors={colors} icon="★" label={t(lang, 'myMarks')} onPress={() => nav.openPanel('marks')} />
          <Tile colors={colors} icon="Aa" label={t(lang, 'textSize')} sub={t(lang, 'textSizeSub')} onPress={() => nav.openPanel('settings')} />
        </View>

        <View style={styles.secRow}>
          <Text style={[styles.sec, { color: colors.text }]} accessibilityRole="header">{t(lang, 'myMarks')}</Text>
          {recent.length > 0 && (
            <Pressable onPress={() => nav.openPanel('marks')} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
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
                onPress={() => read(r.book, r.chapter, r.verse)}
                accessibilityRole="button"
                style={[styles.mark, { borderColor: colors.border, borderLeftColor: m.highlight ? SWATCH[m.highlight] : colors.border }]}
              >
                <View style={styles.row}>
                  <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16, flex: 1 }}>{bookName(r.book, lang)} {r.chapter}:{r.verse}</Text>
                  <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '600' }}>{m.note ? '✎' : m.bookmark ? '★' : '●'} {t(lang, kind)}</Text>
                </View>
                {!!texts[m.key] && <Text style={{ color: colors.text, fontSize: 15, lineHeight: 22 }} numberOfLines={2}>{texts[m.key]}</Text>}
                {!!m.note && <Text style={{ color: colors.muted, fontStyle: 'italic', marginTop: 2 }}>✎ {m.note}</Text>}
              </Pressable>
            );
          })
        )}

        <Text style={[styles.sec, { color: colors.text }]} accessibilityRole="header">{t(lang, 'studyTools')}</Text>
        <View style={[styles.tools, { backgroundColor: colors.border }]}>
          <ToolRow colors={colors} icon="▥" title={t(lang, 'compareVersions')} desc={t(lang, 'compareDesc')} onPress={() => nav.openPanel('versions')} />
          <ToolRow colors={colors} icon="🔗" title={t(lang, 'crossRefs')} desc={t(lang, 'crossRefsDesc')} onPress={() => tool('xrefs')} />
          <ToolRow colors={colors} icon="א" title={t(lang, 'originalLong')} desc={t(lang, 'originalDesc')} onPress={() => tool('original')} />
        </View>

        <View style={[styles.foot, { borderTopColor: colors.border }]}>
          <Text style={{ color: colors.text, fontWeight: '700' }}><Text style={{ color: '#D14' }}>♥ </Text>{t(lang, 'noAds')}</Text>
          <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 4 }}>{t(lang, 'worksOffline')}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Card({ colors, accent, children }: { colors: Palette; accent?: boolean; children: ReactNode }) {
  return <View style={[styles.card, { backgroundColor: colors.surface }, accent && { borderLeftWidth: 4, borderLeftColor: colors.accent }]}>{children}</View>;
}
function Primary({ colors, label, onPress }: { colors: Palette; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.primary, { backgroundColor: colors.accent }]} accessibilityRole="button">
      <Text style={{ color: colors.bg === '#121416' ? '#0B1A33' : '#FFFFFF', fontWeight: '700', fontSize: 17 }}>{label}</Text>
    </Pressable>
  );
}
function Tile({ colors, icon, label, sub, onPress }: { colors: Palette; icon: string; label: string; sub?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.tile, { backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityLabel={sub ? `${label} ${sub}` : label}>
      <View style={[styles.tileIcon, { backgroundColor: colors.chipBg }]}>
        <Text style={{ color: colors.accent, fontSize: 18, fontWeight: '700' }}>{icon}</Text>
      </View>
      <Text style={{ color: colors.text, fontWeight: '700', fontSize: 17 }} numberOfLines={2}>{label}</Text>
      {!!sub && <Text style={{ color: colors.muted, fontSize: 14 }}>{sub}</Text>}
    </Pressable>
  );
}
function ToolRow({ colors, icon, title, desc, onPress }: { colors: Palette; icon: string; title: string; desc: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.toolRow, { backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityHint={desc}>
      <View style={[styles.tileIcon, { backgroundColor: colors.chipBg }]}>
        <Text style={{ color: colors.accent, fontSize: 18, fontWeight: '700' }}>{icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text, fontWeight: '700', fontSize: 17 }}>{title}</Text>
        <Text style={{ color: colors.muted, fontSize: 14 }}>{desc}</Text>
      </View>
      <Text style={{ color: colors.muted, fontSize: 22 }}>›</Text>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingBottom: 32, gap: 16, width: '100%', maxWidth: 760, alignSelf: 'center' },
  topbar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 8 },
  brand: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4, fontFamily: SERIF },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  square: { width: 48, paddingHorizontal: 0 },
  date: { fontSize: 13, fontWeight: '700', letterSpacing: 1.2 },
  greet: { fontSize: 30, fontWeight: '800', lineHeight: 38, letterSpacing: -0.5, marginTop: 2 },
  hero: { borderRadius: 24, padding: 22, overflow: 'hidden', gap: 10 },
  orb: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)' },
  heroEyebrow: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '800', letterSpacing: 1.2 },
  heroVerse: { color: '#FFFFFF', fontFamily: SERIF },
  heroRef: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  heroNote: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  heroBtn: { flex: 1, minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)' },
  heroBtnSolid: { backgroundColor: '#FFFFFF' },
  heroBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  heroMed: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, padding: 12, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.18)', marginTop: 4 },
  goto: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, borderWidth: 1.5, borderRadius: 28, paddingHorizontal: 18 },
  gotoInput: { flex: 1, fontSize: 17, minHeight: 52 },
  card: { borderRadius: 16, padding: 18 },
  cardTitle: { fontSize: 19, fontWeight: '800', marginBottom: 10 },
  eyebrow: { fontSize: 14, fontWeight: '700', marginBottom: 4 },
  contRef: { fontSize: 28, fontWeight: '800' },
  pill: { fontSize: 13, fontWeight: '700' },
  excerpt: { fontSize: 17, lineHeight: 26, marginBottom: 14 },
  primary: { minHeight: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  secondary: { minHeight: 52, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sec: { fontSize: 19, fontWeight: '800', marginTop: 8 },
  secRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '48%', flexGrow: 1, minHeight: 104, borderRadius: 16, padding: 14, gap: 4, justifyContent: 'flex-end' },
  tileIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 'auto' },
  jtab: { width: '48%', flexGrow: 1, minHeight: 60, borderRadius: 14, borderWidth: 1.5, borderLeftWidth: 5, paddingHorizontal: 12, paddingVertical: 8, justifyContent: 'center' },
  jbook: { width: '48%', flexGrow: 1, minHeight: 52, borderRadius: 12, paddingHorizontal: 12, justifyContent: 'center' },
  empty: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 14, padding: 18, textAlign: 'center', lineHeight: 23, fontSize: 16 },
  mark: { borderWidth: 1, borderLeftWidth: 5, borderRadius: 12, padding: 12, gap: 4 },
  tools: { borderRadius: 16, overflow: 'hidden', gap: StyleSheet.hairlineWidth },
  toolRow: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, paddingHorizontal: 16, paddingVertical: 10 },
  foot: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 20, alignItems: 'center', marginTop: 8 },
});
