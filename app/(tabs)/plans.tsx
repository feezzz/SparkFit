import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GradientSurface } from '../../src/components/GradientSurface';
import { PlanEditorModal } from '../../src/components/PlanEditorModal';
import { useFitness } from '../../src/store/FitnessContext';
import {
  COLORS,
  SHADOW_CARD,
  SLATE_HERO_SHADOW,
  TABULAR_NUMS,
  WEEKDAY_LABELS,
  WEEKDAY_SHORT,
} from '../../src/theme/tokens';
import type { WorkoutPlan } from '../../src/types/fitness';

export default function PlansScreen() {
  const {
    data,
    activePlan,
    setActivePlan,
    createPlan,
    updatePlan,
    duplicatePlan,
    deletePlan,
  } = useFitness();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<WorkoutPlan | null>(null);
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(
    activePlan?.id ?? data.plans[0]?.id ?? null
  );

  const exerciseNameMap = new Map(data.exercises.map((e) => [e.id, e.name]));

  const handleOpenCreate = () => {
    setEditingPlan(null);
    setEditorOpen(true);
  };

  const handleOpenEdit = (plan: WorkoutPlan) => {
    if (plan.isPreset) {
      const copy = duplicatePlan(plan.id);
      if (copy) {
        setEditingPlan(copy);
        setEditorOpen(true);
      }
      return;
    }
    setEditingPlan(plan);
    setEditorOpen(true);
  };

  const handleDeletePlan = (plan: WorkoutPlan) => {
    if (Platform.OS === 'web') {
      deletePlan(plan.id);
      return;
    }
    Alert.alert('删除计划', `确定要删除「${plan.name}」吗？历史打卡记录不会受影响。`, [
      { text: '取消', style: 'cancel' },
      { text: '删除', style: 'destructive', onPress: () => deletePlan(plan.id) },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>健身计划</Text>
          <Text style={styles.headerSub}>固定周循环或按天推进，今日页仍可随时改练</Text>
        </View>
        <Pressable
          onPress={handleOpenCreate}
          style={({ pressed }) => [styles.createBtn, pressed && styles.createBtnPressed]}
        >
          <Ionicons name="add" size={18} color={COLORS.white} />
          <Text style={styles.createBtnText}>新建</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* High-Contrast Dark Athletic Hero Card for Active Plan */}
        <GradientSurface
          preset="slate"
          borderRadius={24}
          style={[styles.activeHero, SLATE_HERO_SHADOW]}
        >
          <View style={styles.activeTopRow}>
            <View style={styles.activePill}>
              <View style={styles.activePulseDot} />
              <Text style={styles.activePillText}>当前执行中</Text>
            </View>
            {activePlan && (
              <Pressable onPress={() => setActivePlan(null)}>
                <Text style={styles.freeModeLink}>切到纯自由训练</Text>
              </Pressable>
            )}
          </View>

          {activePlan ? (
            <>
              <Text style={styles.activePlanName}>{activePlan.name}</Text>
              <Text style={styles.activePlanDesc}>{activePlan.description}</Text>

              {/* Visual Rhythm Strip */}
              <View style={styles.heroRhythmStrip}>
                {activePlan.days.map((day, idx) => {
                  const isCycleCurrent =
                    activePlan.mode === 'cycle' &&
                    idx === data.profile.activeCycleDayIndex % activePlan.days.length;
                  const shortLabel =
                    activePlan.mode === 'weekly'
                      ? WEEKDAY_SHORT[day.dayIndex] ?? `D${idx + 1}`
                      : `D${idx + 1}`;
                  return (
                    <View
                      key={day.id}
                      style={[
                        styles.heroDayChip,
                        day.isRestDay ? styles.heroDayChipRest : styles.heroDayChipTrain,
                        isCycleCurrent && styles.heroDayChipCurrent,
                      ]}
                    >
                      <Text
                        style={[
                          styles.heroDayLabel,
                          day.isRestDay && styles.heroDayLabelRest,
                        ]}
                      >
                        {shortLabel}
                      </Text>
                      <Text style={styles.heroDayDot}>
                        {day.isRestDay ? '休' : '练'}
                      </Text>
                    </View>
                  );
                })}
              </View>

              <View style={styles.activeMetaRow}>
                <View style={styles.heroMetaPill}>
                  <Ionicons name="repeat" size={12} color="#FDE68A" />
                  <Text style={styles.heroMetaText}>
                    {activePlan.mode === 'weekly'
                      ? '按周自动循环'
                      : `按天循环 · 下一轮 Day ${(data.profile.activeCycleDayIndex % activePlan.days.length) + 1}`}
                  </Text>
                </View>
                <View style={styles.heroMetaPill}>
                  <Ionicons name="barbell-outline" size={12} color="#A7F3D0" />
                  <Text style={[styles.heroMetaText, TABULAR_NUMS]}>
                    {activePlan.days.filter((d) => !d.isRestDay).length} 个训练日
                  </Text>
                </View>
              </View>
            </>
          ) : (
            <>
              <Text style={styles.activePlanName}>纯自由训练模式</Text>
              <Text style={styles.activePlanDesc}>
                未绑定固定课表。每天打开「今日」页随心选模板或挑动作直接开练！
              </Text>
            </>
          )}
        </GradientSurface>

        {/* All Plans Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>全部计划与经典模板</Text>
          <View style={styles.sectionCountBadge}>
            <Text style={[styles.sectionCountText, TABULAR_NUMS]}>{data.plans.length} 套</Text>
          </View>
        </View>

        {data.plans.map((plan) => {
          const isCurrent = plan.id === activePlan?.id;
          const isExpanded = expandedPlanId === plan.id;
          const trainingDaysCount = plan.days.filter((d) => !d.isRestDay).length;
          const stripeColor = isCurrent
            ? COLORS.primary
            : plan.isPreset
              ? COLORS.blue
              : COLORS.purple;

          return (
            <View
              key={plan.id}
              style={[styles.planCard, isCurrent && styles.planCardActive]}
            >
              <View style={[styles.planAccentBar, { backgroundColor: stripeColor }]} />

              <View style={styles.planBody}>
                <Pressable
                  onPress={() => setExpandedPlanId(isExpanded ? null : plan.id)}
                  style={styles.planCardTop}
                >
                  <View style={{ flex: 1 }}>
                    <View style={styles.tagRow}>
                      <View
                        style={[
                          styles.tagPill,
                          plan.isPreset ? styles.presetTag : styles.customTag,
                        ]}
                      >
                        <Text
                          style={[
                            styles.tagText,
                            plan.isPreset ? styles.presetTagText : styles.customTagText,
                          ]}
                        >
                          {plan.isPreset ? '官方模板' : '我的计划'}
                        </Text>
                      </View>
                      <Text style={styles.modeMeta}>
                        {plan.mode === 'weekly' ? '周循环' : `${plan.days.length}天循环`} ·{' '}
                        {trainingDaysCount}练
                      </Text>
                      {isCurrent && (
                        <View style={styles.usingPill}>
                          <Text style={styles.usingPillText}>使用中</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.planTitle}>{plan.name}</Text>
                    <Text style={styles.planDesc}>{plan.description}</Text>

                    {/* Compact Rhythm Dots Preview */}
                    <View style={styles.miniRhythmRow}>
                      {plan.days.map((d, idx) => (
                        <View
                          key={d.id}
                          style={[
                            styles.miniDayPill,
                            d.isRestDay ? styles.miniDayRest : styles.miniDayTrain,
                          ]}
                        >
                          <Text
                            style={[
                              styles.miniDayText,
                              d.isRestDay ? styles.miniDayTextRest : styles.miniDayTextTrain,
                            ]}
                          >
                            {plan.mode === 'weekly'
                              ? WEEKDAY_SHORT[d.dayIndex] ?? `D${idx + 1}`
                              : `D${idx + 1}`}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  <View style={styles.expandIconBtn}>
                    <Ionicons
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color={COLORS.inkSecondary}
                    />
                  </View>
                </Pressable>

                {/* Expandable Day-by-Day Details */}
                {isExpanded && (
                  <View style={styles.scheduleList}>
                    {plan.days.map((day) => {
                      const dayLabel =
                        plan.mode === 'weekly'
                          ? WEEKDAY_LABELS[day.dayIndex] ?? `Day ${day.dayIndex + 1}`
                          : `Day ${day.dayIndex + 1}`;
                      const exNames = day.exercises
                        .map((e) => exerciseNameMap.get(e.exerciseId) ?? '动作')
                        .join(' · ');

                      return (
                        <View key={day.id} style={styles.dayRow}>
                          <View
                            style={[
                              styles.dayTag,
                              day.isRestDay && styles.dayTagRest,
                            ]}
                          >
                            <Text
                              style={[
                                styles.dayTagText,
                                day.isRestDay && styles.dayTagTextRest,
                              ]}
                            >
                              {dayLabel}
                            </Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.dayRowTitle}>
                              {day.isRestDay ? '😴 休息恢复日' : day.title}
                            </Text>
                            {!day.isRestDay && day.exercises.length > 0 && (
                              <Text style={styles.dayRowSub} numberOfLines={2}>
                                {exNames}
                              </Text>
                            )}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}

                {/* Card Action Bar */}
                <View style={styles.planActionsRow}>
                  {!isCurrent ? (
                    <Pressable
                      onPress={() => setActivePlan(plan.id)}
                      style={({ pressed }) => [
                        styles.activateBtn,
                        pressed && { opacity: 0.88, transform: [{ translateY: 1 }] },
                      ]}
                    >
                      <Ionicons name="checkmark-circle-outline" size={16} color={COLORS.white} />
                      <Text style={styles.activateBtnText}>设为当前计划</Text>
                    </Pressable>
                  ) : (
                    <View style={styles.activatedTag}>
                      <Ionicons name="checkmark-circle" size={16} color={COLORS.successDark} />
                      <Text style={styles.activatedTagText}>当前执行中</Text>
                    </View>
                  )}

                  <Pressable
                    onPress={() => handleOpenEdit(plan)}
                    style={({ pressed }) => [styles.ghostBtn, pressed && { opacity: 0.75 }]}
                  >
                    <Ionicons name="create-outline" size={15} color={COLORS.inkSecondary} />
                    <Text style={styles.ghostBtnText}>
                      {plan.isPreset ? '复制修改' : '编辑'}
                    </Text>
                  </Pressable>

                  {!plan.isPreset && (
                    <Pressable
                      onPress={() => handleDeletePlan(plan)}
                      style={[styles.ghostBtn, { borderColor: COLORS.dangerSoft }]}
                    >
                      <Ionicons name="trash-outline" size={15} color={COLORS.danger} />
                    </Pressable>
                  )}
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>

      <PlanEditorModal
        visible={editorOpen}
        editingPlan={editingPlan}
        exercises={data.exercises}
        onSave={(payload) => {
          if (editingPlan) {
            updatePlan(editingPlan.id, payload);
          } else {
            const created = createPlan(payload);
            setActivePlan(created.id);
          }
        }}
        onClose={() => setEditorOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 23,
    fontWeight: '900',
    color: COLORS.ink,
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    marginTop: 2,
    fontWeight: '600',
  },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.primaryDark,
  },
  createBtnPressed: {
    transform: [{ translateY: 1 }],
    borderBottomWidth: 2,
  },
  createBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  content: {
    paddingHorizontal: 14,
    paddingBottom: 32,
  },
  activeHero: {
    padding: 16,
    marginBottom: 18,
  },
  activeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  activePulseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.successLight,
  },
  activePillText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.white,
  },
  freeModeLink: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.75)',
    textDecorationLine: 'underline',
  },
  activePlanName: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.white,
    letterSpacing: -0.3,
  },
  activePlanDesc: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
    lineHeight: 18,
  },
  heroRhythmStrip: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 14,
  },
  heroDayChip: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 7,
    alignItems: 'center',
    borderWidth: 1,
  },
  heroDayChipTrain: {
    backgroundColor: 'rgba(255, 98, 36, 0.28)',
    borderColor: 'rgba(255, 134, 71, 0.65)',
  },
  heroDayChipRest: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderColor: 'rgba(255,255,255,0.12)',
  },
  heroDayChipCurrent: {
    backgroundColor: COLORS.primary,
    borderColor: '#FFE066',
  },
  heroDayLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.white,
  },
  heroDayLabelRest: {
    color: 'rgba(255,255,255,0.55)',
  },
  heroDayDot: {
    fontSize: 10,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
  },
  activeMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  heroMetaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  heroMetaText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.white,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.ink,
  },
  sectionCountBadge: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  sectionCountText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.inkSecondary,
  },
  planCard: {
    ...SHADOW_CARD,
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: 14,
  },
  planCardActive: {
    borderColor: COLORS.primaryBorder,
    borderBottomColor: COLORS.primary,
  },
  planAccentBar: {
    width: 5,
  },
  planBody: {
    flex: 1,
    padding: 14,
  },
  planCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  expandIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    marginBottom: 5,
  },
  tagPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
  },
  presetTag: {
    backgroundColor: COLORS.blueSoft,
  },
  customTag: {
    backgroundColor: COLORS.purpleSoft,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '800',
  },
  presetTagText: {
    color: COLORS.blue,
  },
  customTagText: {
    color: COLORS.purple,
  },
  modeMeta: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkMuted,
  },
  usingPill: {
    backgroundColor: COLORS.successSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
  },
  usingPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.successDark,
  },
  planTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.ink,
  },
  planDesc: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  miniRhythmRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 10,
  },
  miniDayPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  miniDayTrain: {
    backgroundColor: COLORS.primarySoft,
  },
  miniDayRest: {
    backgroundColor: COLORS.surfaceMuted,
  },
  miniDayText: {
    fontSize: 10,
    fontWeight: '800',
  },
  miniDayTextTrain: {
    color: COLORS.primaryDark,
  },
  miniDayTextRest: {
    color: COLORS.inkMuted,
  },
  scheduleList: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F0EDE5',
    gap: 8,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  dayTag: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 4,
    minWidth: 46,
    alignItems: 'center',
  },
  dayTagRest: {
    backgroundColor: COLORS.surfaceMuted,
  },
  dayTagText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  dayTagTextRest: {
    color: COLORS.inkMuted,
  },
  dayRowTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
  },
  dayRowSub: {
    fontSize: 11,
    color: COLORS.inkSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  planActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 13,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: '#F2EFE8',
  },
  activateBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 9,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.primaryDark,
  },
  activateBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  activatedTag: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.successSoft,
    borderRadius: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
  },
  activatedTagText: {
    color: COLORS.successDark,
    fontSize: 13,
    fontWeight: '800',
  },
  ghostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: COLORS.cardSoft,
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  ghostBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.inkSecondary,
  },
});
