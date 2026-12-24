import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

/**
 * One motion language for everything that appears or goes away after a tap: sheets, dialogs, the search page, the
 * verse action bar, toasts, the word-meaning panel. Things come in with a gentle slow-down (Material 3 "emphasized
 * decelerate", 300 ms) and leave a little quicker (200 ms), always fading as they move, and always on the native
 * driver so the JS thread can't make them stutter. With the system's "Reduce motion" on, they appear and go at once.
 */
export const ENTER = { duration: 300, easing: Easing.bezier(0.05, 0.7, 0.1, 1) };
export const EXIT = { duration: 200, easing: Easing.bezier(0.3, 0, 0.8, 0.15) };

let reduceMotion = false;
AccessibilityInfo.isReduceMotionEnabled()
  .then((v) => (reduceMotion = v))
  .catch(() => {});
AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v: boolean) => (reduceMotion = v));
export const prefersReducedMotion = () => reduceMotion;

/**
 * Keeps something mounted while it animates out. progress runs 0 → 1 on show and 1 → 0 on hide; mounted turns
 * false only once the exit has finished, so a Modal can stay open until its content has faded away.
 */
export function usePresence(visible: boolean, opts?: { enter?: number; exit?: number }) {
  const [progress] = useState(() => new Animated.Value(visible ? 1 : 0));
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true); // mount at once (adjusted during render, as React recommends)

  useEffect(() => {
    if (!mounted) return;
    const reduce = prefersReducedMotion();
    const anim = Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: reduce ? 0 : visible ? (opts?.enter ?? ENTER.duration) : (opts?.exit ?? EXIT.duration),
      easing: visible ? ENTER.easing : EXIT.easing,
      useNativeDriver: true,
    });
    anim.start(({ finished }) => {
      if (finished && !visible) setMounted(false);
    });
    return () => anim.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, mounted, progress]);

  return { mounted, progress };
}

/**
 * Wraps something that appears on a tap: it fades in while sliding from `from` (or growing slightly for 'scale'),
 * fades out on hide, then unmounts. Children keep rendering while it fades out, so the caller passes the last
 * content it showed (see useLastWhile). Layout-neutral when `fill` is set
 * (absolute, passes touches through), for bars and toasts that position themselves.
 */
export function Presence({
  visible,
  children,
  from = 'bottom',
  distance = 24,
  fill = false,
  style,
}: {
  visible: boolean;
  children: ReactNode;
  from?: 'bottom' | 'top' | 'scale' | 'none';
  distance?: number;
  fill?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { mounted, progress } = usePresence(visible);
  if (!mounted) return null;
  const transform =
    from === 'bottom' || from === 'top'
      ? [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [from === 'bottom' ? distance : -distance, 0] }) }]
      : from === 'scale'
        ? [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }]
        : [];
  return (
    <Animated.View pointerEvents={visible ? 'box-none' : 'none'} style={[fill && StyleSheet.absoluteFill, { opacity: progress, transform }, style]}>
      {children}
    </Animated.View>
  );
}

/** The last value seen while `active` was true, so content can stay on screen while it animates away. */
export function useLastWhile<T>(value: T, active: boolean): T {
  const [last, setLast] = useState(value);
  if (active && last !== value) setLast(value);
  return active ? value : last;
}

/**
 * Fades its content in (with a small rise) when it first appears: for content that replaces other content inside
 * a sheet after a tap (a book's chapters, an opened Insights entry). Give it a `key` that changes with the content.
 */
export function FadeIn({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [v] = useState(() => new Animated.Value(prefersReducedMotion() ? 1 : 0));
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const anim = Animated.timing(v, { toValue: 1, ...ENTER, duration: 240, useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [v]);
  return <Animated.View style={[{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }, style]}>{children}</Animated.View>;
}
