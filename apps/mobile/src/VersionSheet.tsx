import { t, type Lang } from '@bible/core';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { store, upcoming } from './content';
import { useSettings } from './settings';
import { Sheet } from './Sheet';

const LANG_LABEL: Record<Lang, string> = { en: 'English', ta: 'தமிழ்' };

/** FR-4 / FR-5: one tap switches version and keeps the verse on screen. */
export function VersionSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { s, set, switchVersion, colors } = useSettings();
  const versions = store.versions();
  const langs: Lang[] = ['en', 'ta'];

  return (
    <Sheet visible={visible} title={t(s.uiLang, 'versions')} onClose={onClose}>
      {langs.map((lang) => {
        const ready = versions.filter((v) => v.lang === lang);
        const soon = upcoming.filter((v) => v.lang === lang);
        if (!ready.length && !soon.length) return null;
        return (
          <View key={lang} style={styles.group}>
            <Text style={[styles.lang, { color: colors.muted }]}>{LANG_LABEL[lang]}</Text>
            {ready.map((v) => {
              const active = v.id === s.version;
              return (
                <Pressable
                  key={v.id}
                  onPress={() => {
                    switchVersion(v.id);
                    onClose();
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[styles.row, { backgroundColor: active ? colors.chipBg : colors.surface, borderColor: active ? colors.accent : colors.border }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.abbrev, { color: colors.text }]}>{v.abbrev}</Text>
                    <Text style={[styles.name, { color: colors.muted }]}>{v.name}</Text>
                    <Text style={[styles.licence, { color: colors.muted }]}>{v.licence}</Text>
                  </View>
                  {!active && (
                    <Pressable
                      onPress={() => {
                        set({ compareWith: v.id });
                        onClose();
                      }}
                      style={[styles.compare, { borderColor: colors.accent }]}
                      accessibilityRole="button"
                      accessibilityLabel={`${t(s.uiLang, 'compare')} ${v.abbrev}`}
                    >
                      <Text style={{ color: colors.accent, fontWeight: '600' }}>{t(s.uiLang, 'compare')}</Text>
                    </Pressable>
                  )}
                </Pressable>
              );
            })}
            {soon.map((v) => (
              <View key={v.id} style={[styles.row, { opacity: 0.6, borderColor: colors.border, backgroundColor: colors.surface }]}>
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
      {s.compareWith && (
        <Pressable onPress={() => set({ compareWith: null })} style={[styles.row, { borderColor: colors.border }]} accessibilityRole="button">
          <Text style={{ color: colors.accent, fontSize: 16, fontWeight: '600' }}>✕ {t(s.uiLang, 'compare')}: {s.compareWith.toUpperCase()}</Text>
        </Pressable>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: 16 },
  lang: { fontSize: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 64, padding: 14, borderRadius: 12, borderWidth: 1.5, marginBottom: 8 },
  abbrev: { fontSize: 20, fontWeight: '700' },
  name: { fontSize: 15, marginTop: 2 },
  licence: { fontSize: 13, marginTop: 2 },
  compare: { minHeight: 48, paddingHorizontal: 14, borderRadius: 24, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
});
