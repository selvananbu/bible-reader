import { t } from '@bible/core';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';
import { guard } from './overlay';
import { useSettings } from './settings';

/** One-tap light/dark switch for the top bars. The default stays "system"; Settings keeps the full choice. */
export function ThemeToggle({ style }: { style?: StyleProp<ViewStyle> }) {
  const { s, set, scheme, colors } = useSettings();
  const dark = scheme === 'dark';
  const label = t(s.uiLang, dark ? 'switchToLight' : 'switchToDark');
  return (
    <Pressable
      onPress={guard(() => set({ theme: dark ? 'light' : 'dark' }))}
      style={style}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
    >
      <Ionicons name={dark ? 'sunny-outline' : 'moon-outline'} size={22} color={colors.text} />
    </Pressable>
  );
}
