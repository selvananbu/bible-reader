import {
  BOOKS, bookName, entitiesFor, FAMILY_ROLES, formatRange, fromKey, INSIGHTS_ATTRIBUTION, mapUrl, t,
  type Entity, type VerseKey,
} from '@bible/core';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { loadEntities, loadInsightIndex } from './remote';
import { useSettings } from './settings';
import { Sheet } from './Sheet';

const ICON = { person: '👤', place: '📍', group: '👥' } as const;

/** People, places and groups named in a verse (STEPBible TIPNR), with family links, region and map. */
export function InsightsSheet({ verseKey, onClose, onOpen }: { verseKey: VerseKey | null; onClose: () => void; onOpen: () => void }) {
  const { s, colors, set } = useSettings();
  const lang = s.uiLang;
  const [data, setData] = useState<{ key: VerseKey; all: Entity[]; items: { id: number; e: Entity }[] } | null>(null);
  const [failed, setFailed] = useState(false);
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
  }, [verseKey]);

  const ready = data && data.key === verseKey ? data : null;
  const extra = ready && open !== null && !ready.items.some((x) => x.id === open) ? [{ id: open, e: ready.all[open]! }] : [];

  return (
    <Sheet visible={verseKey !== null} title={verseKey ? `${t(lang, 'insights')} · ${formatRange(verseKey, null, lang)}` : ''} onClose={onClose}>
      {!ready && !failed && <ActivityIndicator style={{ marginVertical: 16 }} color={colors.accent} />}
      {failed && <Text style={{ color: colors.text, fontSize: 16 }}>{t(lang, 'originalOffline')}</Text>}
      {ready && ready.items.length === 0 && <Text style={{ color: colors.muted, fontSize: 16 }}>{t(lang, 'noInsights')}</Text>}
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
                  <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>{e.n}</Text>
                  <Text style={{ color: colors.muted, fontSize: 14, marginTop: 2 }}>{e.b || e.d || t(lang, e.k)}</Text>
                </View>
                <Text style={{ color: colors.muted }}>{expanded ? '▾' : '▸'}</Text>
              </Pressable>
              {expanded && (
                <View style={styles.body}>
                  {!!e.s && <Text style={{ color: colors.text, fontSize: 16, lineHeight: 24 }}>{e.s}</Text>}
                  {FAMILY_ROLES.filter((r) => e.fam?.[r]?.length).map((role) => (
                    <View key={role} style={styles.famRow}>
                      <Text style={{ color: colors.muted, fontSize: 14, width: 96, paddingTop: 10 }}>{t(lang, role)}</Text>
                      <View style={styles.chips}>
                        {e.fam![role]!.map((fid) => (
                          <Pressable key={fid} onPress={() => setOpen(fid)} accessibilityRole="button" style={[styles.chip, { borderColor: colors.border }]}>
                            <Text style={{ color: colors.text, fontWeight: '600' }}>{ready.all[fid]?.n}</Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  ))}
                  <Text style={{ color: colors.muted, fontSize: 14 }}>
                    {[e.tribe && `${t(lang, 'tribe')}: ${e.tribe}`, e.area && `${t(lang, 'region')}: ${e.area}`, e.count && t(lang, 'mentions', { n: e.count })]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                  <View style={styles.chips}>
                    {first && e.first !== verseKey && (
                      <Pressable
                        accessibilityRole="button"
                        style={[styles.action, { borderColor: colors.border }]}
                        onPress={() => {
                          set({ book: first.book, chapter: first.chapter, verse: first.verse });
                          onOpen();
                        }}
                      >
                        <Text style={{ color: colors.accent, fontWeight: '700' }}>
                          {t(lang, 'firstMention')}: {bookName(first.book, lang)} {first.chapter}:{first.verse}
                        </Text>
                      </Pressable>
                    )}
                    {e.geo && (
                      <Pressable accessibilityRole="link" style={[styles.action, { borderColor: colors.border }]} onPress={() => Linking.openURL(mapUrl(e.geo!))}>
                        <Text style={{ color: colors.accent, fontWeight: '700' }}>📍 {t(lang, 'onMap')}</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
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
  card: { borderWidth: 1, borderRadius: 12, overflow: 'hidden', marginBottom: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 12, paddingVertical: 10 },
  ico: { fontSize: 22, width: 32, textAlign: 'center' },
  body: { padding: 14, gap: 10 },
  famRow: { flexDirection: 'row', gap: 8 },
  chips: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { minHeight: 40, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1.5, justifyContent: 'center' },
  action: { minHeight: 44, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, justifyContent: 'center' },
});
