import { bookName, dailyVerseKey, fromKey, type Lang } from '@bible/core';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { store } from './content';

/**
 * Daily verse, scheduled on the device: no server and no push token.
 * iOS keeps at most 64 pending local notifications per app, so we schedule a
 * rolling window of DAYS and top it up every time the app opens or settings change.
 */
const DAYS = 30;
const CHANNEL = 'daily-verse';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export interface DailyOptions {
  enabled: boolean;
  hour: number; // 0..23 local time
  versionId: string;
  lang: Lang;
}

export async function scheduleDailyVerses(o: DailyOptions): Promise<'scheduled' | 'off' | 'denied'> {
  if (Platform.OS === 'web') return 'off'; // web preview: no native notifications
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!o.enabled) return 'off';

  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return 'denied';
  if (Platform.OS === 'android') {
    // eslint-disable-next-line import/namespace -- exported at runtime (build/index.js re-exports it); the plugin misreads the compiled enum
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: o.lang === 'ta' ? 'இன்றைய வசனம்' : 'Verse of the day', importance: Notifications.AndroidImportance.DEFAULT });
  }

  const abbrev = store.versions().find((v) => v.id === o.versionId)?.abbrev ?? '';
  const now = new Date();
  for (let i = 0; i < DAYS; i++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, o.hour, 0, 0);
    if (at <= now) continue;
    const ref = fromKey(dailyVerseKey(at));
    const verses = await store.chapter(o.versionId, ref.book, ref.chapter);
    const text = verses[ref.verse - 1] ?? '';
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `${bookName(ref.book, o.lang)} ${ref.chapter}:${ref.verse} · ${abbrev}`,
        body: text.length > 180 ? `${text.slice(0, 177)}…` : text,
        data: { book: ref.book, chapter: ref.chapter, verse: ref.verse },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
    });
  }
  return 'scheduled';
}

type Target = { book: number; chapter: number; verse: number };

/** Opens the verse when the person taps a notification (also on cold start). */
export function onVerseTapped(open: (t: Target) => void): () => void {
  if (Platform.OS === 'web') return () => {};
  const handle = (r: Notifications.NotificationResponse | null) => {
    const d = r?.notification.request.content.data as Partial<Target> | undefined;
    if (d?.book && d.chapter && d.verse) open({ book: d.book, chapter: d.chapter, verse: d.verse });
  };
  Notifications.getLastNotificationResponseAsync().then(handle).catch(() => {});
  const sub = Notifications.addNotificationResponseReceivedListener(handle);
  return () => sub.remove();
}
