import { useEffect, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '@bible/core';
import { useSettings } from './settings';
import { usePresence } from './motion';
import { overlayClosed, overlayOpened } from './overlay';
import { isTamil, scriptStyle } from './theme';
import { KEEP_WORDS, pageMargin } from './ui';

/**
 * Bottom sheet used for versions, book picker, search and settings. Large targets, no gesture needed to close.
 * The backdrop fades while only the sheet slides, and the sheet stays mounted until it has slid away, so
 * the screen behind doesn't jump and the sheet's content doesn't change while it closes.
 */
/** footer: stays in view below the scrolling content (e.g. the meaning of the word just tapped). */
export function Sheet({
  visible,
  title,
  subtitle,
  onClose,
  children,
  footer,
  scrollRef,
  onScrollY,
  onViewHeight,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  /** For sheets that scroll their own content into view (the Original sheet keeps the tapped word visible). */
  scrollRef?: RefObject<ComponentRef<typeof ScrollView> | null>;
  onScrollY?: (y: number) => void;
  onViewHeight?: (h: number) => void;
}) {
  const { colors, s } = useSettings();
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  // Slides up with a gentle slow-down and slides away a little quicker (motion.tsx), staying mounted until it's gone.
  const { mounted, progress } = usePresence(visible);
  // While the sheet is up (and just after it closes), taps on the page behind are ignored: the tap that closes
  // a sheet only closes it.
  useEffect(() => {
    if (!visible) return;
    overlayOpened();
    return overlayClosed;
  }, [visible]);

  return (
    <Modal visible={mounted} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: progress }]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel={t(s.uiLang, 'close')} />
      </Animated.View>
      {/* The keyboard pushes the sheet up, so a note being typed and its Save button stay visible. */}
      <KeyboardAvoidingView style={styles.bottom} pointerEvents="box-none" behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Animated.View
          role="dialog"
          aria-label={title}
          aria-modal
          accessibilityViewIsModal
          style={[
            styles.sheet,
            { paddingHorizontal: pageMargin(width) },
            { backgroundColor: colors.bg, borderColor: colors.border, paddingBottom: insets.bottom + 16 },
            { transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }] },
          ]}
        >
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              {/* Tamil titles a little smaller and capped under large system fonts, so a long word never splits mid-word. */}
              <Text
                style={[styles.title, { color: colors.text }, isTamil(title) && { fontSize: 18 }, scriptStyle(title, 18, true, 1.35), KEEP_WORDS]}
                maxFontSizeMultiplier={isTamil(title) ? (width < 360 ? 1.1 : 1.2) : 1.3}
                accessibilityRole="header"
              >
                {title}
              </Text>
              {!!subtitle && <Text style={[styles.subtitle, { color: colors.muted }, scriptStyle(subtitle, 14, false, 1.5)]}>{subtitle}</Text>}
            </View>
            <Pressable onPress={onClose} style={[styles.close, { backgroundColor: colors.surface }]} accessibilityRole="button" accessibilityLabel={t(s.uiLang, 'close')}>
              <Text style={{ color: colors.text, fontSize: 18 }}>✕</Text>
            </Pressable>
          </View>
          <ScrollView
            ref={scrollRef}
            onScroll={onScrollY ? (e) => onScrollY(e.nativeEvent.contentOffset.y) : undefined}
            scrollEventThrottle={onScrollY ? 16 : undefined}
            onLayout={onViewHeight ? (e) => onViewHeight(e.nativeEvent.layout.height) : undefined}
            keyboardShouldPersistTaps="handled"
            style={Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null}>{children}</ScrollView>
          {footer}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0,0,0,0.35)' },
  bottom: { flex: 1, justifyContent: 'flex-end' },
  sheet: { maxHeight: '85%', borderTopLeftRadius: 20, borderTopRightRadius: 20, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 20, paddingTop: 12, width: '100%', maxWidth: 720, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 8 },
  title: { fontSize: 20, fontWeight: '700' },
  subtitle: { fontSize: 14, marginTop: 2 },
  close: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});

/**
 * For sheets opened "for" something (a verse) and closed by setting it to null: keeps the last value so
 * the sheet still shows it while sliding away.
 */
export function useLastValue<T>(value: T | null): T | null {
  const [last, setLast] = useState(value);
  if (value !== null && value !== last) setLast(value);
  return value ?? last;
}
