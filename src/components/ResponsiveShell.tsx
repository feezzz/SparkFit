import React from 'react';
import { Platform, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { COLORS } from '../theme/tokens';

/**
 * Keeps the app full-bleed on phones while framing it in a sleek,
 * centered mobile app viewport on wide desktop browsers so controls never stretch awkwardly.
 */
export function ResponsiveAppShell({ children }: { children: React.ReactNode }) {
  const { width } = useWindowDimensions();

  if (Platform.OS !== 'web' || width <= 520) {
    return <View style={styles.nativeFull}>{children}</View>;
  }

  return (
    <View style={styles.desktopStage}>
      <View style={styles.mobileFrame}>{children}</View>
    </View>
  );
}

/**
 * Constrains full-screen modals on wide desktop browsers to match the mobile frame.
 */
export function ResponsiveModalSheet({ children }: { children: React.ReactNode }) {
  const { width } = useWindowDimensions();

  if (Platform.OS !== 'web' || width <= 520) {
    return <View style={styles.nativeFull}>{children}</View>;
  }

  return (
    <View style={styles.modalBackdropDesktop}>
      <View style={styles.modalCardDesktop}>{children}</View>
    </View>
  );
}

const desktopFrameShadow: ViewStyle =
  Platform.OS === 'web'
    ? ({
        boxShadow: '0 24px 64px rgba(21, 29, 44, 0.16), 0 0 0 1px rgba(21, 29, 44, 0.06)',
      } as ViewStyle)
    : {};

const styles = StyleSheet.create({
  nativeFull: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  desktopStage: {
    flex: 1,
    backgroundColor: COLORS.studioBg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  mobileFrame: {
    flex: 1,
    width: '100%',
    maxWidth: 440,
    backgroundColor: COLORS.bg,
    borderRadius: 28,
    overflow: 'hidden',
    ...desktopFrameShadow,
  },
  modalBackdropDesktop: {
    flex: 1,
    backgroundColor: 'rgba(21, 29, 44, 0.48)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  modalCardDesktop: {
    flex: 1,
    width: '100%',
    maxWidth: 440,
    maxHeight: 860,
    backgroundColor: COLORS.bg,
    borderRadius: 26,
    overflow: 'hidden',
    ...desktopFrameShadow,
  },
});
