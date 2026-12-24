import { Ionicons } from '@expo/vector-icons';
import { t } from '@bible/core';
import { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Platform, useColorScheme, Pressable, StyleSheet, Text, View, AppState } from 'react-native';
import { TAB_BAR_HEIGHT, useChrome } from './chrome';
import { scriptStyle } from './theme';
import { Presence, useLastWhile } from './motion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookPicker } from './BookPicker';
import { ConfirmDialog } from './ConfirmDialog';
import { Home } from './Home';
import { MarksSheet } from './MarksSheet';
import { MeditationScreen } from './MeditationScreen';
import { Onboarding } from './Onboarding';
import { useNav } from './nav';
import { onVerseTapped, reminderLang, reminderVersion, scheduleDailyVerses } from './notifications';
import { Reader } from './Reader';
import { SearchSheet } from './SearchSheet';
import { SearchOverlay } from './SearchOverlay';
import { SettingsSheet } from './SettingsSheet';
import { useSettings } from './settings';
import { guard } from './overlay';
import { VersionSheet } from './VersionSheet';

/** Screens, the shared sheets, and a visible labelled bottom bar (older readers rarely find hidden menus). */
export function Shell() {
  const { s, set, colors, ready } = useSettings();
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const systemScheme = useColorScheme();
  const [notifyDenied, setNotifyDenied] = useState(false);
  // One short message on Home right after the welcome tour (reminder time, or that it stayed off). Stays 6 s,
  // or closes on a tap; it never covers the page's own controls (it sits just above the tab bar).
  const [welcome, setWelcome] = useState<string | null>(null);
  useEffect(() => {
    if (!welcome) return;
    const id = setTimeout(() => setWelcome(null), 6000);
    return () => clearTimeout(id);
  }, [welcome]);
  const welcomeText = useLastWhile(welcome, !!welcome);
  const lang = s.uiLang;

  // Daily verse: keep the rolling 30-day window of local notifications topped up. Also redone each time the app
  // comes back to the front, e.g. after the person allowed notifications in the phone's settings.
  const [foreground, setForeground] = useState(0);
  const lastRun = useRef(0);
  const deniedRef = useRef(false);
  useEffect(() => {
    // Back from the phone's settings (permission may have changed), or the window needs topping up (every 6 h).
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active' && (deniedRef.current || Date.now() - lastRun.current > 6 * 3600_000)) setForeground((n) => n + 1);
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!ready) return;
    scheduleDailyVerses({ enabled: s.dailyVerse, hour: s.notifyHour, versionId: reminderVersion(s.version), lang: reminderLang(s.version) })
      .then((r) => {
        lastRun.current = Date.now();
        deniedRef.current = r === 'denied';
        setNotifyDenied(r === 'denied');
      })
      .catch(() => {});
  }, [ready, s.dailyVerse, s.notifyHour, s.version, foreground]);

  // Tapping the daily-verse notification opens that verse.
  const { go } = nav;
  useEffect(
    () =>
      onVerseTapped((target) => {
        set(target);
        go('read');
      }),
    [set, go],
  );

  const close = () => nav.openPanel(null);
  const chrome = useChrome();
  // A new screen always starts with its bars in view.
  const { show } = chrome;
  useEffect(() => show(), [nav.screen, show]);

  const [exitAsk, setExitAsk] = useState(false);
  // Android back button: close an open panel first, then return Home from any other screen; only exit from Home.
  const { screen, panel, openPanel } = nav;
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (panel) {
        openPanel(null);
        return true;
      }
      if (screen !== 'home') {
        go('home');
        return true;
      }
      // On Home, ask before leaving: an accidental back press shouldn't close the app (common for older readers).
      setExitAsk(true);
      return true;
    });
    return () => sub.remove();
  }, [screen, panel, openPanel, go]);
  // Standard iOS-style tab icons (Ionicons): outline when idle, filled when selected.
  const tabs: { key: string; label: string; a11y?: string; icon: TabIcon; active: boolean; onPress: () => void }[] = [
    { key: 'home', label: t(lang, 'home'), icon: 'home', active: nav.screen === 'home' && !nav.panel, onPress: () => (close(), nav.go('home')) },
    // Tab labels: short words on screen (Tamil ones fit narrow phones), the full words for the screen reader.
    { key: 'read', label: t(lang, 'tabBooks'), a11y: t(lang, 'books'), icon: 'book', active: nav.screen === 'read' && !nav.panel, onPress: () => (close(), nav.go('read')) },
    { key: 'search', label: t(lang, 'search'), icon: 'search', active: nav.panel === 'search' || nav.panel === 'find', onPress: () => nav.openPanel('find') },
    { key: 'marks', label: t(lang, 'tabMarks'), a11y: t(lang, 'myMarks'), icon: 'bookmark', active: nav.panel === 'marks', onPress: () => nav.openPanel('marks') },
  ];

  // Until saved settings are read (a few milliseconds), keep showing the splash colour
  // rather than flashing the English, light-theme Home at a Tamil or dark-theme reader.
  // Same colour as the splash screen (app.json), so the splash runs straight into the app with no flash.
  if (!ready) return <View style={{ flex: 1, backgroundColor: systemScheme === 'dark' ? '#0F2856' : '#13306A' }} />;
  // First run: the welcome tour (language, comfort, verse actions, daily verse), then the app.
  if (!s.onboarded) return <Onboarding onDone={setWelcome} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1 }}>
        {nav.screen === 'home' && <Home />}
        {nav.screen === 'read' && <Reader />}
        {nav.screen === 'meditation' && <MeditationScreen />}
      </View>

      {/* Floating tab bar: slides down out of the way while reading, back on scroll up or a tap on the page. */}
      <Animated.View
        pointerEvents="box-none"
        style={[
          styles.float,
          {
            bottom: Math.max(insets.bottom, 10),
            transform: [{ translateY: Animated.add(chrome.hidden, chrome.tabsAway).interpolate({ inputRange: [0, 1, 2], outputRange: [0, TAB_BAR_HEIGHT + 40, TAB_BAR_HEIGHT + 40] }) }],
            opacity: Animated.add(chrome.hidden, chrome.tabsAway).interpolate({ inputRange: [0, 0.6, 2], outputRange: [1, 0, 0] }),
          },
        ]}
      >
        <View style={[styles.bar, { backgroundColor: colors.surface, borderColor: colors.border }]} accessibilityRole={Platform.OS === 'web' ? undefined : 'tabbar'}>
          {tabs.map((tab) => (
            <Pressable
              key={tab.key}
              onPress={guard(tab.onPress)}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab.active }}
              accessibilityLabel={tab.a11y ?? tab.label}
              style={styles.tab}
            >
              {/* Always keep a background and never let Android flatten this view: adding the
                  background later (when the tab becomes active) loses the rounded corners there. */}
              <View collapsable={false} style={[styles.pill, { backgroundColor: tab.active ? colors.chipBg : 'transparent' }]}>
                <Ionicons name={tab.active ? tab.icon : `${tab.icon}-outline`} size={22} color={tab.active ? colors.accent : colors.muted} />
              </View>
              <Text style={[styles.tabLabel, { color: tab.active ? colors.accent : colors.muted }]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
                {tab.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </Animated.View>

      <Presence visible={!!welcome} fill from="bottom" distance={16}>
        <Pressable
          onPress={() => setWelcome(null)}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={[styles.welcome, { bottom: Math.max(insets.bottom, 10) + TAB_BAR_HEIGHT + 12, backgroundColor: colors.text }]}
        >
          <Text style={[{ color: colors.bg, fontSize: 15, fontWeight: '600', textAlign: 'center' }, scriptStyle(welcomeText, 15, true, 1.5)]}>{welcomeText}</Text>
        </Pressable>
      </Presence>

      <MarksSheet
        visible={nav.panel === 'marks'}
        onClose={close}
        onOpenVerse={() => nav.go('read')}
      />
      <VersionSheet visible={nav.panel === 'versions'} onClose={close} />
      <BookPicker
        visible={nav.panel === 'books'}
        onClose={close}
        onPicked={() => nav.go('read')}
        onSearch={(q) => nav.search(q)}
      />
      <ConfirmDialog
        visible={exitAsk}
        icon="exit-outline"
        destructive={false}
        stayFirst
        title={t(lang, 'exitTitle')}
        message={t(lang, 'exitBody')}
        confirmLabel={t(lang, 'exitConfirm')}
        cancelLabel={t(lang, 'keepReading')}
        onCancel={() => setExitAsk(false)}
        onConfirm={() => (setExitAsk(false), BackHandler.exitApp())}
      />
      <SearchOverlay
        visible={nav.panel === 'find'}
        onClose={close}
        onRead={(book, chapter, verse) => (set({ book, chapter, verse }), nav.go('read'))}
        onSearch={(q) => nav.search(q)}
      />
      <SearchSheet visible={nav.panel === 'search'} initialQuery={nav.searchQ} onClose={close} onOpenVerse={() => nav.go('read')} />
      <SettingsSheet visible={nav.panel === 'settings'} onClose={close} notifyDenied={notifyDenied} />
    </View>
  );
}

type TabIcon = 'home' | 'book' | 'search' | 'bookmark';

const styles = StyleSheet.create({
  float: { position: 'absolute', left: 12, right: 12, alignItems: 'center' },
  welcome: { position: 'absolute', left: 20, right: 20, maxWidth: 520, alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14 },
  bar: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 560,
    height: TAB_BAR_HEIGHT,
    borderRadius: TAB_BAR_HEIGHT / 2,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 6,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  pill: { width: 52, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { fontSize: 12, fontWeight: '600', textAlign: 'center', letterSpacing: 0.1 },
});
