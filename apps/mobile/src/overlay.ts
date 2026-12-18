import { Alert, Share, type AlertButton, type ShareContent } from 'react-native';

/**
 * One rule for every overlay (our sheets, the system share sheet, alerts, the keyboard's sheets):
 * the tap that closes an overlay only closes it. It must never also land on what is underneath
 * (e.g. selecting a verse). So while an overlay is open, and for a short moment after it closes,
 * page taps are ignored; the next tap works normally.
 */
const GRACE_MS = 400;
let open = 0;
let until = 0;

export function overlayOpened() {
  open += 1;
}
export function overlayClosed() {
  open = Math.max(0, open - 1);
  until = Date.now() + GRACE_MS;
}
/** True while a tap on the page should be swallowed (an overlay is open or has just closed). */
export const tapsBlocked = () => open > 0 || Date.now() < until;

/** The system share sheet, guarded: closing it never selects or opens anything underneath. */
export async function shareGuarded(content: ShareContent): Promise<void> {
  overlayOpened();
  try {
    await Share.share(content);
  } catch {
    // dismissed or unavailable
  } finally {
    overlayClosed();
  }
}

/** A system alert, guarded the same way. */
export function alertGuarded(title: string, message: string, buttons: AlertButton[]) {
  overlayOpened();
  const wrap = (b: AlertButton): AlertButton => ({
    ...b,
    onPress: (v?: string) => {
      overlayClosed();
      b.onPress?.(v);
    },
  });
  Alert.alert(title, message, buttons.map(wrap), { cancelable: true, onDismiss: overlayClosed });
}

/** Wraps a page tap handler so it does nothing while an overlay is open or has just closed. */
export const guard =
  <A extends unknown[]>(fn: (...args: A) => void) =>
  (...args: A) => {
    if (!tapsBlocked()) fn(...args);
  };
