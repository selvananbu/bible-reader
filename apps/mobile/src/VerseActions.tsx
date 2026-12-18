import { Ionicons } from '@expo/vector-icons';
import { BOOKS, formatShare, HIGHLIGHTS, needsNotice, setHighlight, setNote, t, toggleBookmark, toKey, type Highlight, type VersionInfo } from '@bible/core';
import * as Clipboard from 'expo-clipboard';
import { passageUrl } from './remote';
import { guard, shareGuarded } from './overlay';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SWATCH, useMarks } from './marks';
import { Button, ButtonRow } from './ui';
import { useSettings } from './settings';
import { Sheet } from './Sheet';
import { CrossRefsSheet } from './CrossRefsSheet';
import { OriginalSheet } from './OriginalSheet';
import { InsightsSheet } from './InsightsSheet';
import type { Palette } from './theme';

interface Props {
  book: number;
  chapter: number;
  selected: number[];
  verses: string[];
  version: VersionInfo;
  /** Study tool to open straight away (from Home). */
  initialTool?: 'xrefs' | 'original' | null;
  onClear: () => void;
}

/** Bottom bar for selected verses: highlight, bookmark, note, links, original, people, share (copy for several verses). */
export function VerseActions({ book, chapter, selected, verses, version, initialTool, onClear }: Props) {
  const { s, colors } = useSettings();
  const { marks, update } = useMarks();
  const insets = useSafeAreaInsets();
  const lang = s.uiLang;
  const [toast, setToast] = useState<string | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const firstKey = toKey({ book, chapter, verse: selected[0] ?? 1 });
  const [xrefKey, setXrefKey] = useState<number | null>(initialTool === 'xrefs' ? firstKey : null);
  const [origKey, setOrigKey] = useState<number | null>(initialTool === 'original' ? firstKey : null);
  const [peopleKey, setPeopleKey] = useState<number | null>(null);
  const keys = selected.map((v) => toKey({ book, chapter, verse: v }));
  const single = keys.length === 1 ? keys[0]! : null;
  const allBookmarked = keys.every((k) => marks[k]?.bookmark);
  const first = marks[keys[0]!]?.highlight;
  const sharedColor = first && keys.every((k) => marks[k]?.highlight === first) ? first : undefined;

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 1600);
    return () => clearTimeout(id);
  }, [toast]);

  const text = () =>
    formatShare({
      book,
      chapter,
      verses: selected.map((n) => ({ n, text: verses[n - 1] ?? '' })),
      lang,
      versionAbbrev: version.abbrev,
      notice: needsNotice(version.licence) ? (version.shareCredit ?? version.attribution) : undefined,
      url: passageUrl(version.id, BOOKS[book - 1]!.osis, chapter, Math.min(...selected)),
    });

  const color = (c: Highlight) => update((m) => setHighlight(m, keys, sharedColor === c ? null : c));
  const copy = async () => {
    await Clipboard.setStringAsync(text());
    setToast(t(lang, 'copied'));
  };
  const share = () => shareGuarded({ message: text() });


  return (
    <View style={[styles.bar, { backgroundColor: colors.surface, borderTopColor: colors.border, paddingBottom: insets.bottom + 10 }]}>
      {toast && (
        <View style={[styles.toast, { backgroundColor: colors.text }]} accessibilityLiveRegion="polite">
          <Text style={{ color: colors.bg, fontWeight: '600' }}>{toast}</Text>
        </View>
      )}
      <View style={styles.row}>
        <Text style={[styles.count, { color: colors.muted }]}>
          {selected.length} {t(lang, 'selected')}
        </Text>
        {HIGHLIGHTS.map((c) => (
          <Pressable
            key={c}
            onPress={guard(() => color(c))}
            accessibilityRole="button"
            accessibilityLabel={sharedColor === c ? t(lang, 'removeHighlight') : `${t(lang, 'highlight')}: ${t(lang, `color_${c}`)}`}
            hitSlop={4}
            style={[styles.swatch, { backgroundColor: SWATCH[c], borderColor: sharedColor === c ? colors.text : colors.border, borderWidth: sharedColor === c ? 3 : 2 }]}
          />
        ))}
        <View style={{ flex: 1 }} />
        <Pressable onPress={guard(onClear)} style={[styles.close, { borderColor: colors.border }]} accessibilityRole="button" accessibilityLabel={t(lang, 'clearSelection')}>
          <Text style={{ color: colors.text, fontSize: 18 }}>✕</Text>
        </Pressable>
      </View>
      <View style={[styles.row, { marginTop: 10 }]}>
        <Btn colors={colors} icon={allBookmarked ? 'star' : 'star-outline'} label={t(lang, 'bookmark')} active={allBookmarked} onPress={() => update((m) => toggleBookmark(m, keys))} />
        {single && (
          <Btn
            colors={colors}
            icon="create-outline"
            label={t(lang, 'note')}
            onPress={() => {
              setDraft(marks[single]?.note ?? '');
              setNoteOpen(true);
            }}
          />
        )}
        {single && <Btn colors={colors} icon="swap-horizontal" label={t(lang, 'crossRefsShort')} onPress={() => setXrefKey(single)} />}
        {single && <Btn colors={colors} glyph="א" label={t(lang, 'original')} onPress={() => setOrigKey(single)} />}
        {single && <Btn colors={colors} icon="bulb-outline" label={t(lang, 'insightsShort')} onPress={() => setPeopleKey(single)} />}
        {!single && <Btn colors={colors} icon="copy-outline" label={t(lang, 'copy')} onPress={copy} />}
        <Btn colors={colors} icon="share-outline" label={t(lang, 'share')} onPress={share} />
      </View>

      <OriginalSheet verseKey={origKey} onClose={() => setOrigKey(null)} />
      <InsightsSheet
        verseKey={peopleKey}
        onClose={() => setPeopleKey(null)}
        onOpen={() => {
          setPeopleKey(null);
          onClear();
        }}
      />
      <CrossRefsSheet
        verseKey={xrefKey}
        onClose={() => setXrefKey(null)}
        onOpen={() => {
          setXrefKey(null);
          onClear();
        }}
      />
      <Sheet visible={noteOpen} title={t(lang, 'note')} onClose={() => setNoteOpen(false)}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder={t(lang, 'notePlaceholder')}
          placeholderTextColor={colors.muted}
          multiline
          autoFocus
          style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface, fontSize: Math.max(16, s.textSize * 0.85) }]}
          accessibilityLabel={t(lang, 'note')}
        />
        <ButtonRow style={{ marginTop: 12 }}>
          <Button label={t(lang, 'cancel')} onPress={() => setNoteOpen(false)} />
          <Button
            variant="primary"
            label={t(lang, 'save')}
            onPress={() => {
              if (single) update((m) => setNote(m, single, draft));
              setNoteOpen(false);
            }}
          />
        </ButtonRow>
      </Sheet>
    </View>
  );
}

