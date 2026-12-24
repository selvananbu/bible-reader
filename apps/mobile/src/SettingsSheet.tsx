import { LEGAL_PAGES, t, type Lang } from '@bible/core';
import { Linking, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { SITE } from './remote';
import { useSettings } from './settings';
import { Sheet } from './Sheet';
import { scriptStyle, type Palette, type ThemeMode } from './theme';
import { SINGLE_LANGUAGE } from './variant';
import { allowOnTime, askNotificationPermission, onTimeAllowed, reminderLang, reminderVersion, scheduleDailyVerses } from './notifications';
import { useEffect, useState } from 'react';
import { Button } from './ui';

/** FR-6 themes, FR-10 text size, FR-3 UI language. Changes apply live and persist. */
export function SettingsSheet({ visible, onClose, notifyDenied }: { visible: boolean; onClose: () => void; notifyDenied?: boolean }) {
  const { s, set, colors, switchLanguage, scheme } = useSettings();
  const lang = s.uiLang;
  // Android 12+: without "Alarms & reminders" the morning verse can arrive late, so offer to allow it.
  const [onTime, setOnTime] = useState(true);
  useEffect(() => {
    if (visible && s.dailyVerse) onTimeAllowed().then(setOnTime).catch(() => {});
  }, [visible, s.dailyVerse]);
  // Under 400 wide the four theme choices sit in a 2×2 grid, so a long Tamil name never wraps onto a row alone.
  const grid = useWindowDimensions().width < 400;
  const themes: [ThemeMode, Parameters<typeof t>[1]][] = [
    ['system', 'themeSystem'],
    ['light', 'themeLight'],
    ['dark', 'themeDark'],
    ['sepia', 'themeSepia'],
  ];
  const langs: [Lang, string][] = [
    ['en', 'English'],
    ['ta', 'தமிழ்'],
  ];

  return (
    <Sheet visible={visible} title={t(lang, 'settings')} onClose={onClose}>
      <Text style={[styles.label, { color: colors.muted }]}>{t(lang, 'theme')}</Text>
      <View style={styles.row}>
        {themes.map(([mode, key]) => (
          <Option colors={colors} key={mode} active={s.theme === mode} label={t(lang, key)} onPress={() => set({ theme: mode })} style={grid ? styles.half : null} />
        ))}
      </View>

      <Text style={[styles.label, { color: colors.muted }]}>{t(lang, 'textSize')}</Text>
      <View style={styles.row}>
        <Option colors={colors} active={false} label="A−" a11y={t(lang, 'smallerText')} onPress={() => set({ textSize: Math.max(14, s.textSize - 2) })} />
        <Text style={{ color: colors.text, fontSize: s.textSize, minWidth: 64, textAlign: 'center' }}>{s.textSize}</Text>
        <Option colors={colors} active={false} label="A+" a11y={t(lang, 'largerText')} onPress={() => set({ textSize: Math.min(36, s.textSize + 2) })} />
      </View>

      {!SINGLE_LANGUAGE && (
        <>
      <Text style={[styles.label, { color: colors.muted }]}>{t(lang, 'uiLanguage')}</Text>
      <View style={styles.row}>
        {langs.map(([l, label]) => (
          <Option colors={colors} key={l} active={lang === l} label={label} onPress={() => switchLanguage(l)} />
        ))}
      </View>
        </>
      )}

      {Platform.OS !== 'web' && (
        <>
      <Text style={[styles.label, { color: colors.muted }]}>{t(lang, 'dailyVerse')}</Text>
      <View style={styles.row}>
        <Option
          colors={colors}
          active={s.dailyVerse}
          label={t(lang, 'on')}
          onPress={async () => {
            // Ask now, while the person is looking at this switch; the app then sets the reminders (Shell).
            if (!s.dailyVerse) await askNotificationPermission(lang).catch(() => false);
            set({ dailyVerse: true });
          }}
        />
        <Option colors={colors} active={!s.dailyVerse} label={t(lang, 'off')} onPress={() => set({ dailyVerse: false })} />
      </View>
      {s.dailyVerse && (
        <>
          <Text style={[styles.label, { color: colors.muted }]}>{t(lang, 'notifyAt')}</Text>
          <View style={styles.row}>
            <Option colors={colors} active={false} label="−" a11y={t(lang, 'earlier')} onPress={() => set({ notifyHour: (s.notifyHour + 23) % 24 })} />
            <Text style={{ color: colors.text, fontSize: 20, minWidth: 80, textAlign: 'center' }}>{`${String(s.notifyHour).padStart(2, '0')}:00`}</Text>
            <Option colors={colors} active={false} label="+" a11y={t(lang, 'later')} onPress={() => set({ notifyHour: (s.notifyHour + 1) % 24 })} />
          </View>
          {notifyDenied && (
            <View style={{ marginTop: 12, gap: 10 }}>
              <Text style={[{ color: scheme === 'dark' ? '#F2797B' : '#C62828', fontSize: 15 }, scriptStyle(t(lang, 'notificationsDenied'), 15, false, 1.6)]}>{t(lang, 'notificationsDenied')}</Text>
              {/* Android stops showing the permission prompt after two refusals: the phone's settings are the way back. */}
              <Button label={t(lang, 'openPhoneSettings')} icon="settings-outline" onPress={() => Linking.openSettings().catch(() => {})} />
            </View>
          )}
          {!onTime && !notifyDenied && (
            <View style={{ marginTop: 12, gap: 10 }}>
              <Text style={[{ color: colors.text, fontSize: 15 }, scriptStyle(t(lang, 'onTimeHint'), 15, false, 1.6)]}>{t(lang, 'onTimeHint')}</Text>
              <Button
                label={t(lang, 'onTimeAllow')}
                icon="alarm-outline"
                onPress={async () => {
                  const ok = await allowOnTime();
                  setOnTime(ok);
                  // Alarms set before the permission stay approximate: set them again now.
                  if (ok) await scheduleDailyVerses({ enabled: true, hour: s.notifyHour, versionId: reminderVersion(s.version), lang: reminderLang(s.version) }).catch(() => 'off');
                }}
              />
            </View>
          )}
        </>
      )}
        </>
      )}

      <Pressable
        onPress={() => {
          onClose();
          set({ onboarded: false });
        }}
        accessibilityRole="button"
        style={{ minHeight: 48, justifyContent: 'center', marginTop: 16 }}
      >
        <Text style={{ color: colors.accent, fontSize: 16, fontWeight: '600' }}>{t(lang, 'tourAgain')}</Text>
      </Pressable>
      <Text style={[styles.label, { color: colors.muted }]}>{t(lang, 'aboutAndLegal')}</Text>
      {LEGAL_PAGES.map((p) => (
        <Pressable
          key={p.path}
          onPress={() => Linking.openURL(`${SITE}${p.path}`)}
          accessibilityRole="link"
          style={[styles.linkRow, { borderBottomColor: colors.border }]}
        >
          <Text style={{ color: colors.text, fontSize: 17, flex: 1 }}>{t(lang, p.label)}</Text>
          <Text style={{ color: colors.muted, fontSize: 17 }} accessibilityElementsHidden importantForAccessibility="no">↗</Text>
        </Pressable>
      ))}
      <Text style={[styles.footer, { color: colors.muted }]}>{t(lang, 'noAds')}</Text>
    </Sheet>
  );
}

function Option({ active, label, a11y, onPress, colors, style }: { active: boolean; label: string; a11y?: string; onPress: () => void; colors: Palette; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={a11y ?? label}
      style={[styles.option, style, { backgroundColor: active ? colors.chipBg : colors.surface, borderColor: active ? colors.accent : colors.border }]}
    >
      <Text style={{ color: colors.text, fontSize: 16, fontWeight: active ? '700' : '500' }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 16, marginBottom: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  half: { flexBasis: '47%', flexGrow: 1 },
  option: { minHeight: 44, minWidth: 64, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  linkRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  footer: { marginTop: 24, fontSize: 14, textAlign: 'center' },
});
