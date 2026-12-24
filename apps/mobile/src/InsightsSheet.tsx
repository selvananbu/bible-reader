import {
  BOOKS, bookName, cardsFor, entitiesFor, entityName, entityText, regionLabel, FAMILY_ROLES, formatRange, fromKey, INSIGHTS_ATTRIBUTION, mapUrl, t,
  type CardData, type Entity, type VerseKey,
} from '@bible/core';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { loadCards, loadEntities, loadInsightIndex } from './remote';
import { Button } from './ui';
import { useSettings } from './settings';
import { scriptStyle } from './theme';
import { FadeIn } from './motion';
import { Sheet, useLastValue } from './Sheet';

const ICON = { person: '👤', place: '📍', group: '👥' } as const;

/** Insights for a verse: hand-written fact cards with sources, then the people and places it names (STEPBible TIPNR). */
export function InsightsSheet({ verseKey: openKey, onClose, onOpen }: { verseKey: VerseKey | null; onClose: () => void; onOpen: () => void }) {
  // Keep showing the last verse while the sheet slides closed.
  const verseKey = useLastValue(openKey);
  const { s, colors, set } = useSettings();
  const lang = s.uiLang;
  const nl = useSettings().nameLang; // book names follow the Bible being read
  const [data, setData] = useState<{ key: VerseKey; all: Entity[]; items: { id: number; e: Entity }[] } | null>(null);
  const [cards, setCards] = useState<CardData | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [showSources, setShowSources] = useState<string | null>(null);
  const [open, setOpen] = useState<number | null>(null);

  const [forKey, setForKey] = useState(verseKey);
  if (forKey !== verseKey) {
    setForKey(verseKey);
    setOpen(null);
    setFailed(false);
  }

  useEffect(() => {
    if (!verseKey) return;
    let live = true;
    const book = fromKey(verseKey).book;
    Promise.all([loadEntities(), loadInsightIndex(BOOKS[book - 1]!.osis.toLowerCase())])
      .then(([all, idx]) => {
        if (!live) return;
        const items = entitiesFor(idx, verseKey, all);
        setData({ key: verseKey, all, items });
        if (items.length === 1) setOpen(items[0]!.id);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [verseKey, retry]);

  useEffect(() => {
    loadCards().then(setCards, () => setCards({ cards: [], index: {} }));
  }, []);
  const facts = verseKey ? cardsFor(cards, verseKey, lang) : [];

  const ready = data && data.key === verseKey ? data : null;
  const extra = ready && open !== null && !ready.items.some((x) => x.id === open) ? [{ id: open, e: ready.all[open]! }] : [];

  return (
    <Sheet visible={openKey !== null} title={t(lang, 'insights')} subtitle={verseKey ? formatRange(verseKey, null, nl) : undefined} onClose={onClose}>
      {!ready && !failed && <ActivityIndicator style={{ marginVertical: 16 }} color={colors.accent} />}
      {failed && (
        <View style={{ gap: 10, marginBottom: 12 }}>
          <Text style={{ color: colors.text, fontSize: 16 }}>{t(lang, 'insightsOffline')}</Text>
          <Button size="md" variant="secondary" icon="refresh" label={t(lang, 'tryAgain')} onPress={() => (setFailed(false), setRetry((n) => n + 1))} style={{ alignSelf: 'flex-start' }} />
        </View>
      )}
      {facts.length > 0 && <Text style={[styles.secTitle, { color: colors.muted }]}>💡 {t(lang, 'didYouKnow')}</Text>}
      {facts.map((c) => (
        <View key={c.id} style={[styles.fact, { borderColor: colors.border, borderLeftColor: colors.accent, backgroundColor: colors.surface }]}>
          <View style={styles.badges}>
            <Text style={[styles.badge, { color: colors.accent, backgroundColor: colors.chipBg }]}>{t(lang, `cat_${c.category}`)}</Text>
            {c.status === 'draft' && <Text style={[styles.badge, { color: colors.text, backgroundColor: 'rgba(224,168,0,0.25)' }]}>{t(lang, 'draftCard')}</Text>}
          </View>
          <Text style={[{ color: colors.text, fontSize: 17, fontWeight: '700', marginBottom: 6 }, scriptStyle(c.shownTitle, 17, true)]}>{c.shownTitle}</Text>
          <Text style={[{ color: colors.text, fontSize: 16, lineHeight: 25 }, scriptStyle(c.shownBody, 16)]}>{c.shownBody}</Text>
          {lang === 'ta' && !c.ta && <Text style={{ color: colors.muted, fontSize: 14, marginTop: 6 }}>{t(lang, 'englishOnly')}</Text>}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showSources === c.id }}
            onPress={() => setShowSources(showSources === c.id ? null : c.id)}
            style={{ minHeight: 44, justifyContent: 'center' }}
          >
            <Text style={{ color: colors.accent, fontWeight: '700' }}>{showSources === c.id ? '▾' : '▸'} {t(lang, 'sourcesLabel')}</Text>
          </Pressable>
          {showSources === c.id &&
            c.sources.map((src) => (
              <Text key={src.url} accessibilityRole="link" onPress={() => Linking.openURL(src.url)} style={{ color: colors.accent, fontSize: 14, paddingVertical: 6, textDecorationLine: 'underline' }}>
                {src.title}
              </Text>
            ))}
        </View>
      ))}
      {ready && ready.items.length > 0 && (facts.length > 0 || lang === 'ta') && <Text style={[styles.secTitle, { color: colors.muted }]}>👤 {t(lang, 'peoplePlaces')}</Text>}
      {ready && ready.items.length > 0 && lang === 'ta' && ready.items.some((x) => !x.e.tb) && <Text style={{ color: colors.muted, fontSize: 14, marginBottom: 8 }}>{t(lang, 'peopleEnglishOnly')}</Text>}
      {ready && ready.items.length === 0 && facts.length === 0 && <Text style={{ color: colors.muted, fontSize: 16 }}>{t(lang, 'noInsights')}</Text>}
      {ready &&
        [...extra, ...ready.items].map(({ id, e }) => {
          const expanded = open === id;
          const first = e.first ? fromKey(e.first) : null;
          return (
            <View key={id} style={[styles.card, { borderColor: colors.border }]}>
              <Pressable
                onPress={() => setOpen(expanded ? null : id)}
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                style={[styles.head, { backgroundColor: colors.surface }]}
              >
                <Text style={styles.ico}>{ICON[e.k]}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>{entityName(e, lang)}</Text>
                  <Text style={{ color: colors.muted, fontSize: 14, marginTop: 2 }}>
                    {lang === 'ta' && e.t ? `${e.n} · ` : ''}
                    {entityText(e, lang).brief || t(lang, e.k)}
                  </Text>
                </View>
                <Text style={{ color: colors.muted }}>{expanded ? '▾' : '▸'}</Text>
              </Pressable>
              {expanded && (
                <FadeIn style={styles.body}>
                  {!!entityText(e, lang).summary && (
                    <Text style={[{ color: colors.text, fontSize: 16, lineHeight: 24 }, scriptStyle(entityText(e, lang).summary, 16)]}>{entityText(e, lang).summary}</Text>
                  )}
                  {FAMILY_ROLES.filter((r) => e.fam?.[r]?.length).map((role) => (
                    <View key={role} style={styles.famRow}>
                      <Text style={{ color: colors.muted, fontSize: 14, width: 96, paddingTop: 10 }}>{t(lang, role)}</Text>
                      <View style={styles.chips}>
                        {e.fam![role]!.map((fid) => (
                          <Pressable key={fid} onPress={() => setOpen(fid)} accessibilityRole="button" style={[styles.chip, { borderColor: colors.border }]}>
                            <Text style={{ color: colors.text, fontWeight: '600' }}>{entityName(ready.all[fid], lang)}</Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  ))}
                  <Text style={{ color: colors.muted, fontSize: 14 }}>
                    {[regionLabel(e.tribe, lang) && `${t(lang, 'tribe')}: ${regionLabel(e.tribe, lang)}`, regionLabel(e.area, lang) && `${t(lang, 'region')}: ${regionLabel(e.area, lang)}`, e.count && t(lang, 'mentions', { n: e.count })]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                  <View style={styles.chips}>
                    {first && e.first !== verseKey && (
                      <Button
                        size="md"
                        variant="tonal"
                        icon="return-down-forward"
                        label={`${t(lang, 'firstMention')}: ${bookName(first.book, nl)} ${first.chapter}:${first.verse}`}
                        onPress={() => {
                          set({ book: first.book, chapter: first.chapter, verse: first.verse });
                          onOpen();
                        }}
                      />
                    )}
                    {e.geo && <Button size="md" variant="tonal" icon="location-outline" label={t(lang, 'onMap')} onPress={() => Linking.openURL(mapUrl(e.geo!))} />}
                  </View>
                </FadeIn>
              )}
            </View>
          );
        })}
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }} onPress={() => Linking.openURL('https://www.STEPBible.org')}>
        {INSIGHTS_ATTRIBUTION}
      </Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  secTitle: { fontSize: 15, fontWeight: '700', marginTop: 4, marginBottom: 8 },
  fact: { borderWidth: 1, borderLeftWidth: 4, borderRadius: 12, padding: 14, marginBottom: 10 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 },
  badge: { fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, overflow: 'hidden' },
  card: { borderWidth: 1, borderRadius: 12, overflow: 'hidden', marginBottom: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 12, paddingVertical: 10 },
  ico: { fontSize: 22, width: 32, textAlign: 'center' },
  body: { padding: 14, gap: 10 },
  famRow: { flexDirection: 'row', gap: 8 },
  chips: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, minWidth: 44, alignItems: 'center', paddingHorizontal: 14, borderRadius: 20, borderWidth: 1.5, justifyContent: 'center' },
});
