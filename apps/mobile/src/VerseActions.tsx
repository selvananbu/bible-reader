import { Ionicons } from '@expo/vector-icons';
import { BOOKS, formatShare, HIGHLIGHTS, needsNotice, setHighlight, setNote, t, toggleBookmark, toKey, type Highlight, type VersionInfo } from '@bible/core';
import * as Clipboard from 'expo-clipboard';
import { passageUrl } from './remote';
import { guard, shareGuarded } from './overlay';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SWATCH, useMarks } from './marks';
import { Button, ButtonRow, KEEP_WORDS, SHARE_ICON } from './ui';
import { Presence, useLastWhile } from './motion';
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
  const { width } = useWindowDimensions();
  const lang = s.uiLang;
  const [toast, setToast] = useState<string | null>(null);
  const toastText = useLastWhile(toast, !!toast);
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


  const actions: ActionSpec[] = [
    { key: 'bookmark', icon: allBookmarked ? 'bookmark' : 'bookmark-outline', label: t(lang, 'bookmark'), active: allBookmarked, onPress: () => update((m) => toggleBookmark(m, keys)) },
    ...(single
      ? ([
          { key: 'note', icon: marks[single]?.note ? 'document-text' : 'document-text-outline', label: t(lang, 'note'), active: !!marks[single]?.note, onPress: () => { setDraft(marks[single]?.note ?? ''); setNoteOpen(true); } },
          { key: 'xrefs', icon: 'link-outline', label: t(lang, 'crossRefsShort'), onPress: () => setXrefKey(single) },
          { key: 'original', icon: 'language-outline', label: t(lang, 'original'), onPress: () => setOrigKey(single) },
          { key: 'insights', icon: 'bulb-outline', label: t(lang, 'insightsShort'), onPress: () => setPeopleKey(single) },
        ] as ActionSpec[])
      : ([{ key: 'copy', icon: 'copy-outline', label: t(lang, 'copy'), onPress: copy }] as ActionSpec[])),
    { key: 'share', icon: SHARE_ICON, label: t(lang, 'share'), onPress: share },
  ];
  // Pick the layout from the real width of the longest label in this language and font size (so it holds for
  // Tamil fonts and larger system text too): one row at 12pt, else one row at 11pt, else two even rows at 12pt.
  // Every label in the bar always has the same size; none is shrunk on its own.
  const [labelW, setLabelW] = useState<Record<string, number>>({});
  const widths = actions.map((a) => labelW[a.label] ?? 0);
  const measured = widths.every((w) => w > 0);
  const cell = (Math.min(width, MAX_W + 24) - 24) / actions.length;
  // Fits when every label sits inside its own cell and neighbouring labels keep a clear gap between them.
  const fits = (size: number) => {
    const k = size / LABEL;
    return widths.every((w, i) => w * k + 4 <= cell && (i === 0 || cell - ((widths[i - 1]! + w) * k) / 2 >= MIN_GAP));
  };
  const perRow = !measured || fits(LABEL) || fits(LABEL_SMALL) ? actions.length : Math.ceil(actions.length / 2);
  const labelSize = !measured || perRow < actions.length || fits(LABEL) ? LABEL : LABEL_SMALL;
  const rows: ActionSpec[][] = [];
  for (let i = 0; i < actions.length; i += perRow) rows.push(actions.slice(i, i + perRow));

  return (
    <View style={[styles.bar, { backgroundColor: colors.surface, borderTopColor: colors.border, paddingBottom: insets.bottom + 8 }]}>
      <Presence visible={!!toast} fill from="bottom" distance={8}>
        <View style={[styles.toast, { backgroundColor: colors.text }]} accessibilityLiveRegion="polite">
          <Text style={{ color: colors.bg, fontWeight: '600' }}>{toastText}</Text>
        </View>
      </Presence>
      <View style={styles.row}>
        <Text style={[styles.count, { color: colors.muted }, KEEP_WORDS]} numberOfLines={2} maxFontSizeMultiplier={1.15}>
          {selected.length} {t(lang, 'selected')}
        </Text>
        <View style={styles.swatches}>
          {HIGHLIGHTS.map((c) => {
            const on = sharedColor === c;
            return (
              <Pressable
                key={c}
                onPress={guard(() => color(c))}
                accessibilityRole="button"
                accessibilityLabel={on ? t(lang, 'removeHighlight') : `${t(lang, 'highlight')}: ${t(lang, `color_${c}`)}`}
                accessibilityState={{ selected: on }}
                style={styles.swatchHit}
              >
                {({ pressed }) => (
                  <View style={[styles.ring, { borderColor: on ? colors.text : 'transparent', transform: [{ scale: pressed ? 0.92 : 1 }] }]}>
                    <View style={[styles.swatch, { backgroundColor: SWATCH[c] }]}>
                      {on && <Ionicons name="checkmark" size={18} color="#1A1C1E" />}
                    </View>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
        <Pressable
          onPress={guard(onClear)}
          hitSlop={4}
          style={({ pressed }) => [styles.close, { backgroundColor: pressed ? colors.border : colors.chipBg }]}
          accessibilityRole="button"
          accessibilityLabel={t(lang, 'clearSelection')}
        >
          <Ionicons name="close" size={22} color={colors.text} />
        </Pressable>
      </View>
      {/* Invisible copies of the labels at their natural width, used only to choose the layout above. */}
      <View style={styles.measure} pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {actions.map((a) => (
          <Text
            key={a.key}
            style={styles.label}
            onLayout={(e) => {
              const w = Math.ceil(e.nativeEvent.layout.width);
              setLabelW((m) => (m[a.label] === w ? m : { ...m, [a.label]: w }));
            }}
          >
            {a.label}
          </Text>
        ))}
      </View>
      {rows.map((row, i) => (
        <View key={i} style={[styles.row, styles.actions]}>
          {row.map((a) => (
            <Btn colors={colors} size={labelSize} {...a} key={a.key} />
          ))}
          {/* Keep the second row's buttons the same width as the first. */}
          {Array.from({ length: perRow - row.length }, (_, k) => <View key={`pad${k}`} style={styles.btn} />)}
        </View>
      ))}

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

type IconName = keyof typeof Ionicons.glyphMap;
interface ActionSpec {
  key: string;
  icon: IconName;
  label: string;
  onPress: () => void;
  active?: boolean;
}

const MAX_W = 760;
/** Label sizes: 12pt normally; 11pt (the tab bar's size) when that keeps six actions on one row. */
const LABEL = 13;
const LABEL_SMALL = 12;
/** Smallest space between two neighbouring labels, so words never run together. */
const MIN_GAP = 16;

/** Borderless action, the same shape as the tab bar: icon in a soft pill, label underneath. */
function Btn({ icon, label, onPress, active, colors, size }: ActionSpec & { colors: Palette; size: number }) {
  const tint = active ? colors.accent : colors.text;
  return (
    <Pressable onPress={guard(onPress)} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!active }} style={styles.btn}>
      {({ pressed }) => (
        <>
          <View style={[styles.pill, { backgroundColor: active || pressed ? colors.chipBg : 'transparent' }]}>
            <Ionicons name={icon} size={22} color={tint} />
          </View>
          <Text style={[styles.label, { color: tint, fontSize: size, lineHeight: Math.round(size * 1.4) }]} numberOfLines={1}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, paddingTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', width: '100%', maxWidth: MAX_W, alignSelf: 'center' },
  count: { flexShrink: 1, minWidth: 0, fontSize: 14, lineHeight: 18, fontWeight: '600', marginRight: 4 },
  swatches: { flex: 1, flexShrink: 0, flexDirection: 'row', justifyContent: 'center' },
  swatchHit: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  ring: { width: 38, height: 38, borderRadius: 19, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,0.18)' },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  actions: { marginTop: 4 },
  btn: { flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: 0 },
  pill: { width: 52, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: LABEL, lineHeight: Math.round(LABEL * 1.4), fontWeight: '600', textAlign: 'center' },
  measure: { position: 'absolute', left: 0, top: 0, opacity: 0, alignItems: 'flex-start' },
  toast: { position: 'absolute', top: -44, alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  input: { minHeight: 120, borderWidth: 1, borderRadius: 12, padding: 12, textAlignVertical: 'top' },
});
