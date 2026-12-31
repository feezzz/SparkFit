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
import { ExerciseEditorModal } from '../../src/components/ExerciseEditorModal';
import { ExerciseGuideView } from '../../src/components/ExerciseGuideView';
import { PlanEditorModal } from '../../src/components/PlanEditorModal';
import { useFitness } from '../../src/store/FitnessContext';
import {
  COLORS,
  DUO_CARD,
  HERO_BLOCK_SHADOW,
  HIT_SLOP_SM,
  TABULAR_NUMS,
  WEEKDAY_LABELS,
  WEEKDAY_SHORT,
} from '../../src/theme/tokens';
import type { WorkoutPlan } from '../../src/types/fitness';

export default function PlansScreen() {
  const {
    data,
    activePlan,
    favoriteExerciseIds,
    setActivePlan,
    createPlan,
    updatePlan,
    duplicatePlan,
    deletePlan,
    createExercise,
    toggleFavoriteExercise,
    addPracticedExercisesToToday,
  } = useFitness();

  const [sectionMode, setSectionMode] = useState<'plans' | 'guides'>('plans');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<WorkoutPlan | null>(null);
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null);
  const [newExerciseOpen, setNewExerciseOpen] = useState(false);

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
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{sectionMode === 'plans' ? '训练计划' : '动作百科'}</Text>
        <Pressable
          onPress={sectionMode === 'plans' ? handleOpenCreate : () => setNewExerciseOpen(true)}
          style={({ pressed }) => [styles.createBtn, pressed && { opacity: 0.84 }]}
          accessibilityRole="button"
          accessibilityLabel={sectionMode === 'plans' ? '新建健身计划' : '新增自定义动作'}
        >
          <Ionicons name="add" size={18} color={COLORS.white} />
          <Text style={styles.createBtnText}>{sectionMode === 'plans' ? '新建计划' : '新动作'}</Text>
        </Pressable>
      </View>

      {/* 2-Way Segmented Switcher: Plans vs Exercise Encyclopedia */}
      <View style={styles.segmentWrap}>
        <Pressable
          onPress={() => setSectionMode('plans')}
          style={[styles.segmentBtn, sectionMode === 'plans' && styles.segmentBtnActive]}
          accessibilityRole="tab"
          accessibilityLabel="训练课表"
          accessibilityState={{ selected: sectionMode === 'plans' }}
        >
          <Ionicons
            name="layers"
            size={15}
            color={sectionMode === 'plans' ? COLORS.white : COLORS.inkSecondary}
          />
          <Text style={[styles.segmentText, sectionMode === 'plans' && styles.segmentTextActive]}>
            训练课表
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setSectionMode('guides')}
          style={[styles.segmentBtn, sectionMode === 'guides' && styles.segmentBtnActive]}
          accessibilityRole="tab"
          accessibilityLabel="动作百科与动态示范"
          accessibilityState={{ selected: sectionMode === 'guides' }}
        >
          <Ionicons
            name="book"
            size={15}
            color={sectionMode === 'guides' ? COLORS.white : COLORS.inkSecondary}
          />
          <Text style={[styles.segmentText, sectionMode === 'guides' && styles.segmentTextActive]}>
            动作百科
          </Text>
          <View style={[styles.segBadge, sectionMode === 'guides' && styles.segBadgeActive]}>
            <Text
              style={[
                styles.segBadgeText,
                TABULAR_NUMS,
                sectionMode === 'guides' && styles.segBadgeTextActive,
              ]}
            >
              {data.exercises.length}
            </Text>
          </View>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {sectionMode === 'guides' ? (
          <ExerciseGuideView
            exercises={data.exercises}
            favoriteIds={favoriteExerciseIds}
            onToggleFavorite={toggleFavoriteExercise}
            onAddPracticed={(exerciseId) => addPracticedExercisesToToday([exerciseId])}
            onCreateExercise={() => setNewExerciseOpen(true)}
          />
        ) : (
          <>
        {/* High-Contrast Obsidian Active Plan Stage */}
        <View style={[styles.activeCard, HERO_BLOCK_SHADOW]}>
          <View style={styles.activeTopRow}>
            <View style={styles.activeTag}>
              <Ionicons name="flash" size={12} color={COLORS.primary} />
              <Text style={styles.activeTagText}>当前课表</Text>
            </View>
            {activePlan && (
              <Pressable
                onPress={() => setActivePlan(null)}
                style={({ pressed }) => [styles.freeSwitchBtn, pressed && { opacity: 0.78 }]}
                hitSlop={HIT_SLOP_SM}
                accessibilityRole="button"
                accessibilityLabel="切换到自由训练模式"
              >
                <Text style={styles.freeSwitchText}>自由模式</Text>
              </Pressable>
            )}
          </View>

          {activePlan ? (
            <>
              <Text style={styles.activeTitle}>{activePlan.name}</Text>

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
                      <Text
                        style={[
                          styles.dayTileTop,
                          TABULAR_NUMS,
                          isCycleNext && { color: COLORS.obsidian },
                        ]}
                      >
                        {short}
                      </Text>
                      <Ionicons
                        name={day.isRestDay ? 'moon-outline' : 'flame'}
                        size={14}
                        color={
                          isCycleNext
                            ? COLORS.obsidian
                            : day.isRestDay
                              ? '#94A3B8'
                              : COLORS.primary
                        }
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
                accessibilityRole="button"
                accessibilityLabel={`${plan.name}，${isExpanded ? '收起' : '展开'}日程`}
                accessibilityState={{ expanded: isExpanded }}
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
                    size={21}
                    color={
                      isCurrent
                        ? COLORS.duoGreenDark
                        : plan.isPreset
                          ? COLORS.blueDark
                          : COLORS.purple
                    }
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.planName} numberOfLines={1}>
                    {plan.name}
                  </Text>
                  <View style={styles.metaChipsRow}>
                    <View style={styles.modeChip}>
                      <Text style={styles.modeChipText}>
                        {plan.mode === 'weekly' ? '周循环' : `${plan.days.length}天循环`}
                      </Text>
                    </View>
                    <View style={[styles.modeChip, { backgroundColor: COLORS.primarySoft }]}>
                      <Text style={[styles.modeChipText, TABULAR_NUMS, { color: COLORS.primaryDark }]}>
                        {trainDays} 练
                      </Text>
                    </View>
                    {!plan.isPreset && (
                      <View style={[styles.modeChip, { backgroundColor: COLORS.purpleSoft }]}>
                        <Text style={[styles.modeChipText, { color: COLORS.purple }]}>自建</Text>
                      </View>
                    )}
                  </View>
                </View>

                <Ionicons
                  name={isExpanded ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={COLORS.inkSecondary}
                />
              </Pressable>

              {/* Visual Rhythm Row */}
              <View style={styles.rhythmDotsRow}>
                {plan.days.map((d, idx) => (
                  <View
                    key={d.id}
                    style={[styles.dotChip, d.isRestDay ? styles.dotRest : styles.dotTrain]}
                  >
                    <Text
                      style={[
                        styles.dotText,
                        TABULAR_NUMS,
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

              {/* Expanded Details (Zero Emojis) */}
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
                            style={[
                              styles.dayBadgeText,
                              day.isRestDay && { color: COLORS.inkSecondary },
                            ]}
                          >
                            {label}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <View style={styles.dayTitleRow}>
                            {day.isRestDay && (
                              <Ionicons name="moon-outline" size={13} color={COLORS.inkSecondary} />
                            )}
                            <Text style={styles.dayTitle}>
                              {day.isRestDay ? '休息恢复' : day.title}
                            </Text>
                          </View>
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

              {/* High-Contrast Tactile Action Row */}
              <View style={styles.actionsRow}>
                {isCurrent ? (
                  <View style={styles.activePillBtn}>
                    <Ionicons name="checkmark-circle" size={16} color={COLORS.duoGreenDark} />
                    <Text style={styles.activePillBtnText}>使用中</Text>
                  </View>
                ) : (
                  <Pressable
                    onPress={() => setActivePlan(plan.id)}
                    style={({ pressed }) => [styles.useBtn, pressed && { opacity: 0.84 }]}
                    accessibilityRole="button"
                    accessibilityLabel={`启用${plan.name}`}
                  >
                    <Text style={styles.useBtnText}>启用计划</Text>
                  </Pressable>
                )}

                <Pressable
                  onPress={() => handleOpenEdit(plan)}
                  style={({ pressed }) => [styles.editBtn, pressed && { opacity: 0.78 }]}
                  accessibilityRole="button"
                  accessibilityLabel={`${plan.isPreset ? '复制' : '编辑'}${plan.name}`}
                >
                  <Ionicons name="create-outline" size={16} color={COLORS.inkStrong} />
                  <Text style={styles.editBtnText}>{plan.isPreset ? '复制' : '编辑'}</Text>
                </Pressable>

                {!plan.isPreset && (
                  <Pressable
                    onPress={() => handleDeletePlan(plan)}
                    style={({ pressed }) => [styles.delBtn, pressed && { opacity: 0.78 }]}
                    accessibilityRole="button"
                    accessibilityLabel={`删除${plan.name}`}
                  >
                    <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
                  </Pressable>
                )}
              </View>
            </View>
          );
        })}
          </>
        )}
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

      <ExerciseEditorModal
        visible={newExerciseOpen}
        onSave={(payload) => {
          createExercise(payload);
        }}
        onClose={() => setNewExerciseOpen(false)}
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
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 40,
    backgroundColor: COLORS.blueDark,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderBottomWidth: 3.5,
    borderBottomColor: '#075985',
  },
  createBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  segmentWrap: {
    flexDirection: 'row',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 4,
    backgroundColor: COLORS.cardSoft,
    borderRadius: 15,
    borderWidth: 1.2,
    borderColor: COLORS.border,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 11,
  },
  segmentBtnActive: {
    backgroundColor: COLORS.obsidian,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  segmentTextActive: {
    color: COLORS.white,
  },
  segBadge: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 999,
  },
  segBadgeActive: {
    backgroundColor: COLORS.primary,
  },
  segBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  segBadgeTextActive: {
    color: COLORS.obsidian,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  activeCard: {
    backgroundColor: COLORS.obsidian,
    borderRadius: 24,
    borderBottomWidth: 5,
    borderBottomColor: COLORS.primary,
    padding: 16,
    marginBottom: 18,
  },
  activeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  activeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.obsidianLight,
    borderWidth: 1,
    borderColor: COLORS.obsidianBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  activeTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  freeSwitchBtn: {
    backgroundColor: COLORS.obsidianLight,
    borderWidth: 1,
    borderColor: COLORS.obsidianBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  freeSwitchText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#CBD5E1',
  },
  activeTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: COLORS.white,
  },
  freeHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  freeBadge: {
    backgroundColor: COLORS.obsidianLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  freeBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  tileStrip: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 14,
  },
  dayTile: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 8,
    alignItems: 'center',
    gap: 4,
  },
  dayTileTrain: {
    backgroundColor: COLORS.obsidianLight,
    borderWidth: 1,
    borderColor: COLORS.obsidianBorder,
  },
  dayTileRest: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  dayTileHighlight: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryLight,
  },
  dayTileTop: {
    fontSize: 12,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  sectionCount: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  planCard: {
    ...DUO_CARD,
    padding: 14,
    marginBottom: 14,
  },
  planCardActive: {
    borderColor: COLORS.duoGreenBorder,
    borderBottomColor: COLORS.duoGreenDark,
  },
  planTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  planIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  metaChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  modeChip: {
    backgroundColor: COLORS.cardSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  modeChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  rhythmDotsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 12,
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
    backgroundColor: COLORS.cardSoft,
  },
  dotText: {
    fontSize: 12,
    fontWeight: '700',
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
    borderTopWidth: 1.5,
    borderTopColor: COLORS.border,
    gap: 8,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dayBadge: {
    backgroundColor: COLORS.blueSoft,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 44,
    alignItems: 'center',
  },
  dayBadgeRest: {
    backgroundColor: COLORS.cardSoft,
  },
  dayBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.blueDark,
  },
  dayTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dayTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  dayExText: {
    fontSize: 11,
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
  },
  useBtn: {
    flex: 1,
    minHeight: 42,
    backgroundColor: COLORS.duoGreen,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 3.5,
    borderBottomColor: COLORS.duoGreenDark,
  },
  useBtnText: {
    color: COLORS.obsidian,
    fontSize: 13,
    fontWeight: '700',
  },
  activePillBtn: {
    flex: 1,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.duoGreenSoft,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: COLORS.duoGreenBorder,
  },
  activePillBtnText: {
    color: COLORS.duoGreenDark,
    fontSize: 13,
    fontWeight: '700',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: 42,
    backgroundColor: COLORS.white,
    borderRadius: 13,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    borderBottomWidth: 3.5,
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  delBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
