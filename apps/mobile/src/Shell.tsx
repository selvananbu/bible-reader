import { Ionicons } from '@expo/vector-icons';
import { t } from '@bible/core';
import { useEffect, useState } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookPicker } from './BookPicker';
import { Home } from './Home';
import { MarksSheet } from './MarksSheet';
import { MeditationScreen } from './MeditationScreen';
import { useNav } from './nav';
import { onVerseTapped, scheduleDailyVerses } from './notifications';
import { Reader } from './Reader';
import { SearchSheet } from './SearchSheet';
import { SettingsSheet } from './SettingsSheet';
import { useSettings } from './settings';
import { VersionSheet } from './VersionSheet';

/** Screens, the shared sheets, and a visible labelled bottom bar (older readers rarely find hidden menus). */
export function Shell() {
  const { s, set, colors, ready } = useSettings();
  const nav = useNav();
  const insets = useSafeAreaInsets();
  const [notifyDenied, setNotifyDenied] = useState(false);
  const lang = s.uiLang;

  // Daily verse: keep the rolling 30-day window of local notifications topped up.
  useEffect(() => {
    if (!ready) return;
    scheduleDailyVerses({ enabled: s.dailyVerse, hour: s.notifyHour, versionId: s.version, lang: s.uiLang })
      .then((r) => setNotifyDenied(r === 'denied'))
      .catch(() => {});
  }, [ready, s.dailyVerse, s.notifyHour, s.version, s.uiLang]);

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
      return false;
    });
    return () => sub.remove();
  }, [screen, panel, openPanel, go]);
  // Standard iOS-style tab icons (Ionicons): outline when idle, filled when selected.
  const tabs: { key: string; label: string; icon: TabIcon; active: boolean; onPress: () => void }[] = [
    { key: 'home', label: t(lang, 'home'), icon: 'home', active: nav.screen === 'home' && !nav.panel, onPress: () => (close(), nav.go('home')) },
    { key: 'read', label: t(lang, 'books'), icon: 'book', active: nav.screen === 'read' && !nav.panel, onPress: () => (close(), nav.go('read')) },
    { key: 'search', label: t(lang, 'search'), icon: 'search', active: nav.panel === 'search', onPress: () => nav.search('') },
    { key: 'marks', label: t(lang, 'myMarks'), icon: 'bookmark', active: nav.panel === 'marks', onPress: () => nav.openPanel('marks') },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1 }}>
        {nav.screen === 'home' && <Home />}
        {nav.screen === 'read' && <Reader />}
        {nav.screen === 'meditation' && <MeditationScreen />}
      </View>

      <View style={[styles.bar, { borderTopColor: colors.border, backgroundColor: colors.bg, paddingBottom: Math.max(insets.bottom, 6) }]} accessibilityRole="tabbar">
        {tabs.map((tab) => (
          <Pressable
            key={tab.key}
            onPress={tab.onPress}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab.active }}
            accessibilityLabel={tab.label}
            style={styles.tab}
          >
            <Ionicons name={tab.active ? tab.icon : `${tab.icon}-outline`} size={24} color={tab.active ? colors.accent : colors.muted} />
            <Text style={[styles.tabLabel, { color: tab.active ? colors.accent : colors.muted }]} numberOfLines={2}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>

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
      <SearchSheet visible={nav.panel === 'search'} initialQuery={nav.searchQ} onClose={close} onOpenVerse={() => nav.go('read')} />
      <SettingsSheet visible={nav.panel === 'settings'} onClose={close} notifyDenied={notifyDenied} />
    </View>
  );
}

type TabIcon = 'home' | 'book' | 'search' | 'bookmark';

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 6 },
  tab: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 3, paddingTop: 6 },
  tabLabel: { fontSize: 11, fontWeight: '600', textAlign: 'center', letterSpacing: 0.1 },
});
