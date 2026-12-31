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
import { COLORS, SHADOW_CARD } from '../theme/tokens';
import type { CheckInCelebration } from '../types/fitness';
import { BadgeIcon } from './BadgeIcon';
import { SparkyMascot } from './SparkyMascot';

interface CheckInModalProps {
  celebration: CheckInCelebration | null;
  onClose: () => void;
}

const CONFETTI_DOTS = [
  { left: '10%', top: 18, color: '#FF6B2C', size: 10 },
  { left: '22%', top: 44, color: '#22C55E', size: 8 },
  { left: '34%', top: 14, color: '#F59E0B', size: 11 },
  { left: '52%', top: 24, color: '#3B82F6', size: 9 },
  { left: '68%', top: 12, color: '#EC4899', size: 10 },
  { left: '80%', top: 38, color: '#8B5CF6', size: 9 },
  { left: '88%', top: 18, color: '#FF6B2C', size: 8 },
] as const;

export function CheckInModal({ celebration, onClose }: CheckInModalProps) {
  const scaleAnim = useRef(new Animated.Value(0.82)).current;
  const confettiAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!celebration) return;
    scaleAnim.setValue(0.82);
    confettiAnim.setValue(0);

    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 90,
        useNativeDriver: true,
      }),
      Animated.timing(confettiAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
    ]).start();
  }, [celebration, scaleAnim, confettiAnim]);

  if (!celebration) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Animated.View
          style={[
            styles.sheet,
            {
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* Decorative playful confetti dots */}
          {CONFETTI_DOTS.map((dot, idx) => (
            <Animated.View
              key={idx}
              pointerEvents="none"
              style={[
                styles.confettiDot,
                {
                  left: dot.left,
                  top: dot.top,
                  width: dot.size,
                  height: dot.size,
                  borderRadius: dot.size / 2,
                  backgroundColor: dot.color,
                  opacity: confettiAnim,
                  transform: [
                    {
                      translateY: confettiAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-18, 6],
                      }),
                    },
                  ],
                },
              ]}
            />
          ))}

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <SparkyMascot mood="celebrate" size={108} />

            <Text style={styles.headline}>今日打卡成功！</Text>
            <Text style={styles.subtitle}>{celebration.workoutTitle}</Text>

            {/* Level-Up Callout */}
            {celebration.leveledUp && (
              <View style={styles.levelUpBanner}>
                <Ionicons name="sparkles" size={18} color={COLORS.goldDark} />
                <Text style={styles.levelUpText}>
                  升级啦！Lv.{celebration.previousLevel} → Lv.{celebration.newLevel}「
                  {celebration.newLevelTitle}」
                </Text>
              </View>
            )}

            {/* Key Rewards Row */}
            <View style={styles.statsRow}>
              <View style={[styles.statPill, { backgroundColor: COLORS.goldSoft, borderColor: COLORS.goldBorder }]}>
                <Text style={[styles.statValue, { color: COLORS.goldDark }]}>
                  +{celebration.xpGained} XP
                </Text>
                <Text style={styles.statLabel}>获得经验</Text>
              </View>
              <View style={[styles.statPill, { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primaryBorder }]}>
                <Text style={[styles.statValue, { color: COLORS.primaryDark }]}>
                  🔥 {celebration.currentStreak} 天
                </Text>
                <Text style={styles.statLabel}>连续打卡</Text>
              </View>
              <View style={[styles.statPill, { backgroundColor: COLORS.successSoft, borderColor: COLORS.successBorder }]}>
                <Text style={[styles.statValue, { color: COLORS.successDark }]}>
                  {celebration.completedSets}/{celebration.totalSets}
                </Text>
                <Text style={styles.statLabel}>完成组数</Text>
              </View>
            </View>

            {/* Newly Unlocked Badges */}
            {celebration.newlyUnlockedBadges.length > 0 && (
              <View style={styles.badgesBox}>
                <Text style={styles.badgesTitle}>🏅 解锁新成就徽章！</Text>
                <View style={styles.badgesList}>
                  {celebration.newlyUnlockedBadges.map((b) => (
                    <View key={b.id} style={styles.badgeItem}>
                      <BadgeIcon badge={b} unlocked size={52} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.badgeName}>{b.title}</Text>
                        <Text style={styles.badgeDesc}>{b.description}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.confirmBtn, pressed && styles.confirmBtnPressed]}
            >
              <Text style={styles.confirmBtnText}>收下燃力奖励！</Text>
            </Pressable>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    ...SHADOW_CARD,
    width: '100%',
    maxWidth: 400,
    maxHeight: '86%',
    overflow: 'hidden',
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 20,
  },
  confettiDot: {
    position: 'absolute',
  },
  content: {
    alignItems: 'center',
  },
  headline: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.ink,
    marginTop: 6,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.inkSecondary,
    marginTop: 4,
    marginBottom: 14,
  },
  levelUpBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1.5,
    borderColor: COLORS.goldBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
    width: '100%',
    justifyContent: 'center',
  },
  levelUpText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.goldDark,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
    marginBottom: 16,
  },
  statPill: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.inkSecondary,
    marginTop: 3,
    fontWeight: '600',
  },
  badgesBox: {
    width: '100%',
    backgroundColor: COLORS.bg,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  badgesTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
    marginBottom: 10,
  },
  badgesList: {
    gap: 10,
  },
  badgeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  badgeName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
  },
  badgeDesc: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  confirmBtn: {
    width: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 4,
    borderBottomColor: COLORS.primaryDark,
  },
  confirmBtnPressed: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 2,
  },
  confirmBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
  },
});
