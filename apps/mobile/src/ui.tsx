import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Children, createContext, useContext, useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import { useSettings } from './settings';

/** One spacing scale and one button system for the whole app, so every button lines up the same way. */
export const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 } as const;

/** The outer margin of every screen, sheet and the tour: 20, or 16 on narrow phones (under 360 wide). */
export const pageMargin = (width: number) => (width < 360 ? SPACE.lg : SPACE.xl);

/** Web: wrap long labels only between words, never inside a Tamil word (same as the header chips). */
export const KEEP_WORDS = (Platform.OS === 'web' ? { wordBreak: 'keep-all', overflowWrap: 'normal' } : {}) as object;

/** The platform's own share symbol: three connected dots on Android, a box with an up arrow on iPhone. */
export const SHARE_ICON = Platform.OS === 'ios' ? 'share-outline' : 'share-social-outline';

// Buttons inside a ButtonRow share the width, so they use tighter side padding to leave room for Tamil labels.
const Compact = createContext(false);

type IconName = ComponentProps<typeof Ionicons>['name'];
export type ButtonVariant = 'primary' | 'secondary' | 'tonal' | 'danger';

export function Button({
  label,
  onPress,
  variant = 'secondary',
  size = 'lg',
  icon,
  iconRight,
  tint,
  style,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  /** lg: main actions (52pt). md: inline actions in lists and sheets (44pt). */
  size?: 'lg' | 'md';
  icon?: IconName;
  iconRight?: IconName;
  /** Colour to use instead of the theme accent (e.g. on the verse of the day card). */
  tint?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const { colors, scheme } = useSettings();
  const accent = tint ?? colors.accent;
  const onAccent = scheme === 'dark' ? '#10151C' : '#FFFFFF';
  const danger = scheme === 'dark' ? '#F2797B' : '#C62828';
  const fg = variant === 'primary' ? onAccent : variant === 'danger' ? (scheme === 'dark' ? '#1B0B0C' : '#FFFFFF') : variant === 'tonal' ? accent : colors.text;
  const box =
    variant === 'primary'
      ? { backgroundColor: accent, borderColor: accent }
      : variant === 'danger'
        ? { backgroundColor: danger, borderColor: danger }
      : variant === 'tonal'
        ? { backgroundColor: `${accent}1F`, borderColor: 'transparent' }
        : { backgroundColor: 'transparent', borderColor: colors.border };
  const lg = size === 'lg';
  const compact = useContext(Compact);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [styles.base, lg ? styles.lg : styles.md, compact && styles.compact, box, pressed && { opacity: 0.75 }, style]}
    >
      {icon && <Ionicons name={icon} size={lg ? 20 : 18} color={fg} />}
      {/* Two lines at most, broken between words: a label that doesn't fit wraps instead of ending in "…". */}
      <Text style={[styles.label, { color: fg, fontSize: lg ? 17 : 15 }, KEEP_WORDS]} numberOfLines={2}>
        {label}
      </Text>
      {iconRight && <Ionicons name={iconRight} size={lg ? 20 : 18} color={fg} />}
    </Pressable>
  );
}

/** Buttons side by side: equal widths, one gap. */
export function ButtonRow({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Compact.Provider value>
      <View style={[styles.row, style]}>
        {Children.toArray(children).map((child, i) => (
          <View key={i} style={styles.cell}>
            {child}
          </View>
        ))}
      </View>
    </Compact.Provider>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACE.sm, borderWidth: 1.5 },
  lg: { minHeight: 52, borderRadius: 14, paddingHorizontal: SPACE.xl },
  // maxWidth + flexShrink: inside a wrapping row the button wraps its label instead of running off the card.
  md: { minHeight: 44, borderRadius: 12, paddingHorizontal: SPACE.lg, alignSelf: 'flex-start', maxWidth: '100%', flexShrink: 1 },
  compact: { paddingHorizontal: SPACE.md, gap: 6 },
  label: { fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  row: { flexDirection: 'row', gap: SPACE.md },
  cell: { flex: 1 },
});

/**
 * Loading placeholder: a soft shimmer in the shape of what is coming, so nothing moves when it arrives.
 * Same look as the website's (a light band sweeping across a faint block); still when the phone asks for reduced motion.
 */
export function Shimmer({ width = '100%', height = 14, radius = 6, tint, style }: { width?: DimensionValue; height?: number; radius?: number; tint: string; style?: StyleProp<ViewStyle> }) {
  const [x] = useState(() => new Animated.Value(0));
  const [w, setW] = useState(0);
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (!live || reduce) return;
        loop = Animated.loop(Animated.timing(x, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.ease), useNativeDriver: true }));
        loop.start();
      });
    return () => {
      live = false;
      loop?.stop();
    };
  }, [x]);
  const band = Math.max(80, w * 0.6);
  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={[{ width, height, borderRadius: radius, overflow: 'hidden', backgroundColor: `${tint}12` }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {w > 0 && (
        <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, width: band, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-band, w] }) }] }}>
          <LinearGradient colors={[`${tint}00`, `${tint}1F`, `${tint}00`]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ flex: 1 }} />
        </Animated.View>
      )}
    </View>
  );
}
