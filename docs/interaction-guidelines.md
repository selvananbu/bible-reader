# Interaction guidelines

Rules every screen of the app and website follows. Design reviews and QA passes check each one; a change
that breaks one is a bug, even if it looks fine in a screenshot.

## 1. The tap that closes an overlay only closes it

Bottom sheets, the system share sheet, alerts and confirm dialogs, menus, the keyboard's sheets:
tapping outside to dismiss them must **not** also act on what is underneath (select a verse, open a link,
switch tab). The next tap works normally.

- App: `apps/mobile/src/overlay.ts`. Sheets register themselves; open the share sheet with `shareGuarded`,
  alerts with `alertGuarded`; wrap page tap handlers with `guard(...)`.
- Web: `apps/web/lib/overlay.ts` (`shareGuarded`, `confirmGuarded`, check `tapsBlocked()` in page click handlers).
- A short grace period (400 ms) after an overlay closes covers taps that arrive late (iOS share sheet).

## 2. The reader always wins over the app's own movement

When the app scrolls for the reader (jumping to a verse, keeping the place after a version switch), the
moment the reader touches or scrolls, the app stops: no snapping back, no retries. Animations that confirm
where they landed (the verse highlight) keep playing; they're drawn on the content, not tied to the scroll.

## 3. Reading mode

The top bar and the floating tab bar slide away while reading down, come back on scroll up, a tap on the page,
the top or the end of a chapter. While they're hidden, the first tap on the page only brings them back.
Reduce Motion: no sliding, they switch instantly.

## 4. One tap, one meaning

A control does one thing; a card that opens something is one tap target with a visible cue (›), not a card
with a second button repeating its title. Long-press is only a shortcut to something also reachable another way.

## 5. Older readers and Tamil

Touch targets at least 44×44; labels under icons; text that never splits a Tamil word mid-way (wrap between
words, or shrink slightly); every label translated, including screen-reader labels.

Labels never end in "…": they wrap to a second line between words, or use a shorter Tamil word on screen while
the screen reader keeps the full words. Tamil line heights: titles 1.35, interface text 1.6, scripture 1.8,
never below 1.35 (vowel signs get clipped). Outer margin 20 on screens, sheets and the tour (16 under 360 wide).

Accepted exception: scripture text. A few Bible words are longer than a whole line on a 320-wide phone or at
large text sizes; the verse wraps inside that word rather than shrinking the text word by word.

## How QA checks these

QA scripts must act like people, not like timers: interact **immediately** after a transition (don't wait for
animations to finish), dismiss every overlay by tapping outside it, try the first and last verse of a chapter,
and repeat key flows in Tamil. Regression scripts live in `tests/e2e/`.
