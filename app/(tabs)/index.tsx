import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CheckInModal } from '../../src/components/CheckInModal';
import { ExerciseCard } from '../../src/components/ExerciseCard';
import { ExerciseEditorModal } from '../../src/components/ExerciseEditorModal';
import { ExercisePickerModal } from '../../src/components/ExercisePickerModal';
import { SparkyMascot, type SparkyMood } from '../../src/components/SparkyMascot';
import { SwapWorkoutModal } from '../../src/components/SwapWorkoutModal';
import type { DailyQuestIcon } from '../../src/domain/dailyQuests';
import { formatFriendlyDate } from '../../src/domain/dateUtils';
import { summarizeLogProgress } from '../../src/domain/planResolver';
import { getExerciseMemory } from '../../src/domain/workoutMemory';
import { useFitness } from '../../src/store/FitnessContext';
import { COLORS, DUO_CARD, TABULAR_NUMS } from '../../src/theme/tokens';

const QUEST_ICON_MAP: Record<DailyQuestIcon, keyof typeof Ionicons.glyphMap> = {
  sets: 'flame',
  exercise: 'barbell',
  checkin: 'checkmark-circle',
};

export default function TodayScreen() {
  const {
    hydrated,
    data,
    todayDate,
    todayLog,
    stats,
    dailyQuests,
    activePlan,
    lastCelebration,
    toggleSetCompleted,
    updateSetValue,
    addSetToExercise,
    removeSetFromExercise,
    addExercisesToToday,
    removeExerciseFromToday,
    swapTodayWorkout,
    setTodayRestDay,
    resetTodayToPlan,
    completeTodayCheckIn,
    dismissCelebration,
    createExercise,
  } = useFitness();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [swapOpen, setSwapOpen] = useState(false);
  const [newExerciseOpen, setNewExerciseOpen] = useState(false);

  const exerciseMetaMap = useMemo(
    () => new Map(data.exercises.map((e) => [e.id, e])),
    [data.exercises]
  );

  const progress = useMemo(() => summarizeLogProgress(todayLog), [todayLog]);
  const isCompleted = todayLog.status === 'completed';
  const isRest = todayLog.status === 'rest';
  const allSetsDone = progress.totalSets > 0 && progress.completedSets === progress.totalSets;

  const sparkyMood: SparkyMood = isCompleted
    ? 'celebrate'
    : isRest
      ? 'rest'
      : progress.completedSets > 0
        ? 'working'
        : 'ready';

  const unitBg = isCompleted ? COLORS.duoGreen : isRest ? COLORS.slateMid : COLORS.primary;
  const unitLip = isCompleted ? COLORS.duoGreenDark : isRest ? COLORS.slateDark : COLORS.primaryDark;

  if (!hydrated) {
    return (
      <SafeAreaView style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={COLORS.duoGreen} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Duolingo Signature Compact Top HUD */}
      <View style={styles.hudBar}>
        <View style={styles.hudLeft}>
          <View style={[styles.hudChip, { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primaryBorder }]}>
            <Ionicons name="flame" size={16} color={COLORS.primary} />
            <Text style={[styles.hudValue, TABULAR_NUMS, { color: COLORS.primaryDark }]}>
              {stats.currentStreak}
            </Text>
          </View>

          <View style={[styles.hudChip, { backgroundColor: COLORS.goldSoft, borderColor: COLORS.goldBorder }]}>
            <Ionicons name="flash" size={15} color={COLORS.goldDark} />
            <Text style={[styles.hudValue, TABULAR_NUMS, { color: COLORS.goldDark }]}>
              {stats.totalXp}
            </Text>
          </View>

          <View style={[styles.hudChip, { backgroundColor: COLORS.blueSoft, borderColor: COLORS.blueBorder }]}>
            <Ionicons name="ribbon" size={15} color={COLORS.blueDark} />
            <Text style={[styles.hudValue, TABULAR_NUMS, { color: COLORS.blueDark }]}>
              Lv.{stats.level}
            </Text>
          </View>
        </View>

        <Text style={styles.hudDate}>{formatFriendlyDate(todayDate)}</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Chunky Duolingo Colored Unit Banner */}
        <View style={[styles.unitBanner, { backgroundColor: unitBg, borderBottomColor: unitLip }]}>
          <View style={styles.unitLeft}>
            <View style={styles.unitTagRow}>
              <View style={styles.unitPlanPill}>
                <Text style={styles.unitPlanText} numberOfLines={1}>
                  {todayLog.isCustomOverride
                    ? '今日自选'
                    : activePlan
                      ? activePlan.name
                      : '自由训练'}
                </Text>
              </View>
              {todayLog.isCustomOverride && activePlan && !isCompleted && (
                <Pressable onPress={resetTodayToPlan} style={styles.resetPill}>
                  <Text style={styles.resetPillText}>复原</Text>
                </Pressable>
              )}
            </View>

            <Text style={styles.unitTitle} numberOfLines={1}>
              {todayLog.title}
            </Text>

            {!isRest && (
              <View style={styles.unitProgWrap}>
                <View style={styles.unitProgTrack}>
                  <View
                    style={[
                      styles.unitProgFill,
                      {
                        width: `${Math.max(
                          progress.completedSets > 0 || isCompleted ? 12 : 4,
                          Math.round((isCompleted ? 1 : progress.progressRatio) * 100)
                        )}%`,
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.unitProgNum, TABULAR_NUMS]} numberOfLines={1}>
                  {isCompleted ? '✓ 完成' : `${progress.completedSets}/${progress.totalSets}`}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.mascotSlot}>
            <SparkyMascot mood={sparkyMood} size={74} onVibrantBg />
          </View>
        </View>

        {/* 3 Chunky Duolingo Tactile Colored Pill Action Buttons */}
        <View style={styles.actionPillsRow}>
          <Pressable
            onPress={() => setSwapOpen(true)}
            style={({ pressed }) => [
              styles.duoPillBtn,
              styles.duoPillBlue,
              pressed && styles.pressedDown,
            ]}
          >
            <Ionicons name="swap-horizontal" size={16} color={COLORS.white} />
            <Text style={styles.duoPillWhiteText}>换一套</Text>
          </Pressable>

          <Pressable
            onPress={() => setPickerOpen(true)}
            style={({ pressed }) => [
              styles.duoPillBtn,
              styles.duoPillPurple,
              pressed && styles.pressedDown,
            ]}
          >
            <Ionicons name="add-circle" size={16} color={COLORS.white} />
            <Text style={styles.duoPillWhiteText}>加动作</Text>
          </Pressable>

          <Pressable
            onPress={() => setTodayRestDay(!isRest)}
            style={({ pressed }) => [
              styles.duoPillBtn,
              isRest ? styles.duoPillGreen : styles.duoPillLight,
              pressed && styles.pressedDown,
            ]}
          >
            <Ionicons
              name={isRest ? 'flash' : 'moon'}
              size={15}
              color={isRest ? COLORS.white : COLORS.slateMid}
            />
            <Text style={isRest ? styles.duoPillWhiteText : styles.duoPillDarkText}>
              {isRest ? '去训练' : '休息日'}
            </Text>
          </Pressable>
        </View>

        {/* Duolingo Daily Quests 3-Card Row */}
        {!isRest && (
          <View style={styles.questsSection}>
            <View style={styles.questsHeader}>
              <Text style={styles.sectionTitle}>⚡ 今日任务</Text>
              <View style={styles.questSumPill}>
                <Text style={[styles.questSumText, TABULAR_NUMS]}>
                  {dailyQuests.completedCount}/{dailyQuests.totalCount}
                </Text>
              </View>
            </View>

            <View style={styles.questsRow}>
              {dailyQuests.quests.map((q) => {
                const pct = Math.min(100, Math.round((q.current / q.target) * 100));
                return (
                  <View
                    key={q.id}
                    style={[styles.questCard, q.completed && styles.questCardDone]}
                  >
                    <View style={styles.questTop}>
                      <View
                        style={[
                          styles.questIconCircle,
                          q.completed && styles.questIconCircleDone,
                        ]}
                      >
                        <Ionicons
                          name={q.completed ? 'checkmark' : QUEST_ICON_MAP[q.icon]}
                          size={14}
                          color={q.completed ? COLORS.white : COLORS.goldDark}
                        />
                      </View>
                      <Text style={[styles.questXp, TABULAR_NUMS]}>+{q.xpReward}</Text>
                    </View>

                    <Text style={styles.questTitle} numberOfLines={1}>
                      {q.title}
                    </Text>

                    <View style={styles.questTrack}>
                      <View
                        style={[
                          styles.questFill,
                          q.completed && styles.questFillDone,
                          { width: `${Math.max(pct > 0 ? 18 : 0, pct)}%` },
                        ]}
                      />
                    </View>
                    <Text style={[styles.questFrac, TABULAR_NUMS]}>
                      {q.current}/{q.target}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Rest / Empty / Active Workout Cards */}
        {isRest ? (
          <View style={styles.emptyCard}>
            <SparkyMascot mood="rest" size={88} />
            <Text style={styles.emptyTitle}>休息充电中</Text>
            <View style={styles.emptyBtnRow}>
              <Pressable onPress={() => setSwapOpen(true)} style={styles.duoOutlineBtn}>
                <Text style={styles.duoOutlineText}>换模板</Text>
              </Pressable>
              <Pressable onPress={() => setPickerOpen(true)} style={styles.duoBlueBtn}>
                <Text style={styles.duoBlueText}>选动作</Text>
              </Pressable>
            </View>
          </View>
        ) : todayLog.exercises.length === 0 ? (
          <View style={styles.emptyCard}>
            <SparkyMascot mood="ready" size={88} />
            <Text style={styles.emptyTitle}>挑点动作开练</Text>
            <View style={styles.emptyBtnRow}>
              <Pressable onPress={() => setSwapOpen(true)} style={styles.duoOutlineBtn}>
                <Text style={styles.duoOutlineText}>选模板</Text>
              </Pressable>
              <Pressable onPress={() => setPickerOpen(true)} style={styles.duoBlueBtn}>
                <Text style={styles.duoBlueText}>+ 选动作</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View>
            {todayLog.exercises.map((exLog) => (
              <ExerciseCard
                key={exLog.id}
                exerciseLog={exLog}
                exerciseMeta={exerciseMetaMap.get(exLog.exerciseId)}
                memory={getExerciseMemory(data.logs, exLog.exerciseId, todayDate)}
                onToggleSet={(setId) => toggleSetCompleted(exLog.id, setId)}
                onUpdateSet={(setId, patch) => updateSetValue(exLog.id, setId, patch)}
                onAddSet={() => addSetToExercise(exLog.id)}
                onRemoveSet={(setId) => removeSetFromExercise(exLog.id, setId)}
                onRemoveExercise={() => removeExerciseFromToday(exLog.id)}
              />
            ))}

            <Pressable
              onPress={() => setPickerOpen(true)}
              style={({ pressed }) => [styles.addMoreCard, pressed && { opacity: 0.78 }]}
            >
              <Ionicons name="add-circle" size={18} color={COLORS.blueDark} />
              <Text style={styles.addMoreText}>添加动作</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      {/* Clean 1-Line Chunky Duo 3D Check-in Button */}
      {!isRest && (
        <View style={styles.bottomDock} pointerEvents="box-none">
          <Pressable
            onPress={completeTodayCheckIn}
            style={({ pressed }) => [
              styles.duoCtaBtn,
              isCompleted || allSetsDone ? styles.duoCtaGreen : styles.duoCtaOrange,
              pressed && styles.duoCtaPressed,
            ]}
          >
            <Ionicons
              name={isCompleted ? 'checkmark-circle' : 'flame'}
              size={22}
              color={COLORS.white}
            />
            <Text style={styles.duoCtaText}>
              {isCompleted ? '今日已打卡 ✓' : '完成今日打卡'}
            </Text>
            {!isCompleted && progress.totalSets > 0 && (
              <View style={styles.ctaBadge}>
                <Text style={[styles.ctaBadgeText, TABULAR_NUMS]}>
                  {progress.completedSets}/{progress.totalSets}
                </Text>
              </View>
            )}
          </Pressable>
        </View>
      )}

      {/* Modals */}
      <CheckInModal celebration={lastCelebration} onClose={dismissCelebration} />

      <ExercisePickerModal
        visible={pickerOpen}
        exercises={data.exercises}
        title="挑选动作"
        confirmLabel="加入今日"
        onConfirm={addExercisesToToday}
        onClose={() => setPickerOpen(false)}
        onCreateNewExercise={() => setNewExerciseOpen(true)}
      />

      <SwapWorkoutModal
        visible={swapOpen}
        plans={data.plans}
        exercises={data.exercises}
        onSelectDay={swapTodayWorkout}
        onStartEmptyCustom={() =>
          swapTodayWorkout({
            id: 'custom_blank',
            dayIndex: 0,
            title: '自由训练',
            isRestDay: false,
            exercises: [],
          })
        }
        onClose={() => setSwapOpen(false)}
      />

      <ExerciseEditorModal
        visible={newExerciseOpen}
        onSave={(payload) => {
          const created = createExercise(payload);
          addExercisesToToday([created.id]);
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
  loadingWrap: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hudBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: COLORS.white,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.border,
  },
  hudLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  hudChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  hudValue: {
    fontSize: 13,
    fontWeight: '900',
  },
  hudDate: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.inkSecondary,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 94,
  },
  unitBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 22,
    borderBottomWidth: 5,
    paddingVertical: 14,
    paddingHorizontal: 15,
    marginBottom: 12,
  },
  unitLeft: {
    flex: 1,
    minWidth: 0,
  },
  mascotSlot: {
    width: 74,
    height: 74,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 5,
  },
  unitPlanPill: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    maxWidth: 168,
  },
  unitPlanText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.white,
  },
  resetPill: {
    backgroundColor: 'rgba(0,0,0,0.16)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  resetPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.white,
  },
  unitTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.white,
    letterSpacing: -0.2,
  },
  unitProgWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  unitProgTrack: {
    flex: 1,
    minWidth: 48,
    height: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.18)',
    overflow: 'hidden',
  },
  unitProgFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#FFE27A',
  },
  unitProgNum: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.white,
    flexShrink: 0,
  },
  actionPillsRow: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 14,
  },
  duoPillBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 44,
    borderRadius: 15,
    borderBottomWidth: 4,
  },
  duoPillBlue: {
    backgroundColor: COLORS.blue,
    borderBottomColor: COLORS.blueDark,
  },
  duoPillPurple: {
    backgroundColor: COLORS.purpleDark,
    borderBottomColor: '#8241C4',
  },
  duoPillGreen: {
    backgroundColor: COLORS.duoGreen,
    borderBottomColor: COLORS.duoGreenDark,
  },
  duoPillLight: {
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderBottomWidth: 4,
    borderBottomColor: COLORS.borderStrong,
  },
  duoPillWhiteText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.white,
  },
  duoPillDarkText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.inkStrong,
  },
  pressedDown: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 2,
  },
  questsSection: {
    marginBottom: 14,
  },
  questsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.inkStrong,
  },
  questSumPill: {
    backgroundColor: COLORS.goldSoft,
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: COLORS.goldBorder,
  },
  questSumText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.goldDark,
  },
  questsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  questCard: {
    ...DUO_CARD,
    flex: 1,
    borderRadius: 16,
    padding: 10,
  },
  questCardDone: {
    borderColor: COLORS.duoGreenBorder,
    borderBottomColor: COLORS.duoGreen,
    backgroundColor: '#F9FFF3',
  },
  questTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  questIconCircle: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: COLORS.goldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questIconCircleDone: {
    backgroundColor: COLORS.duoGreen,
  },
  questXp: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.goldDark,
  },
  questTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.inkStrong,
    marginBottom: 6,
  },
  questTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceMuted,
    overflow: 'hidden',
    marginBottom: 3,
  },
  questFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.gold,
  },
  questFillDone: {
    backgroundColor: COLORS.duoGreen,
  },
  questFrac: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.inkMuted,
    textAlign: 'right',
  },
  emptyCard: {
    ...DUO_CARD,
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.inkStrong,
  },
  emptyBtnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  duoOutlineBtn: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
    borderBottomWidth: 4,
    borderBottomColor: COLORS.borderStrong,
  },
  duoOutlineText: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.inkStrong,
  },
  duoBlueBtn: {
    flex: 1,
    backgroundColor: COLORS.blue,
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: 'center',
    borderBottomWidth: 4,
    borderBottomColor: COLORS.blueDark,
  },
  duoBlueText: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.white,
  },
  addMoreCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: COLORS.blueBorder,
    backgroundColor: COLORS.blueSoft,
  },
  addMoreText: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.blueDark,
  },
  bottomDock: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 12,
  },
  duoCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderBottomWidth: 5,
  },
  duoCtaGreen: {
    backgroundColor: COLORS.duoGreen,
    borderBottomColor: COLORS.duoGreenDark,
  },
  duoCtaOrange: {
    backgroundColor: COLORS.primary,
    borderBottomColor: COLORS.primaryDark,
  },
  duoCtaPressed: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 2,
  },
  duoCtaText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '900',
  },
  ctaBadge: {
    backgroundColor: 'rgba(255,255,255,0.24)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  ctaBadgeText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '900',
  },
});
