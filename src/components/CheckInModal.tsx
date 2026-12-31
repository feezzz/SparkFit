import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import {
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
}

export function CheckInModal({ celebration, onClose }: CheckInModalProps) {
  const scaleAnim = useRef(new Animated.Value(0.84)).current;

  useEffect(() => {
    if (!celebration) return;
    scaleAnim.setValue(0.84);
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 6,
      tension: 90,
      useNativeDriver: true,
    }).start();
  }, [celebration, scaleAnim]);

  if (!celebration) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Animated.View style={[styles.sheet, { transform: [{ scale: scaleAnim }] }]}>
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Chunky Duo Green Victory Top */}
            <View style={styles.heroTop}>
              <SparkyMascot mood="celebrate" size={96} onVibrantBg />
              <Text style={styles.headline}>打卡成功！</Text>
              <View style={styles.workoutPill}>
                <Text style={styles.workoutPillText}>{celebration.workoutTitle}</Text>
              </View>
            </View>

            <View style={styles.body}>
              {celebration.leveledUp && (
                <View style={styles.levelUpCard}>
                  <Ionicons name="sparkles" size={18} color={COLORS.goldDark} />
                  <Text style={styles.levelUpText}>
                    Lv.{celebration.previousLevel} → Lv.{celebration.newLevel}「
                    {celebration.newLevelTitle}」
                  </Text>
                </View>
              )}

              {/* 3 Bold Duo Stat Cards */}
              <View style={styles.statsRow}>
                <View style={[styles.statBox, { borderColor: COLORS.gold, borderBottomColor: COLORS.goldDark }]}>
                  <Text style={[styles.statNum, TABULAR_NUMS, { color: COLORS.goldDark }]}>
                    +{celebration.xpGained}
                  </Text>
                  <Text style={styles.statTag}>XP</Text>
                </View>

                <View style={[styles.statBox, { borderColor: COLORS.primary, borderBottomColor: COLORS.primaryDark }]}>
                  <Text style={[styles.statNum, TABULAR_NUMS, { color: COLORS.primaryDark }]}>
                    🔥 {celebration.currentStreak}
                  </Text>
                  <Text style={styles.statTag}>连击</Text>
                </View>

                <View style={[styles.statBox, { borderColor: COLORS.duoGreen, borderBottomColor: COLORS.duoGreenDark }]}>
                  <Text style={[styles.statNum, TABULAR_NUMS, { color: COLORS.duoGreenDark }]}>
                    {celebration.completedSets}/{celebration.totalSets}
                  </Text>
                  <Text style={styles.statTag}>组数</Text>
                </View>
              </View>

              {celebration.newlyUnlockedBadges.length > 0 && (
                <View style={styles.badgesWrap}>
                  <Text style={styles.badgesTitle}>🏅 新勋章解锁</Text>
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

              <Pressable
                onPress={onClose}
                style={({ pressed }) => [styles.duoConfirmBtn, pressed && styles.duoConfirmPressed]}
              >
                <Text style={styles.duoConfirmText}>继续加油</Text>
              </Pressable>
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
    backgroundColor: 'rgba(20, 27, 43, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    ...DUO_CARD,
    width: '100%',
    maxWidth: 376,
    maxHeight: '86%',
    overflow: 'hidden',
    borderRadius: 26,
  },
  heroTop: {
    backgroundColor: COLORS.duoGreen,
    alignItems: 'center',
    paddingTop: 22,
    paddingBottom: 18,
    paddingHorizontal: 16,
    borderBottomWidth: 4,
    borderBottomColor: COLORS.duoGreenDark,
  },
  headline: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.white,
    marginTop: 6,
  },
  workoutPill: {
    marginTop: 6,
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  workoutPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.white,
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
    borderWidth: 2,
    borderColor: COLORS.gold,
    borderRadius: 14,
    paddingVertical: 9,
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
    borderWidth: 2,
    borderBottomWidth: 4,
    paddingVertical: 10,
    alignItems: 'center',
  },
  statNum: {
    fontSize: 17,
    fontWeight: '700',
  },
  statTag: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  badgesWrap: {
    backgroundColor: COLORS.bg,
    borderRadius: 16,
    padding: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    marginBottom: 16,
    alignItems: 'center',
  },
  badgesTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkStrong,
    marginBottom: 10,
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
    borderWidth: 2,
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
  duoConfirmBtn: {
    backgroundColor: COLORS.duoGreen,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 4,
    borderBottomColor: COLORS.duoGreenDark,
  },
  duoConfirmPressed: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 2,
  },
  duoConfirmText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
});
