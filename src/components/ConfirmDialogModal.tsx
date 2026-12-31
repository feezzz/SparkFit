import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, DUO_CARD } from '../theme/tokens';

export interface ConfirmDialogAction {
  label: string;
  sublabel?: string;
  tone?: 'primary' | 'danger' | 'neutral';
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}

interface ConfirmDialogModalProps {
  visible: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  iconTone?: 'danger' | 'warning' | 'info';
  title: string;
  message: string;
  actions: ConfirmDialogAction[];
  cancelLabel?: string;
  onClose: () => void;
}

export function ConfirmDialogModal({
  visible,
  icon = 'alert-circle',
  iconTone = 'warning',
  title,
  message,
  actions,
  cancelLabel = '取消',
  onClose,
}: ConfirmDialogModalProps) {
  if (!visible) return null;

  const iconPalette =
    iconTone === 'danger'
      ? { bg: COLORS.dangerSoft, fg: COLORS.danger }
      : iconTone === 'info'
        ? { bg: COLORS.blueSoft, fg: COLORS.blueDark }
        : { bg: COLORS.primarySoft, fg: COLORS.primaryDark };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet} accessibilityViewIsModal>
          <View style={[styles.iconCircle, { backgroundColor: iconPalette.bg }]}>
            <Ionicons name={icon} size={26} color={iconPalette.fg} />
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          <View style={styles.actionsWrap}>
            {actions.map((action, idx) => {
              const tone = action.tone ?? 'primary';
              return (
                <Pressable
                  key={`${action.label}_${idx}`}
                  onPress={() => {
                    onClose();
                    action.onPress();
                  }}
                  style={({ pressed }) => [
                    styles.actionBtn,
                    tone === 'danger' && styles.actionDanger,
                    tone === 'primary' && styles.actionPrimary,
                    tone === 'neutral' && styles.actionNeutral,
                    pressed && { opacity: 0.82 },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={action.label}
                >
                  <View style={styles.actionTitleRow}>
                    {action.icon && (
                      <Ionicons
                        name={action.icon}
                        size={16}
                        color={
                          tone === 'danger'
                            ? COLORS.white
                            : tone === 'primary'
                              ? COLORS.obsidian
                              : COLORS.inkStrong
                        }
                      />
                    )}
                    <Text
                      style={[
                        styles.actionLabel,
                        tone === 'danger' && styles.actionLabelWhite,
                        tone === 'primary' && styles.actionLabelObsidian,
                      ]}
                    >
                      {action.label}
                    </Text>
                  </View>
                  {action.sublabel ? (
                    <Text
                      style={[
                        styles.actionSub,
                        tone === 'danger' && styles.actionSubLight,
                      ]}
                    >
                      {action.sublabel}
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}

            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.cancelBtn, pressed && { opacity: 0.78 }]}
              accessibilityRole="button"
              accessibilityLabel={cancelLabel}
            >
              <Text style={styles.cancelText}>{cancelLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.62)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    ...DUO_CARD,
    width: '100%',
    maxWidth: 368,
    padding: 20,
    alignItems: 'center',
    borderRadius: 24,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.inkStrong,
    textAlign: 'center',
  },
  message: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.inkSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 16,
  },
  actionsWrap: {
    width: '100%',
    gap: 8,
  },
  actionBtn: {
    width: '100%',
    minHeight: 46,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 3.5,
  },
  actionPrimary: {
    backgroundColor: COLORS.primary,
    borderBottomColor: COLORS.primaryDark,
  },
  actionDanger: {
    backgroundColor: COLORS.danger,
    borderBottomColor: COLORS.dangerDark,
  },
  actionNeutral: {
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    borderBottomColor: '#94A3B8',
  },
  actionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  actionLabelWhite: {
    color: COLORS.white,
  },
  actionLabelObsidian: {
    color: COLORS.obsidian,
  },
  actionSub: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.inkSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
  actionSubLight: {
    color: 'rgba(255, 255, 255, 0.88)',
  },
  cancelBtn: {
    width: '100%',
    minHeight: 44,
    borderRadius: 13,
    backgroundColor: COLORS.cardSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
});
