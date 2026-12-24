import { t, type Lang } from '@bible/core';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { store, upcoming } from './content';
import { Button } from './ui';
import { useSettings } from './settings';
import { Sheet } from './Sheet';
import { LANGS, SINGLE_LANGUAGE } from './variant';

const LANG_LABEL: Record<Lang, string> = { en: 'English', ta: 'தமிழ்' };

/** FR-4 / FR-5: one tap switches version and keeps the verse on screen. */
export function VersionSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { s, set, switchVersion, colors } = useSettings();
  const versions = store.versions();
  const langs = LANGS;

  return (
    <Sheet visible={visible} title={t(s.uiLang, 'versions')} onClose={onClose}>
      {langs.map((lang) => {
        const ready = versions.filter((v) => v.lang === lang);
        const soon = upcoming.filter((v) => v.lang === lang);
        if (!ready.length && !soon.length) return null;
        return (
          <View key={lang} style={styles.group}>
            {!SINGLE_LANGUAGE && <Text style={[styles.lang, { color: colors.muted }]}>{LANG_LABEL[lang]}</Text>}
            {ready.map((v) => {
              const active = v.id === s.version;
              const comparing = !active && v.id === s.compareWith;
              return (
                <View
                  key={v.id}
                  style={[
                    styles.row,
                    {
                      backgroundColor: active || comparing ? colors.chipBg : colors.surface,
                      borderColor: active || comparing ? colors.accent : colors.border,
                      borderStyle: comparing ? 'dashed' : 'solid',
                    },
                  ]}
                >
                  {/* The card reads this version; its Compare / stop button is a sibling, so screen readers reach both. */}
                  <Pressable
                    onPress={() => {
                      switchVersion(v.id);
                      onClose();
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`${v.abbrev}, ${v.name}${active ? `, ${t(s.uiLang, 'readingNow')}` : comparing ? `, ${t(s.uiLang, 'comparing')}` : ''}`}
                    // At least 180 wide: at large system font the Compare button wraps below rather than squeezing
                    // the description until its words split.
                    style={{ flexGrow: 1, flexShrink: 1, flexBasis: 180, minHeight: 44, justifyContent: 'center' }}
                  >
                    <View style={styles.titleRow}>
                      <Text style={[styles.abbrev, { color: colors.text }]}>{v.abbrev}</Text>
                      {active && (
                        <View style={[styles.badge, { backgroundColor: colors.accent }]}>
                          <Ionicons name="checkmark" size={14} color={colors.bg} />
                          <Text style={[styles.badgeText, { color: colors.bg }]}>{t(s.uiLang, 'readingNow')}</Text>
                        </View>
                      )}
                      {comparing && (
                        <View style={[styles.badge, { borderWidth: 1.5, borderColor: colors.accent }]}>
                          <Ionicons name="git-compare-outline" size={14} color={colors.accent} />
                          <Text style={[styles.badgeText, { color: colors.accent }]}>{t(s.uiLang, 'comparing')}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.name, { color: colors.muted }]}>{v.name}</Text>
                    <Text style={[styles.licence, { color: colors.muted }]}>{v.licence}</Text>
                  </Pressable>
                  {!active && !comparing && (
                    <Button
                      size="md"
                      variant="tonal"
                      label={t(s.uiLang, 'compare')}
                      accessibilityLabel={`${t(s.uiLang, 'compare')} ${v.abbrev}`}
                      onPress={() => {
                        set({ compareWith: v.id });
                        onClose();
                      }}
                      style={{ alignSelf: 'center' }}
                    />
                  )}
                  {comparing && (
                    <Pressable
                      onPress={() => set({ compareWith: null })}
                      accessibilityRole="button"
                      accessibilityLabel={`${t(s.uiLang, 'stopComparing')} ${v.abbrev}`}
                      style={[styles.stop, { borderColor: colors.accent }]}
                      hitSlop={6}
                    >
                      <Ionicons name="close" size={22} color={colors.accent} />
                    </Pressable>
                  )}
                </View>
              );
            })}
            {soon.map((v) => (
              <View key={v.id} style={[styles.row, { borderColor: colors.border, borderStyle: 'dashed', backgroundColor: colors.bg }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.abbrev, { color: colors.text }]}>{v.abbrev}</Text>
                  <Text style={[styles.name, { color: colors.muted }]}>{v.name}</Text>
                  <Text style={[styles.licence, { color: colors.muted }]}>{lang === 'ta' ? 'விரைவில் வரும்' : 'Coming soon'}</Text>
                </View>
              </View>
            ))}
          </View>
        );
      })}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: 16 },
  lang: { fontSize: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, rowGap: 8, alignItems: 'center', minHeight: 64, padding: 14, borderRadius: 12, borderWidth: 1.5, marginBottom: 8 },
  abbrev: { fontSize: 20, fontWeight: '700' },
  titleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  badgeText: { fontSize: 13, fontWeight: '700' },
  stop: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginLeft: 8, alignSelf: 'center' },
  name: { fontSize: 15, marginTop: 2 },
  licence: { fontSize: 13, marginTop: 2 },
});
