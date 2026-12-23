import { Ionicons } from '@expo/vector-icons';
import { t } from '@bible/core';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { allowOnTime, askNotificationPermission, onTimeAllowed, reminderLang, reminderVersion, scheduleDailyVerses } from './notifications';
import { useSettings } from './settings';
import type { ThemeMode } from './theme';
import { scriptStyle } from './theme';
import { Button, SPACE } from './ui';
import { DEFAULT_UI_LANG, LANGS, MENUS_SEPARATE, SINGLE_LANGUAGE } from './variant';

type IconName = ComponentProps<typeof Ionicons>['name'];
const PAGES = 4;

/**
 * First-run welcome tour: four short pages, swipe or tap Next, Skip at any time.
 * 1 language · 2 comfort (text size, light/dark) · 3 what a verse tap does · 4 daily verse reminder.
 * Every choice made here is a real setting, applied at once, and can be changed later in Settings.
 * The notification permission is only requested after the person taps "Turn on daily verse" (never on launch).
 */
export function Onboarding() {
  const { s, set, colors, scheme, switchLanguage } = useSettings();
  const lang = s.uiLang;
  const { width } = useWindowDimensions();
  const pager = useRef<ScrollViewInstance>(null);
  const [page, setPage] = useState(0);
  const [notify, setNotify] = useState<'idle' | 'on' | 'denied'>(s.dailyVerse ? 'on' : 'idle');

  const goTo = (n: number) => {
    setPage(n);
    pager.current?.scrollTo({ x: n * width, animated: true });
  };
  const onSwipe = (e: NativeSyntheticEvent<NativeScrollEvent>) => setPage(Math.round(e.nativeEvent.contentOffset.x / width));
  const finish = () => set({ onboarded: true });
  // Android 12+: offer "Alarms & reminders" so the morning verse comes at the chosen time, not late.
  const [onTime, setOnTime] = useState(true);
  const turnOn = async () => {
    const ok = await askNotificationPermission(lang);
    if (ok) {
      set({ dailyVerse: true });
      setNotify('on');
      setOnTime(await onTimeAllowed());
    } else setNotify('denied');
  };
  const last = page === PAGES - 1;
  const time = `${String(s.notifyHour).padStart(2, '0')}:00`;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.bg }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <View style={styles.top}>
        <Text style={[styles.step, { color: colors.muted }]}>{t(lang, 'tourStep', { n: page + 1, total: PAGES })}</Text>
        {!last && (
          <Pressable onPress={finish} accessibilityRole="button" style={styles.skip} hitSlop={8}>
            <Text style={{ color: colors.accent, fontSize: 17, fontWeight: '600' }}>{t(lang, 'tourSkip')}</Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        ref={pager}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onSwipe}
        onScrollEndDrag={Platform.OS === 'web' ? onSwipe : undefined}
        style={{ flex: 1 }}
      >
        <Page width={width}>
          <Hero icon="book" colors={colors} />
          <Title text={t(lang, 'tour1Title')} color={colors.text} />
          <Body text={t(lang, 'tour1Body')} color={colors.muted} />
          {!SINGLE_LANGUAGE && <Text style={[styles.label, { color: colors.muted }]}>{t(lang, MENUS_SEPARATE ? 'tourChooseMenus' : 'tourChooseLang')}</Text>}
          {!SINGLE_LANGUAGE && (MENUS_SEPARATE ? [DEFAULT_UI_LANG, ...LANGS.filter((x) => x !== DEFAULT_UI_LANG)] : LANGS).map((l) => (
            <Choice key={l} label={l === 'en' ? 'English' : 'தமிழ்'} sub={MENUS_SEPARATE ? t(l, 'menusIn') : l === 'en' ? 'King James Version' : 'இந்தியன் ரிவைஸ்டு வேர்ஷன்'} active={lang === l} onPress={() => switchLanguage(l)} colors={colors} />
          ))}
        </Page>

        <Page width={width}>
          <Hero icon="text" colors={colors} />
          <Title text={t(lang, 'tour2Title')} color={colors.text} />
          <Body text={t(lang, 'tour2Body')} color={colors.muted} />
          <View style={[styles.sample, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[{ color: colors.text, fontSize: s.textSize, lineHeight: s.textSize * 1.5 }, scriptStyle(t(lang, 'tour2Sample'), s.textSize)]}>{t(lang, 'tour2Sample')}</Text>
          </View>
          <View style={styles.row}>
            <Button label="A−" accessibilityLabel={t(lang, 'smallerText')} onPress={() => set({ textSize: Math.max(14, s.textSize - 2) })} style={{ flex: 1 }} />
            <Button label="A+" accessibilityLabel={t(lang, 'largerText')} onPress={() => set({ textSize: Math.min(36, s.textSize + 2) })} style={{ flex: 1 }} />
          </View>
          <View style={styles.row}>
            {(['light', 'dark', 'system'] as ThemeMode[]).map((m) => (
              <Pressable
                key={m}
                onPress={() => set({ theme: m })}
                accessibilityRole="button"
                accessibilityState={{ selected: s.theme === m }}
                style={[styles.seg, { borderColor: s.theme === m ? colors.accent : colors.border, backgroundColor: s.theme === m ? colors.chipBg : colors.surface }]}
              >
                <Ionicons name={m === 'light' ? 'sunny-outline' : m === 'dark' ? 'moon-outline' : 'phone-portrait-outline'} size={20} color={s.theme === m ? colors.accent : colors.text} />
                <Text style={{ color: colors.text, fontWeight: s.theme === m ? '700' : '500' }} numberOfLines={1}>
                  {t(lang, m === 'light' ? 'themeLight' : m === 'dark' ? 'themeDark' : 'themeSystem')}
                </Text>
              </Pressable>
            ))}
          </View>
        </Page>

        <Page width={width}>
          <Hero icon="hand-left-outline" colors={colors} />
          <Title text={t(lang, 'tour3Title')} color={colors.text} />
          <Body text={t(lang, 'tour3Body')} color={colors.muted} />
          {(
            [
              ['color-palette-outline', 'tour3Highlight'],
              ['bookmark-outline', 'tour3Bookmark'],
              ['bulb-outline', 'tour3Insights'],
              ['share-outline', 'tour3Share'],
            ] as [IconName, Parameters<typeof t>[1]][]
          ).map(([icon, key]) => (
            <View key={key} style={styles.feature}>
              <View style={[styles.featureIcon, { backgroundColor: colors.chipBg }]}>
                <Ionicons name={icon} size={22} color={colors.accent} />
              </View>
              <Text style={[{ color: colors.text, fontSize: 17, flex: 1 }, scriptStyle(t(lang, key), 17, false, 1.6)]}>{t(lang, key)}</Text>
            </View>
          ))}
        </Page>

        <Page width={width}>
          <Hero icon="notifications-outline" colors={colors} />
          <Title text={t(lang, 'tour4Title')} color={colors.text} />
          <Body text={t(lang, 'tour4Body')} color={colors.muted} />
          <Text style={[styles.label, { color: colors.muted }]}>{t(lang, 'notifyAt')}</Text>
          <View style={[styles.row, { alignItems: 'center' }]}>
            <Button label="−" accessibilityLabel={t(lang, 'earlier')} onPress={() => set({ notifyHour: (s.notifyHour + 23) % 24 })} />
            <Text style={{ color: colors.text, fontSize: 28, fontWeight: '700', flex: 1, textAlign: 'center' }} accessibilityLiveRegion="polite">
              {time}
            </Text>
            <Button label="+" accessibilityLabel={t(lang, 'later')} onPress={() => set({ notifyHour: (s.notifyHour + 1) % 24 })} />
          </View>
          {notify === 'on' && <Note icon="checkmark-circle" text={t(lang, 'tourNotifyDone', { time })} color={colors.accent} />}
          {notify === 'on' && !onTime && (
            <>
              <Note icon="alarm-outline" text={t(lang, 'onTimeHint')} color={colors.muted} />
              <Button label={t(lang, 'onTimeAllow')} icon="alarm-outline" onPress={async () => {
                  const ok = await allowOnTime();
                  setOnTime(ok);
                  // Reminders set before the permission stay approximate: set them again.
                  if (ok) await scheduleDailyVerses({ enabled: true, hour: s.notifyHour, versionId: reminderVersion(s.version), lang: reminderLang(s.version) }).catch(() => 'off');
                }}
              />
            </>
          )}
          {notify === 'denied' && <Note icon="information-circle-outline" text={t(lang, 'tourNotifyDenied')} color={colors.muted} />}
        </Page>
      </ScrollView>

      <View style={styles.bottom}>
        <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {Array.from({ length: PAGES }, (_, i) => (
            <View key={i} style={[styles.dot, { backgroundColor: i === page ? colors.accent : colors.border, width: i === page ? 22 : 8 }]} />
          ))}
        </View>
        {!last && <Button variant="primary" label={t(lang, 'tourNext')} iconRight="arrow-forward" onPress={() => goTo(page + 1)} style={{ alignSelf: 'stretch' }} />}
        {last && notify === 'idle' && Platform.OS !== 'web' && (
          <>
            <Button variant="primary" icon="notifications-outline" label={t(lang, 'tourNotifyOn')} onPress={turnOn} style={{ alignSelf: 'stretch' }} />
            <Button label={t(lang, 'tourNotNow')} onPress={finish} style={{ alignSelf: 'stretch', borderColor: 'transparent' }} />
          </>
        )}
        {last && (notify !== 'idle' || Platform.OS === 'web') && (
          <Button variant="primary" label={t(lang, 'tourStart')} iconRight="arrow-forward" onPress={finish} style={{ alignSelf: 'stretch' }} />
        )}
      </View>
    </SafeAreaView>
  );
}

