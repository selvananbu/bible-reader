// One rule for every overlay (panels, the system share sheet, confirm dialogs): the tap that closes an
// overlay only closes it, and never also selects a verse or opens a link underneath. The same rule as the app
// (apps/mobile/src/overlay.ts); see docs/interaction-guidelines.md.
const GRACE_MS = 400;
let open = 0;
let until = 0;

export function overlayOpened() {
  open += 1;
}
/** grace: keep ignoring taps for a moment, for overlays whose closing tap can reach the page (system share sheet,
 *  confirm dialogs). Overlays with their own backdrop already absorb that tap and pass false. */
export function overlayClosed(grace = true) {
  open = Math.max(0, open - 1);
  if (grace) until = Date.now() + GRACE_MS;
}
export const tapsBlocked = () => open > 0 || Date.now() < until;

/** navigator.share, guarded. Resolves to false when sharing isn't available. */
export async function shareGuarded(data: ShareData): Promise<boolean> {
  if (!navigator.share) return false;
  overlayOpened();
  try {
    await navigator.share(data);
  } catch {
    // dismissed
  } finally {
    overlayClosed();
  }
  return true;
}

/** window.confirm, guarded. */
export function confirmGuarded(message: string): boolean {
  overlayOpened();
  try {
    return window.confirm(message);
  } finally {
    overlayClosed();
  }
}
