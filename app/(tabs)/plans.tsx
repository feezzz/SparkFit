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
import { PlanEditorModal } from '../../src/components/PlanEditorModal';
import { useFitness } from '../../src/store/FitnessContext';
import { COLORS, SHADOW_CARD, WEEKDAY_LABELS } from '../../src/theme/tokens';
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
          <Text style={styles.headerSub}>按周或按天自动排程，今日页仍可随时改练</Text>
        </View>
        <Pressable onPress={handleOpenCreate} style={styles.createBtn}>
          <Ionicons name="add" size={18} color={COLORS.white} />
          <Text style={styles.createBtnText}>新建</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Active Plan Banner */}
        <View style={styles.activeBanner}>
          <View style={styles.activeBadgeRow}>
            <View style={styles.activeDot} />
            <Text style={styles.activeLabel}>当前执行中</Text>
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
              <View style={styles.activeMetaRow}>
                <View style={styles.metaPill}>
                  <Text style={styles.metaPillText}>
                    {activePlan.mode === 'weekly'
                      ? '📅 按周循环'
                      : `🔁 按天循环 · 当前 Day ${(data.profile.activeCycleDayIndex % activePlan.days.length) + 1}`}
                  </Text>
                </View>
                <View style={styles.metaPill}>
                  <Text style={styles.metaPillText}>
                    🏋️ {activePlan.days.filter((d) => !d.isRestDay).length} 个训练日
                  </Text>
                </View>
              </View>
            </>
          ) : (
            <>
              <Text style={styles.activePlanName}>纯自由训练模式</Text>
              <Text style={styles.activePlanDesc}>
                当前未绑定固定计划，每天在「今日」页随心挑选模板或动作即可打卡。
              </Text>
            </>
          )}
        </View>

        {/* All Plans List */}
        <Text style={styles.sectionTitle}>全部计划与经典模板（{data.plans.length}）</Text>

        {data.plans.map((plan) => {
          const isCurrent = plan.id === activePlan?.id;
          const isExpanded = expandedPlanId === plan.id;
          const trainingDaysCount = plan.days.filter((d) => !d.isRestDay).length;

          return (
            <View
              key={plan.id}
              style={[styles.planCard, isCurrent && styles.planCardActive]}
            >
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
                </View>
                <Ionicons
                  name={isExpanded ? 'chevron-up' : 'chevron-down'}
                  size={20}
                  color={COLORS.inkMuted}
                />
              </Pressable>

              {/* Expandable Day Schedule */}
              {isExpanded && (
                <View style={styles.scheduleList}>
                  {plan.days.map((day) => {
                    const dayLabel =
                      plan.mode === 'weekly'
                        ? WEEKDAY_LABELS[day.dayIndex] ?? `Day ${day.dayIndex + 1}`
                        : `Day ${day.dayIndex + 1}`;
                    const exNames = day.exercises
                      .map((e) => exerciseNameMap.get(e.exerciseId) ?? '动作')
                      .join('、');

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

              {/* Plan Card Footer Actions */}
              <View style={styles.planActionsRow}>
                {!isCurrent ? (
                  <Pressable
                    onPress={() => setActivePlan(plan.id)}
                    style={styles.activateBtn}
                  >
                    <Ionicons name="checkmark-circle-outline" size={16} color={COLORS.white} />
                    <Text style={styles.activateBtnText}>设为当前计划</Text>
                  </Pressable>
                ) : (
                  <View style={styles.activatedTag}>
                    <Ionicons name="checkmark-circle" size={16} color={COLORS.successDark} />
                    <Text style={styles.activatedTagText}>已启用</Text>
                  </View>
                )}

                <Pressable
                  onPress={() => handleOpenEdit(plan)}
                  style={styles.ghostBtn}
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
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.ink,
  },
  headerSub: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    marginTop: 2,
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
  createBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  activeBanner: {
    ...SHADOW_CARD,
    backgroundColor: '#FFF9F4',
    borderColor: COLORS.primaryBorder,
    borderBottomColor: COLORS.primary,
    padding: 16,
    marginBottom: 18,
  },
  activeBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.success,
  },
  activeLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
    flex: 1,
  },
  freeModeLink: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    textDecorationLine: 'underline',
  },
  activePlanName: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.ink,
  },
  activePlanDesc: {
    fontSize: 13,
    color: COLORS.inkSecondary,
    marginTop: 4,
    lineHeight: 19,
  },
  activeMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  metaPill: {
    backgroundColor: COLORS.white,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metaPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.inkSecondary,
    marginBottom: 10,
    paddingLeft: 2,
  },
  planCard: {
    ...SHADOW_CARD,
    padding: 15,
    marginBottom: 14,
  },
  planCardActive: {
    borderColor: COLORS.primaryBorder,
  },
  planCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    marginBottom: 6,
  },
  tagPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  presetTag: {
    backgroundColor: COLORS.blueSoft,
  },
  customTag: {
    backgroundColor: COLORS.purpleSoft,
  },
  tagText: {
    fontSize: 11,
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
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  usingPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.successDark,
  },
  planTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
  },
  planDesc: {
    fontSize: 13,
    color: COLORS.inkSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  scheduleList: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 8,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  dayTag: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 50,
    alignItems: 'center',
  },
  dayTagRest: {
    backgroundColor: COLORS.bg,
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
    fontWeight: '700',
    color: COLORS.ink,
  },
  dayRowSub: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  planActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1EFE9',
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
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderWidth: 1.2,
    borderColor: COLORS.border,
  },
  ghostBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
});