function Btn({ icon, glyph, label, onPress, active, colors }: { icon?: keyof typeof Ionicons.glyphMap; glyph?: string; label: string; onPress: () => void; active?: boolean; colors: Palette }) {
  const tint = active ? colors.accent : colors.text;
  return (
    <Pressable
      onPress={guard(onPress)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!active }}
      style={({ pressed }) => [styles.btn, { borderColor: active ? colors.accent : colors.border, backgroundColor: active ? colors.chipBg : colors.bg, opacity: pressed ? 0.7 : 1 }]}
    >
      <View style={styles.iconBox}>
        {icon ? <Ionicons name={icon} size={22} color={tint} /> : <Text style={[styles.glyph, { color: tint }]}>{glyph}</Text>}
      </View>
      <Text style={[styles.label, { color: colors.text }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, paddingTop: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, width: '100%', maxWidth: 760, alignSelf: 'center' },
  count: { fontSize: 14, fontWeight: '600', marginRight: 4 },
  swatch: { width: 36, height: 36, borderRadius: 18 },
  close: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  btn: { flex: 1, height: 64, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, gap: 4 },
  iconBox: { height: 24, alignItems: 'center', justifyContent: 'center' },
  glyph: { fontSize: 20, lineHeight: 24, fontWeight: '600' },
  label: { fontSize: 11, lineHeight: 13, fontWeight: '600', textAlign: 'center' },
  toast: { position: 'absolute', top: -44, alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  input: { minHeight: 120, borderWidth: 1, borderRadius: 12, padding: 12, textAlignVertical: 'top' },
});
