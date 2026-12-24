import { crossRefsFor, formatRange, fromKey, t, XREF_ATTRIBUTION, type CompactPack, type VerseKey } from '@bible/core';
import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text } from 'react-native';
import { getXrefs, store } from './content';
import { Button } from './ui';
import { scriptStyle } from './theme';
import { useSettings } from './settings';
import { Sheet, useLastValue } from './Sheet';

const FIRST = 8;

/** Related verses for one verse, ranked by OpenBible.info votes, with text in the current version. */
export function CrossRefsSheet({ verseKey: openKey, onClose, onOpen }: { verseKey: VerseKey | null; onClose: () => void; onOpen: () => void }) {
  // Keep showing the last verse while the sheet slides closed.
  const verseKey = useLastValue(openKey);
  const { s, set, colors } = useSettings();
  const lang = s.uiLang;
  const nl = useSettings().nameLang; // book names follow the Bible being read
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
    <Sheet visible={openKey !== null} title={t(lang, 'crossRefs')} subtitle={verseKey ? formatRange(verseKey, null, nl) : undefined} onClose={onClose}>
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
          <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 15 }}>{formatRange(r.start, r.end, nl)}</Text>
          {!!text(r.start) && (
            <Text style={[{ color: colors.text, fontSize: Math.max(15, s.textSize * 0.8), lineHeight: Math.max(15, s.textSize * 0.8) * 1.5, marginTop: 2 }, scriptStyle(text(r.start), Math.max(15, s.textSize * 0.8))]}>
              {text(r.start)}
              {r.end ? ' …' : ''}
            </Text>
          )}
        </Pressable>
      ))}
      {refs.length > FIRST && !all && (
        <Button size="md" variant="tonal" icon="chevron-down" label={`${t(lang, 'showAll')} (${refs.length})`} onPress={() => setAll(true)} style={{ marginTop: 4 }} />
      )}
      <Text
        onPress={() => Linking.openURL('https://www.openbible.info/labs/cross-references/')}
        accessibilityRole="link"
        style={{ color: colors.muted, fontSize: 12, marginTop: 4, minHeight: 44, paddingVertical: 14 }}
      >
        {XREF_ATTRIBUTION}
      </Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  item: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 8 },
});
