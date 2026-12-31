import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { COLORS, DUO_CARD, TABULAR_NUMS } from '../theme/tokens';
import type { CheckInCelebration } from '../types/fitness';
import { BadgeIcon } from './BadgeIcon';
import { SparkyMascot } from './SparkyMascot';

interface CheckInModalProps {
  celebration: CheckInCelebration | null;
  onClose: () => void;
  onAddPracticedExercises?: () => void;
  onCapturePhoto?: (source: 'camera' | 'library') => void;
}

export function CheckInModal({
  celebration,
  onClose,
  onAddPracticedExercises,
  onCapturePhoto,
}: CheckInModalProps) {
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    if (!celebration) return;
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (!active) return;
        if (reduced) {
          scaleAnim.setValue(1);
          return;
        }
        scaleAnim.setValue(0.9);
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 7,
          tension: 95,
          useNativeDriver: true,
        }).start();
      })
      .catch(() => scaleAnim.setValue(1));
    return () => {
      active = false;
    };
  }, [celebration, scaleAnim]);

  if (!celebration) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Animated.View style={[styles.sheet, { transform: [{ scale: scaleAnim }] }]}>
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* High-Contrast Obsidian & Emerald Victory Stage */}
            <View style={styles.heroTop}>
              <SparkyMascot mood="celebrate" size={96} onVibrantBg />
              <Text style={styles.headline}>打卡成功</Text>
              <View style={styles.workoutPill}>
                <Ionicons name="checkmark-circle" size={14} color={COLORS.duoGreen} />
                <Text style={styles.workoutPillText}>{celebration.workoutTitle}</Text>
              </View>
            </View>

            <View style={styles.body}>
              {celebration.leveledUp && (
                <View style={styles.levelUpCard}>
                  <Ionicons name="sparkles" size={17} color={COLORS.goldDark} />
                  <Text style={styles.levelUpText}>
                    Lv.{celebration.previousLevel} → Lv.{celebration.newLevel} ·{' '}
                    {celebration.newLevelTitle}
                  </Text>
                </View>
              )}

              {/* 3 Athletic Stat Cards (Zero Emojis) */}
              <View style={styles.statsRow}>
                <View style={[styles.statBox, { borderBottomColor: COLORS.gold }]}>
                  <Ionicons name="flash" size={16} color={COLORS.goldDark} />
                  <Text style={[styles.statNum, TABULAR_NUMS, { color: COLORS.goldDark }]}>
                    {celebration.xpGained > 0 ? `+${celebration.xpGained}` : celebration.newTotalXp}
                  </Text>
                  <Text style={styles.statTag}>
                    {celebration.xpGained > 0 ? 'XP' : '总 XP'}
                  </Text>
                </View>

                <View style={[styles.statBox, { borderBottomColor: COLORS.primary }]}>
                  <Ionicons name="flame" size={16} color={COLORS.primaryDark} />
                  <Text style={[styles.statNum, TABULAR_NUMS, { color: COLORS.primaryDark }]}>
                    {celebration.currentStreak}
                  </Text>
                  <Text style={styles.statTag}>连击天</Text>
                </View>

                <View style={[styles.statBox, { borderBottomColor: COLORS.duoGreenDark }]}>
                  <Ionicons name="checkmark-done" size={16} color={COLORS.duoGreenDark} />
                  <Text style={[styles.statNum, TABULAR_NUMS, { color: COLORS.duoGreenDark }]}>
                    {celebration.completedSets}/{celebration.totalSets}
                  </Text>
                  <Text style={styles.statTag}>完成组</Text>
                </View>
              </View>

              {/* Practiced Projects Summary or Check-In-First Prompt */}
              {celebration.practicedExerciseNames.length > 0 ? (
                <View style={styles.practicedBox}>
                  <View style={styles.practicedHead}>
                    <Ionicons name="checkmark-done" size={15} color={COLORS.duoGreenDark} />
                    <Text style={styles.practicedTitle}>
                      今日已练项目（{celebration.practicedExerciseCount} 项 · 自动保存历史）
                    </Text>
                  </View>
                  <View style={styles.practicedChips}>
                    {celebration.practicedExerciseNames.map((name, idx) => (
                      <View key={`${name}_${idx}`} style={styles.practicedChip}>
                        <Text style={styles.practicedChipText}>{name}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : (
                <View style={styles.addPromptBox}>
                  <View style={styles.practicedHead}>
                    <Ionicons name="sparkles" size={15} color={COLORS.purple} />
                    <Text style={[styles.practicedTitle, { color: COLORS.purpleDark }]}>
                      已打卡！接着记录今天练了什么项目
                    </Text>
                  </View>
                  <Text style={styles.addPromptSub}>
                    随时把今天做过的项目添加上去，当天可随时查看，过了今天自动保存到历史记录。
                  </Text>
                </View>
              )}

              {celebration.newlyUnlockedBadges.length > 0 && (
                <View style={styles.badgesWrap}>
                  <View style={styles.badgesHeadRow}>
                    <Ionicons name="ribbon" size={15} color={COLORS.goldDark} />
                    <Text style={styles.badgesTitle}>解锁新勋章</Text>
                  </View>
                  <View style={styles.badgesRow}>
                    {celebration.newlyUnlockedBadges.map((b) => (
                      <View key={b.id} style={styles.badgeCard}>
                        <BadgeIcon badge={b} unlocked size={52} />
                        <Text style={styles.badgeName}>{b.title}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {onAddPracticedExercises ? (
                <View style={styles.modalActions}>
                  <Pressable
                    onPress={() => {
                      onClose();
                      onAddPracticedExercises();
                    }}
                    style={({ pressed }) => [styles.addProjectsBtn, pressed && { opacity: 0.84 }]}
                    accessibilityRole="button"
                    accessibilityLabel="添加今天练过的项目"
                  >
                    <Ionicons name="add-circle" size={18} color={COLORS.white} />
                    <Text style={styles.addProjectsText}>
                      {celebration.practicedExerciseCount > 0
                        ? '继续添加已练项目'
                        : '添加今日已练项目'}
                    </Text>
                  </Pressable>

                  {onCapturePhoto && (
                    <View style={styles.photoRow}>
                      <Pressable
                        onPress={() => {
                          onClose();
                          onCapturePhoto('camera');
                        }}
                        style={({ pressed }) => [styles.photoActionBtn, pressed && { opacity: 0.8 }]}
                        accessibilityRole="button"
                        accessibilityLabel="拍一张打卡纪念照"
                      >
                        <Ionicons name="camera-outline" size={16} color={COLORS.blueDark} />
                        <Text style={styles.photoActionText}>拍打卡照</Text>
                      </Pressable>

                      <Pressable
                        onPress={() => {
                          onClose();
                          onCapturePhoto('library');
                        }}
                        style={({ pressed }) => [styles.photoActionBtn, pressed && { opacity: 0.8 }]}
                        accessibilityRole="button"
                        accessibilityLabel="从相册选择打卡照"
                      >
                        <Ionicons name="images-outline" size={16} color={COLORS.blueDark} />
                        <Text style={styles.photoActionText}>相册选图</Text>
                      </Pressable>
                    </View>
                  )}

                  <Pressable
                    onPress={onClose}
                    style={({ pressed }) => [styles.secondaryCloseBtn, pressed && { opacity: 0.8 }]}
                    accessibilityRole="button"
                    accessibilityLabel="关闭打卡战报"
                  >
                    <Text style={styles.secondaryCloseText}>
                      {celebration.practicedExerciseCount > 0 ? '完成' : '稍后再添'}
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  onPress={onClose}
                  style={({ pressed }) => [styles.confirmBtn, pressed && { opacity: 0.84 }]}
                  accessibilityRole="button"
                  accessibilityLabel="关闭打卡战报"
                >
                  <Text style={styles.confirmText}>继续加油</Text>
                </Pressable>
              )}
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.64)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    ...DUO_CARD,
    width: '100%',
    maxWidth: 380,
    maxHeight: '86%',
    overflow: 'hidden',
    borderRadius: 26,
  },
  heroTop: {
    backgroundColor: COLORS.obsidian,
    alignItems: 'center',
    paddingTop: 24,
    paddingBottom: 20,
    paddingHorizontal: 16,
    borderBottomWidth: 4,
    borderBottomColor: COLORS.duoGreen,
  },
  headline: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.white,
    marginTop: 8,
  },
  workoutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 8,
    backgroundColor: COLORS.obsidianLight,
    borderWidth: 1,
    borderColor: COLORS.obsidianBorder,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  workoutPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  body: {
    padding: 16,
  },
  levelUpCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1.5,
    borderColor: COLORS.goldBorder,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  levelUpText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.goldDark,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderBottomWidth: 3.5,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
  },
  statNum: {
    fontSize: 20,
    fontWeight: '700',
  },
  statTag: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  badgesWrap: {
    backgroundColor: COLORS.bg,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    marginBottom: 16,
    alignItems: 'center',
  },
  badgesHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 10,
  },
  badgesTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  badgeCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.goldBorder,
    padding: 10,
    alignItems: 'center',
    minWidth: 96,
  },
  badgeName: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkStrong,
    marginTop: 4,
  },
  confirmBtn: {
    minHeight: 48,
    backgroundColor: COLORS.duoGreen,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 4,
    borderBottomColor: COLORS.duoGreenDark,
  },
  confirmText: {
    color: COLORS.obsidian,
    fontSize: 16,
    fontWeight: '700',
  },
  practicedBox: {
    backgroundColor: COLORS.duoGreenSoft,
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: COLORS.duoGreenBorder,
    padding: 12,
    marginBottom: 14,
  },
  addPromptBox: {
    backgroundColor: COLORS.purpleSoft,
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: COLORS.purpleBorder,
    padding: 12,
    marginBottom: 14,
  },
  practicedHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  practicedTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.duoGreenDark,
  },
  practicedChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  practicedChip: {
    backgroundColor: COLORS.white,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.duoGreenBorder,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  practicedChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  addPromptSub: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.inkSecondary,
    lineHeight: 18,
  },
  modalActions: {
    gap: 8,
  },
  addProjectsBtn: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.purple,
    borderRadius: 16,
    borderBottomWidth: 4,
    borderBottomColor: COLORS.purpleDark,
  },
  addProjectsText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryCloseBtn: {
    minHeight: 44,
    backgroundColor: COLORS.cardSoft,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryCloseText: {
    color: COLORS.inkSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  photoRow: {
    flexDirection: 'row',
    gap: 8,
  },
  photoActionBtn: {
    flex: 1,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.blueSoft,
    borderWidth: 1.2,
    borderColor: COLORS.blueBorder,
    borderRadius: 13,
  },
  photoActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.blueDark,
  },
});
