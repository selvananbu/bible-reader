import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState, type ComponentProps } from 'react';
import { AccessibilityInfo, Animated, Easing, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { overlayClosed, overlayOpened } from './overlay';
import { useSettings } from './settings';
import { scriptStyle } from './theme';
import { Button, SPACE } from './ui';

/**
 * The app's own confirmation dialog (used instead of the system alert, so it matches the app in both themes and
 * in Tamil): an icon, a short question, the thing it applies to, then Cancel and the action.
 * Buttons are stacked full width. The destructive action is red and says exactly what it does; with stayFirst the
 * cancel answer is the highlighted first button instead (e.g. "Keep reading" over "Close app").
 * Tapping outside cancels (and, like every overlay, that tap does nothing else).
 */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  icon = 'trash-outline',
  destructive = true,
  stayFirst = false,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  destructive?: boolean;
  /** Highlight the cancel answer and put it first: for dialogs where staying is the answer we hope for. */
  stayFirst?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { colors, scheme } = useSettings();
  const [anim] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!visible) return;
    overlayOpened();
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (!live) return;
        anim.setValue(0);
        Animated.timing(anim, { toValue: 1, duration: reduce ? 0 : 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
      });
    return () => {
      live = false;
      overlayClosed();
    };
  }, [visible, anim]);

  const danger = scheme === 'dark' ? '#F2797B' : '#C62828';
  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={onCancel}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: anim }]}>
        <Pressable style={{ flex: 1 }} onPress={onCancel} accessibilityLabel={cancelLabel} />
      </Animated.View>
      <View style={styles.center} pointerEvents="box-none">
        <Animated.View
          role="alertdialog"
          aria-label={title}
          aria-modal
          accessibilityViewIsModal
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
            { opacity: anim, transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) }] },
          ]}
        >
          <View style={[styles.icon, { backgroundColor: destructive ? `${danger}22` : colors.chipBg }]}>
            <Ionicons name={icon} size={24} color={destructive ? danger : colors.accent} />
          </View>
          <Text style={[styles.title, { color: colors.text }, scriptStyle(title, 20, true, 1.35)]} accessibilityRole="header">
            {title}
          </Text>
          <Text style={[styles.message, { color: colors.muted }, scriptStyle(message, 16, false, 1.6)]}>{message}</Text>
          {/* Stacked full width, so long Tamil labels show in full on any phone. */}
          <View style={styles.actions}>
            {stayFirst ? (
              <>
                <Button label={cancelLabel} variant="primary" onPress={onCancel} />
                <Button label={confirmLabel} onPress={onConfirm} />
              </>
            ) : (
              <>
                <Button label={confirmLabel} variant={destructive ? 'danger' : 'primary'} onPress={onConfirm} />
                <Button label={cancelLabel} onPress={onCancel} />
              </>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0,0,0,0.45)' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 400, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: SPACE.xl, alignItems: 'center' },
  actions: { alignSelf: 'stretch', gap: SPACE.md, marginTop: SPACE.xl },
  icon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  title: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  message: { fontSize: 16, lineHeight: 23, textAlign: 'center', marginTop: 8 },
});
