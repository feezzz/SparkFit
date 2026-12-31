import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS, SHADOW_CARD, WEEKDAY_LABELS } from '../theme/tokens';
import type { Exercise, PlanDay, WorkoutPlan } from '../types/fitness';
import { ResponsiveModalSheet } from './ResponsiveShell';

interface SwapWorkoutModalProps {
  visible: boolean;
  plans: WorkoutPlan[];
  exercises: Exercise[];
  onSelectDay: (planDay: PlanDay, sourcePlan?: WorkoutPlan) => void;
  onStartEmptyCustom: () => void;
  onClose: () => void;
}

export function SwapWorkoutModal({
  visible,
  plans,
  exercises,
  onSelectDay,
  onStartEmptyCustom,
  onClose,
}: SwapWorkoutModalProps) {
  const exerciseMap = new Map(exercises.map((e) => [e.id, e.name]));

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <ResponsiveModalSheet>
        <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={COLORS.ink} />
          </Pressable>
          <Text style={styles.title}>换一套今日训练</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.hint}>
            只替换今天的训练内容，不会改动你的长期健身计划。随时随地按今天状态灵活选！
          </Text>

          <Pressable
            onPress={() => {
              onStartEmptyCustom();
              onClose();
            }}
            style={styles.customBlankCard}
          >
            <View style={styles.blankIcon}>
              <Ionicons name="sparkles" size={20} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.blankTitle}>从空白开始 · 自由挑动作</Text>
              <Text style={styles.blankSub}>清空今日预设，自己从动作库组合今天的训练</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.inkMuted} />
          </Pressable>

          {plans.map((plan) => {
            const trainingDays = plan.days.filter((d) => !d.isRestDay && d.exercises.length > 0);
            if (trainingDays.length === 0) return null;

            return (
              <View key={plan.id} style={styles.planGroup}>
                <View style={styles.planHeader}>
                  <Text style={styles.planName}>{plan.name}</Text>
                  <Text style={styles.planMode}>
                    {plan.mode === 'weekly' ? '周循环' : '按天循环'}
                  </Text>
                </View>

                {trainingDays.map((day) => {
                  const dayLabel =
                    plan.mode === 'weekly'
                      ? WEEKDAY_LABELS[day.dayIndex] ?? `Day ${day.dayIndex + 1}`
                      : `Day ${day.dayIndex + 1}`;
                  const previewNames = day.exercises
                    .slice(0, 3)
                    .map((item) => exerciseMap.get(item.exerciseId) ?? '动作')
                    .join(' · ');

                  return (
                    <Pressable
                      key={day.id}
                      onPress={() => {
                        onSelectDay(day, plan);
                        onClose();
                      }}
                      style={({ pressed }) => [styles.dayCard, pressed && styles.dayCardPressed]}
                    >
                      <View style={styles.dayBadge}>
                        <Text style={styles.dayBadgeText}>{dayLabel}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.dayTitle}>{day.title}</Text>
                        <Text style={styles.daySub} numberOfLines={1}>
                          {day.exercises.length} 个动作：{previewNames}
                          {day.exercises.length > 3 ? '…' : ''}
                        </Text>
                      </View>
                      <View style={styles.pickPill}>
                        <Text style={styles.pickPillText}>选这套</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            );
          })}
        </ScrollView>
      </View>
      </ResponsiveModalSheet>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  hint: {
    fontSize: 13,
    color: COLORS.inkSecondary,
    lineHeight: 19,
    marginBottom: 14,
  },
  customBlankCard: {
    ...SHADOW_CARD,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    marginBottom: 18,
    borderColor: COLORS.primaryBorder,
    backgroundColor: '#FFFBF8',
  },
  blankIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blankTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  blankSub: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  planGroup: {
    marginBottom: 18,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  planName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  planMode: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkMuted,
  },
  dayCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  dayCardPressed: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primaryBorder,
  },
  dayBadge: {
    backgroundColor: COLORS.bg,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 10,
    minWidth: 50,
    alignItems: 'center',
  },
  dayBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.inkSecondary,
  },
  dayTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
  },
  daySub: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  pickPill: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  pickPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
});
