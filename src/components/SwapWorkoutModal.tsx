import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CATEGORY_MAP, COLORS, DUO_CARD, TABULAR_NUMS } from '../theme/tokens';
import type { Exercise, ExerciseCategory, PlanDay, WorkoutPlan } from '../types/fitness';
import { CategoryIcon, type WorkoutBadgeKind } from './CategoryIcon';
import { ResponsiveModalSheet } from './ResponsiveShell';

interface SwapWorkoutModalProps {
  visible: boolean;
  plans: WorkoutPlan[];
  exercises: Exercise[];
  onSelectDay: (planDay: PlanDay, sourcePlan?: WorkoutPlan) => void;
  onStartEmptyCustom: () => void;
  onClose: () => void;
}

function inspectDayCategories(
  day: PlanDay,
  exerciseMap: Map<string, Exercise>
): { primary: WorkoutBadgeKind; categories: ExerciseCategory[] } {
  const counts = new Map<ExerciseCategory, number>();
  const order: ExerciseCategory[] = [];

  for (const item of day.exercises) {
    const ex = exerciseMap.get(item.exerciseId);
    if (!ex) continue;
    if (!counts.has(ex.category)) {
      order.push(ex.category);
    }
    counts.set(ex.category, (counts.get(ex.category) ?? 0) + 1);
  }

  const nonStretch = order.filter((c) => c !== 'stretch');
  if (nonStretch.length >= 3) {
    return { primary: 'fullbody', categories: nonStretch.slice(0, 3) };
  }

  let best: ExerciseCategory = nonStretch[0] ?? order[0] ?? 'core';
  let bestCount = -1;
  for (const cat of nonStretch.length > 0 ? nonStretch : order) {
    const c = counts.get(cat) ?? 0;
    if (c > bestCount) {
      best = cat;
      bestCount = c;
    }
  }

  return { primary: best, categories: order.slice(0, 3) };
}

export function SwapWorkoutModal({
  visible,
  plans,
  exercises,
  onSelectDay,
  onStartEmptyCustom,
  onClose,
}: SwapWorkoutModalProps) {
  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <ResponsiveModalSheet>
        <View style={styles.container}>
          <View style={styles.header}>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={COLORS.inkStrong} />
            </Pressable>
            <Text style={styles.title}>换一套训练</Text>
            <View style={{ width: 36 }} />
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            {/* Blank Custom Workout Card */}
            <Pressable
              onPress={() => {
                onStartEmptyCustom();
                onClose();
              }}
              style={({ pressed }) => [styles.customCard, pressed && styles.pressedDown]}
            >
              <CategoryIcon kind="custom" size={48} />
              <View style={{ flex: 1 }}>
                <Text style={styles.customTitle}>自由组合动作</Text>
                <View style={styles.customChip}>
                  <Text style={styles.customChipText}>空白自选</Text>
                </View>
              </View>
              <View style={styles.customGoBtn}>
                <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
              </View>
            </Pressable>

            {/* Grouped Preset & Custom Plan Workouts — Visual Category Badges, Zero Weekday Clutter */}
            {plans.map((plan) => {
              const trainingDays = plan.days.filter((d) => !d.isRestDay && d.exercises.length > 0);
              if (trainingDays.length === 0) return null;

              return (
                <View key={plan.id} style={styles.planGroup}>
                  <View style={styles.planHeader}>
                    <Text style={styles.planName}>{plan.name}</Text>
                    <View style={styles.planCountPill}>
                      <Text style={[styles.planCountText, TABULAR_NUMS]}>
                        {trainingDays.length} 套
                      </Text>
                    </View>
                  </View>

                  {trainingDays.map((day) => {
                    const { primary, categories } = inspectDayCategories(day, exerciseMap);

                    return (
                      <Pressable
                        key={day.id}
                        onPress={() => {
                          onSelectDay(day, plan);
                          onClose();
                        }}
                        style={({ pressed }) => [styles.dayCard, pressed && styles.pressedDown]}
                      >
                        <CategoryIcon kind={primary} size={46} />

                        <View style={styles.dayInfo}>
                          <Text style={styles.dayTitle} numberOfLines={1}>
                            {day.title}
                          </Text>
                          <View style={styles.tagsRow}>
                            <View style={styles.countTag}>
                              <Text style={[styles.countTagText, TABULAR_NUMS]}>
                                {day.exercises.length} 动作
                              </Text>
                            </View>
                            {categories.map((catKey) => {
                              const cat = CATEGORY_MAP[catKey];
                              return (
                                <View
                                  key={catKey}
                                  style={[styles.catChip, { backgroundColor: cat.softBg }]}
                                >
                                  <Text style={[styles.catChipText, { color: cat.darkColor }]}>
                                    {cat.shortLabel}
                                  </Text>
                                </View>
                              );
                            })}
                          </View>
                        </View>

                        <View style={styles.pickBtn}>
                          <Text style={styles.pickBtnText}>选用</Text>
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
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.border,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.inkStrong,
  },
  content: {
    padding: 14,
    paddingBottom: 32,
  },
  customCard: {
    ...DUO_CARD,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    marginBottom: 18,
    borderColor: COLORS.purpleBorder,
    borderBottomColor: COLORS.purpleDark,
    backgroundColor: '#FCF8FF',
  },
  customTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.inkStrong,
  },
  customChip: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: COLORS.purpleSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  customChipText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.purpleDark,
  },
  customGoBtn: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: COLORS.purpleDark,
    borderBottomWidth: 3,
    borderBottomColor: '#8241C4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  planGroup: {
    marginBottom: 16,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 9,
    paddingHorizontal: 2,
  },
  planName: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.inkStrong,
  },
  planCountPill: {
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  planCountText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.inkSecondary,
  },
  dayCard: {
    ...DUO_CARD,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 11,
    marginBottom: 9,
  },
  pressedDown: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 2,
  },
  dayInfo: {
    flex: 1,
    minWidth: 0,
  },
  dayTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.inkStrong,
  },
  tagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 5,
  },
  countTag: {
    backgroundColor: COLORS.bg,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
  },
  countTagText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.inkSecondary,
  },
  catChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
  },
  catChipText: {
    fontSize: 11,
    fontWeight: '900',
  },
  pickBtn: {
    backgroundColor: COLORS.duoGreen,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 12,
    borderBottomWidth: 3.5,
    borderBottomColor: COLORS.duoGreenDark,
  },
  pickBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.white,
  },
});
