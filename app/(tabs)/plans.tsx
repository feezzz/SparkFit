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
import {
  COLORS,
  DUO_CARD,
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
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null);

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
    Alert.alert('删除计划', `删除「${plan.name}」？`, [
      { text: '取消', style: 'cancel' },
      { text: '删除', style: 'destructive', onPress: () => deletePlan(plan.id) },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Ultra-clean Top Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>计划</Text>
        <Pressable
          onPress={handleOpenCreate}
          style={({ pressed }) => [styles.createBtn, pressed && styles.btnPressed]}
        >
          <Ionicons name="add" size={18} color={COLORS.white} />
          <Text style={styles.createBtnText}>新建</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Chunky Duo Blue Active Plan Banner Card */}
        <View style={styles.activeCard}>
          <View style={styles.activeTopRow}>
            <View style={styles.activeTag}>
              <Ionicons name="flash" size={12} color={COLORS.gold} />
              <Text style={styles.activeTagText}>当前课表</Text>
            </View>
            {activePlan && (
              <Pressable onPress={() => setActivePlan(null)} style={styles.freeSwitchBtn}>
                <Text style={styles.freeSwitchText}>自由模式</Text>
              </Pressable>
            )}
          </View>

          {activePlan ? (
            <>
              <Text style={styles.activeTitle}>{activePlan.name}</Text>

              {/* Visual 7-Day / Cycle Tile Strip */}
              <View style={styles.tileStrip}>
                {activePlan.days.map((day, idx) => {
                  const isCycleNext =
                    activePlan.mode === 'cycle' &&
                    idx === data.profile.activeCycleDayIndex % activePlan.days.length;
                  const short =
                    activePlan.mode === 'weekly'
                      ? WEEKDAY_SHORT[day.dayIndex] ?? `D${idx + 1}`
                      : `D${idx + 1}`;
                  return (
                    <View
                      key={day.id}
                      style={[
                        styles.dayTile,
                        day.isRestDay ? styles.dayTileRest : styles.dayTileTrain,
                        isCycleNext && styles.dayTileHighlight,
                      ]}
                    >
                      <Text style={styles.dayTileTop}>{short}</Text>
                      <Ionicons
                        name={day.isRestDay ? 'moon' : 'flame'}
                        size={14}
                        color={day.isRestDay ? 'rgba(255,255,255,0.65)' : '#FFE27A'}
                      />
                    </View>
                  );
                })}
              </View>
            </>
          ) : (
            <View style={styles.freeHeroRow}>
              <Text style={styles.activeTitle}>自由训练</Text>
              <View style={styles.freeBadge}>
                <Text style={styles.freeBadgeText}>每日随心选</Text>
              </View>
            </View>
          )}
        </View>

        {/* Plan Library */}
        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>全部课表</Text>
          <Text style={[styles.sectionCount, TABULAR_NUMS]}>{data.plans.length}</Text>
        </View>

        {data.plans.map((plan) => {
          const isCurrent = plan.id === activePlan?.id;
          const isExpanded = expandedPlanId === plan.id;
          const trainDays = plan.days.filter((d) => !d.isRestDay).length;

          return (
            <View key={plan.id} style={[styles.planCard, isCurrent && styles.planCardActive]}>
              <Pressable
                onPress={() => setExpandedPlanId(isExpanded ? null : plan.id)}
                style={styles.planTopRow}
              >
                <View
                  style={[
                    styles.planIconBox,
                    {
                      backgroundColor: isCurrent
                        ? COLORS.duoGreenSoft
                        : plan.isPreset
                          ? COLORS.blueSoft
                          : COLORS.purpleSoft,
                    },
                  ]}
                >
                  <Ionicons
                    name={plan.mode === 'weekly' ? 'calendar' : 'repeat'}
                    size={22}
                    color={
                      isCurrent
                        ? COLORS.duoGreenDark
                        : plan.isPreset
                          ? COLORS.blueDark
                          : COLORS.purpleDark
                    }
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <View style={styles.nameRow}>
                    <Text style={styles.planName} numberOfLines={1}>
                      {plan.name}
                    </Text>
                  </View>
                  <View style={styles.metaChipsRow}>
                    <View style={styles.modeChip}>
                      <Text style={styles.modeChipText}>
                        {plan.mode === 'weekly' ? '周循环' : `${plan.days.length}天循环`}
                      </Text>
                    </View>
                    <View style={[styles.modeChip, { backgroundColor: COLORS.primarySoft }]}>
                      <Text style={[styles.modeChipText, { color: COLORS.primaryDark }]}>
                        {trainDays} 练
                      </Text>
                    </View>
                    {!plan.isPreset && (
                      <View style={[styles.modeChip, { backgroundColor: COLORS.purpleSoft }]}>
                        <Text style={[styles.modeChipText, { color: COLORS.purpleDark }]}>自建</Text>
                      </View>
                    )}
                  </View>
                </View>

                <Ionicons
                  name={isExpanded ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={COLORS.inkMuted}
                />
              </Pressable>

              {/* Compact Visual Rhythm Row */}
              <View style={styles.rhythmDotsRow}>
                {plan.days.map((d, idx) => (
                  <View
                    key={d.id}
                    style={[styles.dotChip, d.isRestDay ? styles.dotRest : styles.dotTrain]}
                  >
                    <Text
                      style={[
                        styles.dotText,
                        d.isRestDay ? styles.dotTextRest : styles.dotTextTrain,
                      ]}
                    >
                      {plan.mode === 'weekly'
                        ? WEEKDAY_SHORT[d.dayIndex] ?? `D${idx + 1}`
                        : `D${idx + 1}`}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Expanded Details (Only shown on tap) */}
              {isExpanded && (
                <View style={styles.scheduleList}>
                  {plan.days.map((day) => {
                    const label =
                      plan.mode === 'weekly'
                        ? WEEKDAY_LABELS[day.dayIndex] ?? `D${day.dayIndex + 1}`
                        : `D${day.dayIndex + 1}`;
                    const names = day.exercises
                      .map((e) => exerciseNameMap.get(e.exerciseId) ?? '动作')
                      .join(' · ');

                    return (
                      <View key={day.id} style={styles.dayRow}>
                        <View style={[styles.dayBadge, day.isRestDay && styles.dayBadgeRest]}>
                          <Text
                            style={[styles.dayBadgeText, day.isRestDay && { color: COLORS.inkMuted }]}
                          >
                            {label}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.dayTitle}>
                            {day.isRestDay ? '🌙 休息' : day.title}
                          </Text>
                          {!day.isRestDay && names ? (
                            <Text style={styles.dayExText} numberOfLines={1}>
                              {names}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}

              {/* Chunky Tactile Action Row */}
              <View style={styles.actionsRow}>
                {isCurrent ? (
                  <View style={styles.activePillBtn}>
                    <Ionicons name="checkmark-circle" size={16} color={COLORS.duoGreenDark} />
                    <Text style={styles.activePillBtnText}>使用中</Text>
                  </View>
                ) : (
                  <Pressable
                    onPress={() => setActivePlan(plan.id)}
                    style={({ pressed }) => [styles.useBtn, pressed && styles.btnPressed]}
                  >
                    <Text style={styles.useBtnText}>启用计划</Text>
                  </Pressable>
                )}

                <Pressable
                  onPress={() => handleOpenEdit(plan)}
                  style={({ pressed }) => [styles.editBtn, pressed && { opacity: 0.75 }]}
                >
                  <Ionicons name="create-outline" size={16} color={COLORS.ink} />
                  <Text style={styles.editBtnText}>{plan.isPreset ? '复制' : '编辑'}</Text>
                </Pressable>

                {!plan.isPreset && (
                  <Pressable
                    onPress={() => handleDeletePlan(plan)}
                    style={styles.delBtn}
                  >
                    <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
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
    color: COLORS.inkStrong,
  },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.blue,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    borderBottomWidth: 4,
    borderBottomColor: COLORS.blueDark,
  },
  btnPressed: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 2,
  },
  createBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '900',
  },
  content: {
    paddingHorizontal: 14,
    paddingBottom: 32,
  },
  activeCard: {
    backgroundColor: COLORS.blue,
    borderRadius: 22,
    borderBottomWidth: 5,
    borderBottomColor: COLORS.blueDark,
    padding: 16,
    marginBottom: 18,
  },
  activeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  activeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  activeTagText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.white,
  },
  freeSwitchBtn: {
    backgroundColor: 'rgba(0,0,0,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  freeSwitchText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.white,
  },
  activeTitle: {
    fontSize: 21,
    fontWeight: '900',
    color: COLORS.white,
  },
  freeHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  freeBadge: {
    backgroundColor: 'rgba(255,255,255,0.24)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  freeBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.white,
  },
  tileStrip: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 14,
  },
  dayTile: {
    flex: 1,
    borderRadius: 13,
    paddingVertical: 8,
    alignItems: 'center',
    gap: 3,
  },
  dayTileTrain: {
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  dayTileRest: {
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  dayTileHighlight: {
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  dayTileTop: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.white,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.inkStrong,
  },
  sectionCount: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.inkMuted,
  },
  planCard: {
    ...DUO_CARD,
    padding: 14,
    marginBottom: 12,
  },
  planCardActive: {
    borderColor: COLORS.duoGreenBorder,
    borderBottomColor: COLORS.duoGreen,
  },
  planTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  planIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  planName: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.inkStrong,
  },
  metaChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  modeChip: {
    backgroundColor: COLORS.bg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  modeChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.inkSecondary,
  },
  rhythmDotsRow: {
    flexDirection: 'row',
    gap: 5,
    marginTop: 11,
  },
  dotChip: {
    flex: 1,
    paddingVertical: 5,
    borderRadius: 9,
    alignItems: 'center',
  },
  dotTrain: {
    backgroundColor: COLORS.primarySoft,
  },
  dotRest: {
    backgroundColor: COLORS.bg,
  },
  dotText: {
    fontSize: 11,
    fontWeight: '900',
  },
  dotTextTrain: {
    color: COLORS.primaryDark,
  },
  dotTextRest: {
    color: COLORS.inkMuted,
  },
  scheduleList: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 2,
    borderTopColor: '#F2F2F2',
    gap: 7,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  dayBadge: {
    backgroundColor: COLORS.blueSoft,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 4,
    minWidth: 42,
    alignItems: 'center',
  },
  dayBadgeRest: {
    backgroundColor: COLORS.bg,
  },
  dayBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.blueDark,
  },
  dayTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.inkStrong,
  },
  dayExText: {
    fontSize: 11,
    color: COLORS.inkSecondary,
    marginTop: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  useBtn: {
    flex: 1,
    backgroundColor: COLORS.duoGreen,
    borderRadius: 13,
    paddingVertical: 9,
    alignItems: 'center',
    borderBottomWidth: 4,
    borderBottomColor: COLORS.duoGreenDark,
  },
  useBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '900',
  },
  activePillBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.duoGreenSoft,
    borderRadius: 13,
    paddingVertical: 9,
    borderWidth: 2,
    borderColor: COLORS.duoGreenBorder,
  },
  activePillBtnText: {
    color: COLORS.duoGreenDark,
    fontSize: 13,
    fontWeight: '900',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.white,
    borderRadius: 13,
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderBottomWidth: 3.5,
    borderBottomColor: COLORS.borderStrong,
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.ink,
  },
  delBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
