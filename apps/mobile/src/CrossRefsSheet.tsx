import { crossRefsFor, formatRange, fromKey, t, XREF_ATTRIBUTION, type CompactPack, type VerseKey } from '@bible/core';
import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text } from 'react-native';
import { getXrefs, store } from './content';
import { useSettings } from './settings';
import { Sheet } from './Sheet';

const FIRST = 8;

/** Related verses for one verse, ranked by OpenBible.info votes, with text in the current version. */
export function CrossRefsSheet({ verseKey, onClose, onOpen }: { verseKey: VerseKey | null; onClose: () => void; onOpen: () => void }) {
  const { s, set, colors } = useSettings();
  const lang = s.uiLang;
  const [pack, setPack] = useState<CompactPack | null>(null);
  const [all, setAll] = useState(false);
  const [forKey, setForKey] = useState(verseKey);
  if (forKey !== verseKey) {
    setForKey(verseKey);
    setAll(false);
  }

  const refs = useMemo(() => (verseKey ? crossRefsFor(getXrefs(), verseKey) : []), [verseKey]);
  useEffect(() => {
    let live = true;
    store.pack(s.version).then((p) => live && setPack(p));
    return () => {
      live = false;
    };
  }, [s.version]);

  const text = (k: VerseKey) => {
    const r = fromKey(k);
    return pack?.[r.book - 1]?.[r.chapter - 1]?.[r.verse - 1] ?? '';
  };

  return (
    <Sheet visible={verseKey !== null} title={verseKey ? `${t(lang, 'crossRefs')} · ${formatRange(verseKey, null, lang)}` : ''} onClose={onClose}>
      {refs.length === 0 && <Text style={{ color: colors.muted, fontSize: 16 }}>{t(lang, 'noCrossRefs')}</Text>}
      {(all ? refs : refs.slice(0, FIRST)).map((r) => (
        <Pressable
          key={`${r.start}-${r.end}`}
          onPress={() => {
            const to = fromKey(r.start);
            set({ book: to.book, chapter: to.chapter, verse: to.verse });
            onOpen();
          }}
          accessibilityRole="button"
          style={[styles.item, { borderColor: colors.border }]}
        >
          <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 15 }}>{formatRange(r.start, r.end, lang)}</Text>
          {!!text(r.start) && (
            <Text style={{ color: colors.text, fontSize: Math.max(15, s.textSize * 0.8), lineHeight: Math.max(15, s.textSize * 0.8) * 1.5, marginTop: 2 }}>
              {text(r.start)}
              {r.end ? ' …' : ''}
            </Text>
          )}
        </Pressable>
      ))}
      {refs.length > FIRST && !all && (
        <Pressable onPress={() => setAll(true)} style={[styles.more, { borderColor: colors.border }]} accessibilityRole="button">
          <Text style={{ color: colors.accent, fontWeight: '600' }}>
            {t(lang, 'showAll')} ({refs.length})
          </Text>
        </Pressable>
      )}
      <Text
        onPress={() => Linking.openURL('https://www.openbible.info/labs/cross-references/')}
        accessibilityRole="link"
        style={{ color: colors.muted, fontSize: 12, marginTop: 12 }}
      >
        {XREF_ATTRIBUTION}
      </Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  item: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 8 },
  more: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
});