function Page({ width, children }: { width: number; children: ReactNode }) {
  return (
    <ScrollView style={{ width }} contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  );
}
function Hero({ icon, colors }: { icon: IconName; colors: { chipBg: string; accent: string } }) {
  // Smaller on short phones, so each page's controls (language, reminder time) show without scrolling.
  const short = useWindowDimensions().height < 760;
  return (
    <View style={[styles.hero, short && styles.heroShort, { backgroundColor: colors.chipBg }]}>
      <Ionicons name={icon} size={short ? 34 : 44} color={colors.accent} />
    </View>
  );
}
function Title({ text, color }: { text: string; color: string }) {
  return (
    <Text style={[styles.title, { color }, scriptStyle(text, 28, true, 1.35)]} accessibilityRole="header">
      {text}
    </Text>
  );
}
function Body({ text, color }: { text: string; color: string }) {
  return <Text style={[styles.body, { color }, scriptStyle(text, 17, false, 1.6)]}>{text}</Text>;
}
function Note({ icon, text, color }: { icon: IconName; text: string; color: string }) {
  return (
    <View style={styles.note} accessibilityLiveRegion="polite">
      <Ionicons name={icon} size={22} color={color} />
      <Text style={[{ color, fontSize: 16, flex: 1 }, scriptStyle(text, 16, false, 1.6)]}>{text}</Text>
    </View>
  );
}
function Choice({ label, sub, active, onPress, colors }: { label: string; sub: string; active: boolean; onPress: () => void; colors: { text: string; muted: string; accent: string; chipBg: string; surface: string; border: string } }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: active }}
      style={[styles.choice, { borderColor: active ? colors.accent : colors.border, backgroundColor: active ? colors.chipBg : colors.surface }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={[{ color: colors.text, fontSize: 20, fontWeight: '700' }, scriptStyle(label, 20, true, 1.35)]}>{label}</Text>
        <Text style={[{ color: colors.muted, fontSize: 14 }, scriptStyle(sub, 14, false, 1.6)]}>{sub}</Text>
      </View>
      <Ionicons name={active ? 'radio-button-on' : 'radio-button-off'} size={24} color={active ? colors.accent : colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACE.xl, minHeight: 52 },
  step: { fontSize: 14, fontWeight: '600' },
  skip: { minHeight: 44, minWidth: 44, paddingHorizontal: SPACE.sm, alignItems: 'flex-end', justifyContent: 'center' },
  page: { paddingHorizontal: SPACE.xl, paddingTop: 12, paddingBottom: 24, width: '100%', maxWidth: 560, alignSelf: 'center' },
  hero: { width: 88, height: 88, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  heroShort: { width: 64, height: 64, borderRadius: 20, marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '800', lineHeight: 34 },
  body: { fontSize: 17, lineHeight: 26, marginTop: 10, marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '700', marginBottom: 10 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, padding: 16, borderRadius: 16, borderWidth: 1.5, marginBottom: 10 },
  sample: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: SPACE.lg, marginBottom: 14 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  seg: { flex: 1, minHeight: 52, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 8 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56 },
  featureIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  note: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  bottom: { paddingHorizontal: SPACE.xl, paddingBottom: 12, gap: 10 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: 6 },
  dot: { height: 8, borderRadius: 4 },
});
