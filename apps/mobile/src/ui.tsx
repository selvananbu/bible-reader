import { Ionicons } from '@expo/vector-icons';
import { Children, type ComponentProps, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSettings } from './settings';

/** One spacing scale and one button system for the whole app, so every button lines up the same way. */
export const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20 } as const;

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
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [styles.base, lg ? styles.lg : styles.md, box, pressed && { opacity: 0.75 }, style]}
    >
      {icon && <Ionicons name={icon} size={lg ? 20 : 18} color={fg} />}
      <Text style={[styles.label, { color: fg, fontSize: lg ? 17 : 15 }]} numberOfLines={1}>
        {label}
      </Text>
      {iconRight && <Ionicons name={iconRight} size={lg ? 20 : 18} color={fg} />}
    </Pressable>
  );
}

/** Buttons side by side: equal widths, one gap. */
export function ButtonRow({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.row, style]}>
      {Children.toArray(children).map((child, i) => (
        <View key={i} style={styles.cell}>
          {child}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACE.sm, borderWidth: 1.5 },
  lg: { minHeight: 52, borderRadius: 14, paddingHorizontal: SPACE.xl },
  md: { minHeight: 44, borderRadius: 12, paddingHorizontal: SPACE.lg, alignSelf: 'flex-start' },
  label: { fontWeight: '700' },
  row: { flexDirection: 'row', gap: SPACE.md },
  cell: { flex: 1 },
});
