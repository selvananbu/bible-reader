import { bookName, t, type Lang, type VersionInfo } from '@bible/core';
import { Ionicons } from '@expo/vector-icons';
import { useLayoutEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, type TextLayoutEvent } from 'react-native';
import { guard } from './overlay';
import { SINGLE_LANGUAGE } from './variant';
import { useSettings } from './settings';
import { isTamil, TAMIL_FONT_BOLD } from './theme';

/*
 * The top bars' chips (Home and the reader share them): round 44 px buttons, one job each.
 * Long book names never leave the screen, never end in "…" and never split a word: they wrap between words onto
 * at most two lines, and only if the longest word still doesn't fit does the text step down a little.
 */

const MAX_SCALE = 1.15; // book and version chips follow the phone's text size, up to this much (room is tight)
const AA_SCALE = 1.3;
const pressed = ({ pressed: p }: { pressed: boolean }) => (p ? { opacity: 0.7 } : null);

/** "1 Thessalonians" keeps its number with the name (no-break space), so a lone "1" never sits on its own line. */
export const bookLabel = (book: number, lang: Lang) => bookName(book, lang).replace(/^([123]) /, '$1\u00A0');
export const chipLabel = (v: Pick<VersionInfo, 'abbrev' | 'short'>) => v.short ?? v.abbrev;

/** Base text size by phone width; Tamil one size smaller. */
const sizeFor = (width: number, tamil: boolean) => (width >= 390 ? 17 : width >= 360 ? 16 : 15) - (tamil ? 1 : 0);

export function AaButton({ onPress }: { onPress: () => void }) {
  const { s, colors } = useSettings();
  return (
    <Pressable
      onPress={guard(onPress)}
      style={(st) => [styles.round, { backgroundColor: colors.chipBg }, pressed(st)]}
      accessibilityRole="button"
      accessibilityLabel={t(s.uiLang, 'settings')}
      accessibilityHint={t(s.uiLang, SINGLE_LANGUAGE ? 'settingsHintNoLang' : 'settingsHint')}
    >
      <Text style={[styles.aa, { color: colors.text }]} maxFontSizeMultiplier={AA_SCALE}>
        Aa
      </Text>
    </Pressable>
  );
}

