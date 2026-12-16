import { bookName, fromKey, meditationFor, setNote, t } from '@bible/core';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { store } from './content';
import { useMarks } from './marks';
import { useNav } from './nav';
import { useSettings } from './settings';

/**
 * Today's meditation: the verse of the day in five short steps, one per screen. No timers or streaks.
 * A reflection is optional and saved only as a note on that verse, on this device.
 */
export function MeditationScreen() {
  const { s, set, colors } = useSettings();
  const { marks, update } = useMarks();
  const nav = useNav();
  const lang = s.uiLang;
  const med = useMemo(() => meditationFor(new Date()), []);
  const r = fromKey(med.key);
  const version = store.versions().find((v) => v.id === s.version) ?? store.versions()[0]!;
  const [text, setText] = useState('');
  const [step, setStep] = useState(-1);
  const [reflection, setReflection] = useState(marks[med.key]?.note ?? '');
  const [saved, setSaved] = useState(false);
  const steps = med.steps;
  const cur = step >= 0 && step < steps.length ? steps[step]! : null;

  useEffect(() => {
    store.chapter(version.id, r.book, r.chapter).then((vs) => setText(vs[r.verse - 1] ?? ''));
  }, [version.id, r.book, r.chapter, r.verse]);

  const save = () => {
    update((m) => setNote(m, med.key, reflection));
    setSaved(true);
  };
  const ref = `${bookName(r.book, lang)} ${r.chapter}:${r.verse}`;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <View style={styles.top}>
          <Pressable onPress={() => nav.go('home')} style={[styles.back, { backgroundColor: colors.chipBg }]} accessibilityRole="button" accessibilityLabel={t(lang, 'home')}>
            <Text style={{ color: colors.text, fontSize: 18 }}>←</Text>
          </Pressable>
          <Text style={{ color: colors.muted, fontWeight: '700', fontSize: 15, flex: 1 }}>
            {t(lang, 'meditation')} · {t(lang, 'about5min')}
          </Text>
        </View>

        <View style={[styles.verse, { backgroundColor: colors.chipBg }]}>
          <Text style={{ color: colors.text, fontSize: s.textSize * 1.1, lineHeight: s.textSize * 1.75 }}>{text || '…'}</Text>
          <Text style={{ color: colors.accent, fontWeight: '700', marginTop: 10 }}>
            {ref} · {version.abbrev}
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          {step === -1 && (
            <>
              <Text style={{ color: colors.text, fontSize: 18, lineHeight: 26 }}>{t(lang, 'meditationDesc')}.</Text>
              {steps.map((st, i) => (
                <Text key={st.id} style={{ color: colors.text, fontSize: 17, lineHeight: 28 }}>
                  {i + 1}. {st.title[lang]}
                </Text>
              ))}
              <Big colors={colors} label={`${t(lang, 'begin')} →`} onPress={() => setStep(0)} />
            </>
          )}

          {cur && (
            <>
              <Text style={{ color: colors.muted }} accessibilityLiveRegion="polite">{t(lang, 'stepOf', { n: step + 1, total: steps.length })}</Text>
              <View style={styles.dots}>
                {steps.map((st, i) => (
                  <View key={st.id} style={[styles.dot, { backgroundColor: i <= step ? colors.accent : colors.border }]} />
                ))}
              </View>
              <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">{cur.title[lang]}</Text>
              <Text style={{ color: colors.text, fontSize: 19, lineHeight: 29 }}>{cur.body[lang]}</Text>
              {cur.id === 'reflect' && (
                <>
                  <Text style={{ color: colors.muted, marginTop: 6 }}>{t(lang, 'yourReflection')}</Text>
                  <TextInput
                    value={reflection}
                    onChangeText={(v) => (setReflection(v), setSaved(false))}
                    multiline
                    style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.bg }]}
                    accessibilityLabel={t(lang, 'yourReflection')}
                  />
                  {saved && <Text style={{ color: colors.accent }}>✓ {t(lang, 'reflectionSaved')}</Text>}
                </>
              )}
              <View style={styles.nav}>
                <Pressable onPress={() => setStep((n) => n - 1)} style={[styles.ghost, { borderColor: colors.border, backgroundColor: colors.bg }]} accessibilityRole="button">
                  <Text style={{ color: colors.text, fontWeight: '700', fontSize: 17 }}>← {t(lang, 'prevStep')}</Text>
                </Pressable>
                <View style={{ flex: 1.4 }}>
                  <Big
                    colors={colors}
                    label={`${step === steps.length - 1 ? t(lang, 'done') : t(lang, 'nextStep')} →`}
                    onPress={() => {
                      if (cur.id === 'reflect' && reflection.trim() && !saved) save();
                      setStep((n) => n + 1);
                    }}
                  />
                </View>
              </View>
            </>
          )}

          {step >= steps.length && (
            <>
              <Text style={{ fontSize: 44, textAlign: 'center' }}>🕊</Text>
              <Text style={{ color: colors.text, fontSize: 19, textAlign: 'center' }}>{lang === 'ta' ? 'இன்றைய நாள் சமாதானமாக இருப்பதாக.' : 'Go in peace today.'}</Text>
              <Big
                colors={colors}
                label={`${t(lang, 'open')} ${ref}`}
                onPress={() => {
                  set({ book: r.book, chapter: r.chapter, verse: r.verse });
                  nav.go('read');
                }}
              />
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Big({ colors, label, onPress }: { colors: { accent: string; bg: string }; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.big, { backgroundColor: colors.accent }]} accessibilityRole="button">
      <Text style={{ color: colors.bg === '#121416' ? '#0B1A33' : '#FFFFFF', fontWeight: '700', fontSize: 17 }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 16, width: '100%', maxWidth: 640, alignSelf: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  verse: { borderRadius: 16, padding: 18 },
  card: { borderRadius: 16, padding: 18, gap: 10 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { flex: 1, height: 6, borderRadius: 3 },
  title: { fontSize: 26, fontWeight: '800', marginTop: 4 },
  input: { minHeight: 110, borderWidth: 1.5, borderRadius: 12, padding: 12, fontSize: 17, textAlignVertical: 'top' },
  nav: { flexDirection: 'row', gap: 10, marginTop: 6 },
  ghost: { flex: 1, minHeight: 56, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  big: { minHeight: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
});
