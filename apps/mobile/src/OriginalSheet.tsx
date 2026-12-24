import {
  BOOKS,
  formatRange, fromKey, greekTextFor, lexBucketOf, lexLookup, ORIGINAL_ATTRIBUTION, ORIGINAL_URL, originalLanguage, originalWords, partOfSpeech, t,
  type GreekText, type LexEntry, type OriginalBook, type VerseKey,
} from '@bible/core';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { loadLexicon, loadOriginal } from './remote';
import { useSettings } from './settings';
import { Presence, useLastWhile } from './motion';
import { Sheet, useLastValue } from './Sheet';
import type { Palette } from './theme';

/** The verse in Hebrew or Greek, word by word; tap a word for its lexicon entry. */
export function OriginalSheet({ verseKey: openKey, onClose }: { verseKey: VerseKey | null; onClose: () => void }) {
  // Keep showing the last verse while the sheet slides closed.
  const verseKey = useLastValue(openKey);
  const { s, colors } = useSettings();
  const lang = s.uiLang;
  const nl = useSettings().nameLang; // book names follow the Bible being read
  const ref = verseKey ? fromKey(verseKey) : null;
  const language = ref ? originalLanguage(ref.book) : 'hebrew';
  const [text, setText] = useState<GreekText>(greekTextFor(s.version));
  const [book, setBook] = useState<{ no: number; data: OriginalBook } | null>(null);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const { height } = useWindowDimensions();
  const [entry, setEntry] = useState<LexEntry | null | 'loading'>(null);

  // Reset when a different verse is opened.
  const [forKey, setForKey] = useState(verseKey);
  if (forKey !== verseKey) {
    setForKey(verseKey);
    setPicked(null);
    setEntry(null);
    setFailed(false);
    setText(greekTextFor(s.version));
  }

  const bookNo = ref?.book;
  useEffect(() => {
    if (!bookNo) return;
    let live = true;
    loadOriginal(BOOKS[bookNo - 1]!.osis.toLowerCase())
      .then((data) => live && setBook({ no: bookNo, data }))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [bookNo]);

  const words = verseKey && book && book.no === bookNo ? originalWords(book.data, verseKey, text) : [];
  const loading = !!verseKey && book?.no !== bookNo && !failed;

  const pick = (i: number) => {
    if (picked === i) return setPicked(null);
    setPicked(i);
    const strong = words[i]?.[3];
    if (!strong) return setEntry(null);
    setEntry('loading');
    loadLexicon(lexBucketOf(strong))
      .then((b) => setEntry(lexLookup(b, strong)))
      .catch(() => setEntry(null));
  };
  // The panel fades away showing the last word, so keep that word while it animates out.
  const shownPick = useLastWhile(picked, picked !== null);
  const w = shownPick !== null ? words[shownPick] : undefined;

  // The meaning shows in a panel pinned below the words, so it's in view whichever word was tapped (it used to
  // appear after the last word, off screen on long verses, so a tap seemed to do nothing).
  const meaning = (
    <Presence visible={picked !== null && !!w} from="bottom" distance={16}>
      {w && (
        <ScrollView style={[styles.lex, { borderTopColor: colors.border, maxHeight: height * 0.3 }]} accessibilityLiveRegion="polite">
          {entry === 'loading' && <ActivityIndicator color={colors.accent} />}
          {entry && entry !== 'loading' && (
            <>
              <Text style={{ color: colors.text }}>
                <Text style={{ fontSize: 28 }}>{entry[0]}</Text>
                <Text style={{ color: colors.muted, fontStyle: 'italic' }}>  {entry[1]}</Text>
              </Text>
              <Text style={{ color: colors.muted, marginTop: 4 }}>
                {partOfSpeech(entry[2])} · {t(lang, 'strongs')} {w[3]} · <Text style={{ color: colors.text, fontWeight: '700' }}>{entry[3]}</Text>
              </Text>
              <Text style={{ color: colors.text, fontSize: 15, lineHeight: 22, marginTop: 6 }}>{entry[4]}</Text>
            </>
          )}
          {entry === null && <Text style={{ color: colors.muted }}>{w[2]}</Text>}
        </ScrollView>
      )}
    </Presence>
  );

  return (
    <Sheet visible={openKey !== null} footer={meaning} title={t(lang, 'original')} subtitle={verseKey ? `${formatRange(verseKey, null, nl)} · ${t(lang, language)}` : undefined} onClose={onClose}>
      {language === 'greek' && (
        <View style={styles.row}>
          {(['tr', 'critical'] as const).map((g) => (
            <Pressable
              key={g}
              onPress={() => (setText(g), setPicked(null))}
              accessibilityRole="button"
              accessibilityState={{ selected: text === g }}
              style={[styles.chip, { borderColor: text === g ? colors.accent : colors.border, backgroundColor: text === g ? colors.chipBg : colors.surface }]}
            >
              <Text style={{ color: colors.text, fontWeight: text === g ? '700' : '500' }}>{t(lang, g === 'tr' ? 'textTR' : 'textCritical')}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {loading && <ActivityIndicator style={{ marginVertical: 16 }} color={colors.accent} />}
      {failed && <Text style={{ color: colors.text, fontSize: 16 }}>{t(lang, 'originalOffline')}</Text>}
      {!loading && !failed && words.length === 0 && <Text style={{ color: colors.muted, fontSize: 16 }}>{t(lang, 'noOriginal')}</Text>}
      {words.length > 0 && (
        <>
          <Text style={[styles.hint, { color: colors.muted }]}>{t(lang, 'tapWord')}</Text>
          <View style={[styles.words, { flexDirection: language === 'hebrew' ? 'row-reverse' : 'row' }]}>
            {words.map((wd, i) => (
              <Word key={i} word={wd[0]} translit={wd[1]} gloss={wd[2]} hebrew={language === 'hebrew'} active={picked === i} colors={colors} onPress={() => pick(i)} />
            ))}
          </View>
        </>
      )}
      <Text onPress={() => Linking.openURL(ORIGINAL_URL)} accessibilityRole="link" style={{ color: colors.muted, fontSize: 12, marginTop: 12 }}>
        {ORIGINAL_ATTRIBUTION}
      </Text>
    </Sheet>
  );
}

function Word(props: { word: string; translit: string; gloss: string; hebrew: boolean; active: boolean; colors: Palette; onPress: () => void }) {
  const { word, translit, gloss, hebrew, active, colors, onPress } = props;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${translit}, ${gloss}`}
      accessibilityState={{ selected: active }}
      style={[styles.word, { borderColor: active ? colors.accent : colors.border, backgroundColor: active ? colors.chipBg : colors.surface }]}
    >
      <Text style={{ color: colors.text, fontSize: hebrew ? 26 : 22, writingDirection: hebrew ? 'rtl' : 'ltr' }}>{word}</Text>
      <Text style={{ color: colors.muted, fontSize: 13, fontStyle: 'italic' }}>{translit}</Text>
      <Text style={{ color: colors.text, fontSize: 13, textAlign: 'center', maxWidth: 120 }}>{gloss}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  hint: { fontSize: 14, marginBottom: 8 },
  words: { flexWrap: 'wrap', gap: 6 },
  word: { alignItems: 'center', minWidth: 56, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1 },
  lex: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12, paddingBottom: 12, marginTop: 8, flexGrow: 0 },
});
