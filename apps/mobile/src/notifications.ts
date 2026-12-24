import { bookName, dailyVerseKey, fromKey, type Lang } from '@bible/core';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { store, DEFAULT_VERSION } from './content';
import { DEFAULT_LANG, VARIANT_ID } from './variant';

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
  /** Show the system permission prompt if needed (only right after the person turned the daily verse on). */
  ask?: boolean;
}

export async function scheduleDailyVerses(o: DailyOptions): Promise<'scheduled' | 'off' | 'denied'> {
  if (Platform.OS === 'web') return 'off'; // web preview: no native notifications
  if (!o.enabled) {
    await Notifications.cancelAllScheduledNotificationsAsync();
    return 'off';
  }

  // Android 13+: the channel must exist before asking, or the permission prompt may not appear.
  if (Platform.OS === 'android') {
    // eslint-disable-next-line import/namespace -- exported at runtime (build/index.js re-exports it); the plugin misreads the compiled enum
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: o.lang === 'ta' ? 'இன்றைய வசனம்' : 'Verse of the day', importance: Notifications.AndroidImportance.DEFAULT });
  }
  const perm = o.ask ? await Notifications.requestPermissionsAsync() : await Notifications.getPermissionsAsync();
  if (!perm.granted) return 'denied';

  // Build every reminder first; only then replace the old ones, so a failed load never leaves none.
  // If the reader's Bible can't be read right now (e.g. a download is missing), use the app's built-in Bible.
  const fallback = DEFAULT_VERSION;
  const now = new Date();
  const contents: { at: Date; content: Notifications.NotificationContentInput }[] = [];
  for (let i = 0; i < DAYS; i++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, o.hour, 0, 0);
    if (at <= now) continue;
    const ref = fromKey(dailyVerseKey(at));
    let id = o.versionId;
    let verses: string[];
    try {
      verses = await store.chapter(id, ref.book, ref.chapter);
    } catch {
      id = fallback;
      verses = await store.chapter(id, ref.book, ref.chapter);
    }
    const text = verses[ref.verse - 1] ?? '';
    // Template: the reference alone as the title, in the Bible's language ("யோவான் 3:16"), the whole verse as the
    // body. Android adds the app's name and icon above it, and shows the full verse when the notification is pulled
    // down, so there is no version, app name or cut-off text.
    contents.push({
      at,
      content: {
        title: `${bookName(ref.book, o.lang)} ${ref.chapter}:${ref.verse}`,
        body: text,
        data: { book: ref.book, chapter: ref.chapter, verse: ref.verse },
      },
    });
  }
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const { at, content } of contents) {
    await Notifications.scheduleNotificationAsync({ content, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL } });
  }
  return 'scheduled';
}

/**
 * The Bible the daily verse comes from: always in the app's own language (English app → English verse, Tamil app →
 * Tamil verse). The reader's current Bible is used when it's in that language, otherwise the app's built-in one.
 * The two-language preview app follows the reader's Bible.
 */
export function reminderVersion(current: string): string {
  if (VARIANT_ID === 'all') return current;
  return store.versions().find((v) => v.id === current)?.lang === DEFAULT_LANG ? current : DEFAULT_VERSION;
}
/** Language of the reminder's book names: the language of the Bible it comes from. */
export const reminderLang = (current: string): Lang =>
  store.versions().find((v) => v.id === reminderVersion(current))?.lang ?? DEFAULT_LANG;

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

/**
 * Android 12+ delivers scheduled notifications late (sometimes much later, on phones with strict battery saving)
 * unless the person allows "Alarms & reminders" for the app. These check and ask for it; elsewhere always true.
 */
export async function onTimeAllowed(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    return (await Notifications.getExactAlarmPermissionsAsync()).granted;
  } catch {
    return true;
  }
}

/** Opens the system "Alarms & reminders" screen for the app; resolves with the answer when the person comes back. */
export async function allowOnTime(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    return (await Notifications.requestExactAlarmPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/**
 * Asks for permission to show the daily verse (used by the welcome tour after the person chose to turn it on,
 * so the system prompt never appears without context). The Android channel is created first (Android 13+).
 */
export async function askNotificationPermission(lang: Lang): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (Platform.OS === 'android') {
    // eslint-disable-next-line import/namespace -- exported at runtime (build/index.js re-exports it); the plugin misreads the compiled enum
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: lang === 'ta' ? 'இன்றைய வசனம்' : 'Verse of the day', importance: Notifications.AndroidImportance.DEFAULT });
  }
  const perm = await Notifications.requestPermissionsAsync();
  return perm.granted;
}
