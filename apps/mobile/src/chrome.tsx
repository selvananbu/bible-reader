import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

/**
 * "Chrome" = the reader's top bar and the floating tab bar. Like YouTube, they slide away while you scroll down
 * to read and come back as soon as you scroll up, tap the page, or reach the top or the end.
 *
 * `hidden` animates 0 (shown) → 1 (hidden) on the native driver, so hiding never costs a re-render.
 */
type Chrome = {
  hidden: Animated.Value;
  /** 1 while verses are selected: the tab bar steps aside for the verse action bar (the top bar stays). */
  tabsAway: Animated.Value;
  setTabsAway: (away: boolean) => void;
  isHidden: () => boolean;
  show: () => void;
  hide: () => void;
  /** Pass `track: true` for scrolls the app made itself (jumping to a verse): followed, but never hide the bars. */
  onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>, track?: boolean) => void;
};

const Ctx = createContext<Chrome | null>(null);

/** Height of the floating tab bar; screens leave this much room (plus the safe area) below their content. */
export const TAB_BAR_HEIGHT = 64;
export const TAB_BAR_SPACE = TAB_BAR_HEIGHT + 24;

// Small scrolls (a finger resting, momentum ending) shouldn't flicker the bars.
const HIDE_AFTER = 28; // px scrolled down in one direction
const SHOW_AFTER = 14; // px scrolled up
const EDGE = 48; // always shown this close to the top or the end

export function ChromeProvider({ children }: { children: ReactNode }) {
  const [hidden] = useState(() => new Animated.Value(0));
  const [tabsAway] = useState(() => new Animated.Value(0));
  const state = useRef(false);
  const reduce = useRef(false);
  const last = useRef(0);
  const run = useRef(0); // distance scrolled in the current direction

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((r) => (reduce.current = r)).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (r) => (reduce.current = r));
    return () => sub.remove();
  }, []);

  const animate = useCallback(
    (to: boolean) => {
      if (state.current === to) return;
      state.current = to;
      Animated.timing(hidden, {
        toValue: to ? 1 : 0,
        // Showing is a little quicker than hiding: what you asked for should appear promptly.
        duration: reduce.current ? 0 : to ? 220 : 180,
        easing: to ? Easing.in(Easing.cubic) : Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    },
    [hidden],
  );

  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>, track = false) => {
      const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
      const y = contentOffset.y;
      const dy = y - last.current;
      last.current = y;
      if (track) {
        run.current = 0;
        return;
      }
      if (y < EDGE || y + layoutMeasurement.height > contentSize.height - EDGE) {
        run.current = 0;
        animate(false);
        return;
      }
      run.current = Math.sign(dy) === Math.sign(run.current) ? run.current + dy : dy;
      if (run.current > HIDE_AFTER) animate(true);
      else if (run.current < -SHOW_AFTER) animate(false);
    },
    [animate],
  );

  const setTabsAway = useCallback(
    (away: boolean) => Animated.timing(tabsAway, { toValue: away ? 1 : 0, duration: reduce.current ? 0 : 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(),
    [tabsAway],
  );

  const value = useMemo<Chrome>(
    () => ({ hidden, tabsAway, setTabsAway, isHidden: () => state.current, show: () => animate(false), hide: () => animate(true), onScroll }),
    [hidden, tabsAway, setTabsAway, animate, onScroll],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useChrome(): Chrome {
  const c = useContext(Ctx);
  if (!c) throw new Error('useChrome outside ChromeProvider');
  return c;
}
