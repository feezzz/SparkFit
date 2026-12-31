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
import { formatFriendlyDate } from '../../src/domain/dateUtils';
import { summarizeLogProgress } from '../../src/domain/planResolver';
import { useFitness } from '../../src/store/FitnessContext';
import { COLORS, SHADOW_CARD } from '../../src/theme/tokens';

export default function TodayScreen() {
  const {
    hydrated,
    data,
    todayDate,
    todayLog,
    stats,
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

  const sparkyMessage = isCompleted
    ? '太棒了！今日燃力已拉满，继续保持连击！'
    : isRest
      ? '今天好好充电恢复，肌肉是在休息时生长的～'
      : progress.completedSets > 0
        ? `已经搞定 ${progress.completedSets}/${progress.totalSets} 组，冲呀！`
        : '准备开练！勾完每组或直接点底部按钮打卡。';

  if (!hydrated) {
    return (
      <SafeAreaView style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>正在加载燃力数据...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Gamified Hero Banner */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.levelBadge}>
              <Text style={styles.levelBadgeText}>
                Lv.{stats.level} · {stats.levelTitle}
              </Text>
            </View>
            <View style={styles.streakBadge}>
              <Text style={styles.streakBadgeText}>🔥 连击 {stats.currentStreak} 天</Text>
            </View>
          </View>

          <View style={styles.heroMainRow}>
            <SparkyMascot mood={sparkyMood} size={82} />
            <View style={styles.heroCopy}>
              <Text style={styles.dateText}>{formatFriendlyDate(todayDate)}</Text>
              <Text style={styles.greetingText}>
                Hi, {data.profile.nickname}
              </Text>
              <View style={styles.speechBubble}>
                <Text style={styles.speechText}>{sparkyMessage}</Text>
              </View>
            </View>
          </View>

          {/* Mini XP Progress Bar */}
          <View style={styles.xpBarRow}>
            <Text style={styles.xpLabel}>
              经验值 {stats.xpIntoCurrentLevel} / {stats.xpForNextLevel} XP
            </Text>
            <Text style={styles.xpTotal}>累计 {stats.totalCheckInDays} 天</Text>
          </View>
          <View style={styles.xpTrack}>
            <View
              style={[
                styles.xpFill,
                { width: `${Math.min(100, Math.round(stats.levelProgress * 100))}%` },
              ]}
            />
          </View>
        </View>

        {/* Today Plan Summary & Quick Switch Actions */}
        <View style={styles.workoutHeaderCard}>
          <View style={styles.workoutTitleRow}>
            <View style={{ flex: 1 }}>
              <View style={styles.sourceRow}>
                <Text style={styles.sourceTag}>
                  {todayLog.isCustomOverride
                    ? '✨ 今日灵活调整'
                    : activePlan
                      ? `📋 ${activePlan.name}`
                      : '🎯 自由训练模式'}
                </Text>
                {todayLog.isCustomOverride && activePlan && !isCompleted && (
                  <Pressable onPress={resetTodayToPlan}>
                    <Text style={styles.resetLink}>恢复原计划</Text>
                  </Pressable>
                )}
              </View>
              <Text style={styles.workoutTitle}>{todayLog.title}</Text>
            </View>

            {!isRest && (
              <View style={[styles.countChip, isCompleted && styles.countChipDone]}>
                <Text style={[styles.countChipText, isCompleted && styles.countChipTextDone]}>
                  {isCompleted ? '已打卡 ✓' : `${progress.completedSets}/${progress.totalSets} 组`}
                </Text>
              </View>
            )}
          </View>

          {!isRest && progress.totalSets > 0 && (
            <View style={styles.todayTrack}>
              <View
                style={[
                  styles.todayFill,
                  isCompleted || allSetsDone ? styles.todayFillDone : null,
                  { width: `${Math.round(progress.progressRatio * 100)}%` },
                ]}
              />
            </View>
          )}

          {/* 3-Action Flexible Daily Controls */}
          <View style={styles.quickActionsRow}>
            <Pressable
              onPress={() => setSwapOpen(true)}
              style={({ pressed }) => [styles.actionChip, pressed && styles.actionChipPressed]}
            >
              <Ionicons name="swap-horizontal" size={16} color={COLORS.primaryDark} />
              <Text style={styles.actionChipText}>换一套练</Text>
            </Pressable>

            <Pressable
              onPress={() => setPickerOpen(true)}
              style={({ pressed }) => [styles.actionChip, pressed && styles.actionChipPressed]}
            >
              <Ionicons name="add-circle-outline" size={16} color={COLORS.primaryDark} />
              <Text style={styles.actionChipText}>选/加动作</Text>
            </Pressable>

            <Pressable
              onPress={() => setTodayRestDay(!isRest)}
              style={({ pressed }) => [
                styles.actionChip,
                isRest && styles.actionChipActive,
                pressed && styles.actionChipPressed,
              ]}
            >
              <Ionicons
                name={isRest ? 'flash-outline' : 'moon-outline'}
                size={16}
                color={isRest ? COLORS.white : COLORS.inkSecondary}
              />
              <Text style={[styles.actionChipText, isRest && { color: COLORS.white }]}>
                {isRest ? '改为训练' : '今日休息'}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Body Content: Rest State OR Exercise Cards */}
        {isRest ? (
          <View style={styles.emptyCard}>
            <SparkyMascot mood="rest" size={96} />
            <Text style={styles.emptyTitle}>今天是休息恢复日</Text>
            <Text style={styles.emptyDesc}>
              充分休息同样是进步的一部分。如果你今天状态不错想临时加练，随时可以换一套模板或自己挑几个动作！
            </Text>
            <View style={styles.emptyBtnRow}>
              <Pressable onPress={() => setSwapOpen(true)} style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>换一套模板</Text>
              </Pressable>
              <Pressable onPress={() => setPickerOpen(true)} style={styles.primaryMiniBtn}>
                <Text style={styles.primaryMiniBtnText}>自选动作开练</Text>
              </Pressable>
            </View>
          </View>
        ) : todayLog.exercises.length === 0 ? (
          <View style={styles.emptyCard}>
            <SparkyMascot mood="ready" size={92} />
            <Text style={styles.emptyTitle}>今天还没有安排动作</Text>
            <Text style={styles.emptyDesc}>
              你可以直接从内置 8 大部位动作库里挑几个想练的，或者一键套用预设训练日！
            </Text>
            <View style={styles.emptyBtnRow}>
              <Pressable onPress={() => setSwapOpen(true)} style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>选一套模板</Text>
              </Pressable>
              <Pressable onPress={() => setPickerOpen(true)} style={styles.primaryMiniBtn}>
                <Text style={styles.primaryMiniBtnText}>+ 挑选动作</Text>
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
                onToggleSet={(setId) => toggleSetCompleted(exLog.id, setId)}
                onUpdateSet={(setId, patch) => updateSetValue(exLog.id, setId, patch)}
                onAddSet={() => addSetToExercise(exLog.id)}
                onRemoveSet={(setId) => removeSetFromExercise(exLog.id, setId)}
                onRemoveExercise={() => removeExerciseFromToday(exLog.id)}
              />
            ))}

            <Pressable onPress={() => setPickerOpen(true)} style={styles.appendExerciseBtn}>
              <Ionicons name="add" size={18} color={COLORS.primaryDark} />
              <Text style={styles.appendExerciseText}>再加一个动作</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      {/* Bottom Sticky Minimalist Check-in CTA */}
      {!isRest && (
        <View style={styles.bottomDock}>
          {isCompleted ? (
            <Pressable
              onPress={completeTodayCheckIn}
              style={({ pressed }) => [
                styles.checkInBtn,
                styles.checkInBtnCompleted,
                pressed && styles.checkInBtnPressed,
              ]}
            >
              <Ionicons name="checkmark-circle" size={22} color={COLORS.white} />
              <Text style={styles.checkInBtnText}>今日已打卡 ✓（点此查看战报）</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={completeTodayCheckIn}
              style={({ pressed }) => [
                styles.checkInBtn,
                allSetsDone && styles.checkInBtnReady,
                pressed && styles.checkInBtnPressed,
              ]}
            >
              <Ionicons
                name={allSetsDone ? 'trophy' : 'flame'}
                size={21}
                color={COLORS.white}
              />
              <View style={{ alignItems: 'center' }}>
                <Text style={styles.checkInBtnText}>
                  {allSetsDone ? '全部完成！一键完成今日打卡' : '完成今日打卡'}
                </Text>
                {progress.totalSets > 0 && !allSetsDone && (
                  <Text style={styles.checkInBtnSub}>
                    {progress.completedSets === 0
                      ? '可直接点此一键全勾完成打卡'
                      : `已勾选 ${progress.completedSets}/${progress.totalSets} 组，可随时结算打卡`}
                  </Text>
                )}
              </View>
            </Pressable>
          )}
        </View>
      )}

      {/* Modals */}
      <CheckInModal celebration={lastCelebration} onClose={dismissCelebration} />

      <ExercisePickerModal
        visible={pickerOpen}
        exercises={data.exercises}
        title="挑选今日健身动作"
        confirmLabel="加入今日清单"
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
            title: '今日自选训练',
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
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.inkSecondary,
    fontWeight: '600',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 112,
  },
  heroCard: {
    ...SHADOW_CARD,
    padding: 16,
    marginBottom: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  levelBadge: {
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  levelBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.goldDark,
  },
  streakBadge: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  streakBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  heroMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  heroCopy: {
    flex: 1,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkMuted,
  },
  greetingText: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.ink,
    marginTop: 1,
    marginBottom: 6,
  },
  speechBubble: {
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  speechText: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    lineHeight: 17,
    fontWeight: '600',
  },
  xpBarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  xpLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  xpTotal: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkMuted,
  },
  xpTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: COLORS.bg,
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.gold,
  },
  workoutHeaderCard: {
    ...SHADOW_CARD,
    padding: 15,
    marginBottom: 14,
  },
  workoutTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  sourceTag: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  resetLink: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.blue,
    textDecorationLine: 'underline',
  },
  workoutTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.ink,
  },
  countChip: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  countChipDone: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.successBorder,
  },
  countChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  countChipTextDone: {
    color: COLORS.successDark,
  },
  todayTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: COLORS.bg,
    overflow: 'hidden',
    marginTop: 12,
  },
  todayFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.primary,
  },
  todayFillDone: {
    backgroundColor: COLORS.success,
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 13,
  },
  actionChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    paddingVertical: 9,
    borderWidth: 1.2,
    borderColor: COLORS.border,
  },
  actionChipPressed: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primaryBorder,
  },
  actionChipActive: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  actionChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.ink,
  },
  emptyCard: {
    ...SHADOW_CARD,
    padding: 24,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.ink,
    marginTop: 10,
  },
  emptyDesc: {
    fontSize: 13,
    color: COLORS.inkSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 18,
  },
  emptyBtnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
  primaryMiniBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: COLORS.primaryDark,
  },
  primaryMiniBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.white,
  },
  appendExerciseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.primaryBorder,
    backgroundColor: COLORS.primarySoft,
    marginTop: 2,
  },
  appendExerciseText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  bottomDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
    backgroundColor: 'rgba(247, 246, 242, 0.96)',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  checkInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 4,
    borderBottomColor: COLORS.primaryDark,
  },
  checkInBtnReady: {
    backgroundColor: COLORS.success,
    borderBottomColor: COLORS.successDark,
  },
  checkInBtnCompleted: {
    backgroundColor: COLORS.success,
    borderBottomColor: COLORS.successDark,
  },
  checkInBtnPressed: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 2,
  },
  checkInBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '900',
  },
  checkInBtnSub: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
});
