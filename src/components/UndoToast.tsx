import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { COLORS, HIT_SLOP_SM } from '../theme/tokens';
import type { UndoStateSnapshot } from '../types/fitness';

interface UndoToastProps {
  snapshot: UndoStateSnapshot | null;
  onUndo: () => void;
  onDismiss: () => void;
  bottomOffset?: number;
  durationMs?: number;
}

export function UndoToast({
  snapshot,
  onUndo,
  onDismiss,
  bottomOffset = 74,
  durationMs = 5000,
}: UndoToastProps) {
  useEffect(() => {
    if (!snapshot) return;
    const timer = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timer);
  }, [snapshot, onDismiss, durationMs]);

  if (!snapshot) return null;

  return (
    <View
      style={[styles.wrap, { bottom: bottomOffset }]}
      pointerEvents="box-none"
      accessibilityLiveRegion="polite"
    >
      <View style={styles.toast}>
        <Ionicons name="arrow-undo-circle" size={18} color={COLORS.primary} />
        <Text style={styles.label} numberOfLines={1}>
          {snapshot.label}
        </Text>
        <Pressable
          onPress={onUndo}
          style={({ pressed }) => [styles.undoBtn, pressed && { opacity: 0.78 }]}
          hitSlop={HIT_SLOP_SM}
          accessibilityRole="button"
          accessibilityLabel="撤销刚才的操作"
        >
          <Text style={styles.undoText}>撤销</Text>
        </Pressable>
        <Pressable
          onPress={onDismiss}
          style={({ pressed }) => [styles.closeBtn, pressed && { opacity: 0.72 }]}
          hitSlop={HIT_SLOP_SM}
          accessibilityRole="button"
          accessibilityLabel="关闭提示"
        >
          <Ionicons name="close" size={15} color="#CBD5E1" />
        </Pressable>
      </View>
    </View>
  );
}

const toastShadow: ViewStyle =
  Platform.OS === 'web'
    ? ({
        boxShadow: '0 10px 26px rgba(15, 23, 42, 0.28)',
      } as ViewStyle)
    : {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.24,
        shadowRadius: 12,
        elevation: 8,
      };

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 50,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.obsidian,
    borderWidth: 1.5,
    borderColor: COLORS.obsidianBorder,
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 13,
    ...toastShadow,
  },
  label: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.white,
  },
  undoBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  undoText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.obsidian,
  },
  closeBtn: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