export function BookChip({ book, chapter, width, onPress }: { book: number; chapter: number; width: number; onPress: () => void }) {
  const { s, colors } = useSettings();
  const lang = s.uiLang;
  // No-break space: the chapter number never ends up alone on the second line.
  const nl = useSettings().nameLang; // book names follow the Bible being read
  const label = `${bookLabel(book, nl)}\u00A0${chapter}`;
  const tamil = isTamil(label);
  const base = sizeFor(width, tamil);
  // The fit loop only steps down when the name doesn't fit, so only the very longest names (Acts in Tamil, in
  // compare mode on a small phone) ever reach these floors.
  const floor = tamil ? 11 : 13;
  const key = `${label}|${width}`;
  const [fit, setFit] = useState<{ key: string; size: number }>({ key, size: base });
  const size = fit.key === key ? fit.size : base; // a new label or width starts again from the base size
  const shrink = () => size > floor && setFit({ key, size: size - 1 });

  // Native: the lines the text actually broke into. Bad if more than two, or if a line ended inside a word.
  const onTextLayout = (e: TextLayoutEvent) => {
    const lines: string[] = e.nativeEvent.lines.map((l: { text: string }) => l.text);
    const brokeWord = lines.slice(0, -1).some((l: string, i: number) => !/\s$/.test(l) && !/^\s/.test(lines[i + 1] ?? ''));
    if (lines.length > 2 || brokeWord) shrink();
  };
  // Web preview: onTextLayout doesn't fire, so measure the rendered line boxes instead.
  const ref = useRef<ComponentRef<typeof Text>>(null);
  useLayoutEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = ref.current as unknown as HTMLElement | null;
    if (!el?.firstChild) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    const tops = new Set(Array.from(range.getClientRects()).map((r) => Math.round(r.top)));
    const tooWide = el.scrollWidth > el.clientWidth + 1;
    if (tops.size > 2 || tooWide) shrink();
  });

  const lineHeight = Math.round(size * (tamil ? 1.3 : 1.22));
  return (
    <Pressable
      onPress={guard(onPress)}
      style={(st) => [styles.chip, styles.bookChip, width < 360 && styles.chipNarrow, { backgroundColor: colors.chipBg }, pressed(st)]}
      accessibilityRole="button"
      accessibilityLabel={`${bookName(book, nl)} ${chapter}. ${t(lang, 'chooseBook')}`}
    >
      <Text
        ref={ref}
        onTextLayout={onTextLayout}
        maxFontSizeMultiplier={MAX_SCALE}
        textBreakStrategy="simple"
        android_hyphenationFrequency="none"
        style={[
          { color: colors.text, fontSize: size, lineHeight, fontWeight: '700' },
          tamil && { fontFamily: TAMIL_FONT_BOLD, fontWeight: 'normal' },
          Platform.OS === 'web' && ({ wordBreak: 'keep-all', overflowWrap: 'normal' } as object),
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function VersionChip({
  current,
  other,
  width,
  onPress,
  onLongPress,
}: {
  current: VersionInfo;
  other?: VersionInfo | null;
  width: number;
  onPress: () => void;
  onLongPress?: () => void;
}) {
  const { s, colors } = useSettings();
  const lang = s.uiLang;
  const a11y = other
    ? `${t(lang, 'versions')}: ${current.abbrev}, ${t(lang, 'comparing')} ${other.abbrev}`
    : `${t(lang, 'versions')}: ${current.abbrev}`;
  const stacked = !!other && width < 600; // phones: "KJV" over "+ BSB"
  const caret = other ? width >= 390 : width >= 360;
  const one = other ? `${chipLabel(current)} + ${chipLabel(other)}` : chipLabel(current);
  const size = sizeFor(width, isTamil(one));
  const font = (text: string, px: number, weight: '700' | '600') =>
    isTamil(text) ? { fontFamily: TAMIL_FONT_BOLD, fontSize: px - 1, fontWeight: 'normal' as const } : { fontSize: px, fontWeight: weight };
  return (
    <Pressable
      onPress={guard(onPress)}
      onLongPress={onLongPress ? guard(onLongPress) : undefined}
      style={(st) => [styles.chip, styles.versionChip, width < 360 && styles.chipNarrow, { backgroundColor: colors.chipBg }, pressed(st)]}
      accessibilityRole="button"
      accessibilityLabel={a11y}
    >
      {stacked ? (
        <>
          <Text maxFontSizeMultiplier={MAX_SCALE} style={{ alignItems: 'flex-start' } as object}>
            <Text style={[{ color: colors.text, lineHeight: 18 }, font(chipLabel(current), 15, '700')]}>{chipLabel(current)}</Text>
            {'\n'}
            <Text style={[{ color: colors.muted, lineHeight: 18 }, font(chipLabel(other!), 14, '600')]}>{`+ ${chipLabel(other!)}`}</Text>
          </Text>
        </>
      ) : (
        <Text maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} style={[{ color: colors.text }, font(one, size, '700')]}>
          {one}
        </Text>
      )}
      {caret && <Ionicons name="chevron-down" size={16} color={colors.text} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  aa: { fontSize: 17, fontWeight: '700' },
  chip: { minHeight: 44, paddingVertical: 2, borderRadius: 22, paddingHorizontal: 12, justifyContent: 'center' },
  chipNarrow: { paddingHorizontal: 10 },
  bookChip: { flexShrink: 1, minWidth: 0 },
  versionChip: { flexShrink: 0, minWidth: 56, flexDirection: 'row', alignItems: 'center', gap: 4 },
});
