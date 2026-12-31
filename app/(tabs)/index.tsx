import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CheckInModal } from '../../src/components/CheckInModal';
import { ExerciseCard } from '../../src/components/ExerciseCard';
import { ExerciseEditorModal } from '../../src/components/ExerciseEditorModal';
import { ExercisePickerModal } from '../../src/components/ExercisePickerModal';
import { GradientSurface, type GradientPreset } from '../../src/components/GradientSurface';
import { ProgressRing } from '../../src/components/ProgressRing';
import { SparkyMascot, type SparkyMood } from '../../src/components/SparkyMascot';
import { SwapWorkoutModal } from '../../src/components/SwapWorkoutModal';
import { formatFriendlyDate } from '../../src/domain/dateUtils';
import { summarizeLogProgress } from '../../src/domain/planResolver';
import { getExerciseMemory } from '../../src/domain/workoutMemory';
import { useFitness } from '../../src/store/FitnessContext';
import {
  COLORS,
  ELEVATED_HERO_SHADOW,
  SHADOW_CARD,
  SLATE_HERO_SHADOW,
  TABULAR_NUMS,
} from '../../src/theme/tokens';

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

  const heroPreset: GradientPreset = isCompleted ? 'emerald' : isRest ? 'slate' : 'sunset';

  const sparkyMessage = isCompleted
    ? '今日燃力已拉满！保持节奏，连击继续飙升 🔥'
    : isRest
      ? '安心休息恢复，肌肉都是在休息时偷偷生长的～'
      : progress.completedSets > 0
        ? `已经拿下 ${progress.completedSets}/${progress.totalSets} 组，状态火热！`
        : '准备好开练了吗？逐组打勾或一键完成今日打卡！';

  if (!hydrated) {
    return (
      <SafeAreaView style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>正在唤醒燃燃...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Atmospheric Gradient Gamified Hero */}
        <GradientSurface
          preset={heroPreset}
          borderRadius={26}
          style={[
            styles.heroSurface,
            isRest ? SLATE_HERO_SHADOW : ELEVATED_HERO_SHADOW,
          ]}
        >
          <View style={styles.heroTopRow}>
            <View style={styles.glassPill}>
              <Ionicons name="star" size={13} color="#FDE68A" />
              <Text style={styles.glassPillText}>
                Lv.{stats.level} · {stats.levelTitle}
              </Text>
            </View>
            <View style={styles.streakGlassPill}>
              <Text style={[styles.glassPillText, TABULAR_NUMS]}>
                🔥 连击 {stats.currentStreak} 天
              </Text>
            </View>
          </View>

          <View style={styles.heroMainRow}>
            <SparkyMascot mood={sparkyMood} size={82} onVibrantBg />
            <View style={styles.heroCopy}>
              <Text style={styles.heroDate}>{formatFriendlyDate(todayDate)}</Text>
              <Text style={styles.heroGreeting}>Hi, {data.profile.nickname}</Text>
              <View style={styles.speechPill}>
                <Text style={styles.speechText}>{sparkyMessage}</Text>
              </View>
            </View>
          </View>

          {/* Glossy XP Progress Strip */}
          <View style={styles.xpRow}>
            <Text style={[styles.xpText, TABULAR_NUMS]}>
              XP {stats.xpIntoCurrentLevel} / {stats.xpForNextLevel}
            </Text>
            <Text style={[styles.xpText, TABULAR_NUMS]}>
              累计已打卡 {stats.totalCheckInDays} 天
            </Text>
          </View>
          <View style={styles.xpTrack}>
            <View
              style={[
                styles.xpFill,
                { width: `${Math.max(6, Math.min(100, Math.round(stats.levelProgress * 100)))}%` },
              ]}
            />
          </View>
        </GradientSurface>

        {/* Today Workout Stage Card with Circular Progress Ring */}
        <View style={styles.stageCard}>
          <View style={styles.stageTop}>
            <View style={{ flex: 1 }}>
              <View style={styles.sourceRow}>
                <View style={styles.sourcePill}>
                  <Text style={styles.sourcePillText}>
                    {todayLog.isCustomOverride
                      ? '✨ 今日灵活调整'
                      : activePlan
                        ? `📋 ${activePlan.name}`
                        : '🎯 自由训练'}
                  </Text>
                </View>
                {todayLog.isCustomOverride && activePlan && !isCompleted && (
                  <Pressable onPress={resetTodayToPlan}>
                    <Text style={styles.resetLink}>恢复原计划</Text>
                  </Pressable>
                )}
              </View>
              <Text style={styles.workoutTitle}>{todayLog.title}</Text>
              <Text style={[styles.workoutMeta, TABULAR_NUMS]}>
                {isRest
                  ? '今日休息恢复，不计入漏练'
                  : `${todayLog.exercises.length} 个动作 · 共 ${progress.totalSets} 组${
                      progress.totalVolumeKg > 0
                        ? ` · 已举 ${Math.round(progress.totalVolumeKg)} kg`
                        : ''
                    }`}
              </Text>
            </View>

            {!isRest && (
              <ProgressRing
                progress={isCompleted ? 1 : progress.progressRatio}
                size={60}
                strokeWidth={6}
                trackColor={COLORS.surfaceMuted}
                progressColor={isCompleted || allSetsDone ? COLORS.success : COLORS.primary}
              >
                {isCompleted ? (
                  <Ionicons name="checkmark-done" size={24} color={COLORS.successDark} />
                ) : (
                  <View style={{ alignItems: 'center' }}>
                    <Text style={[styles.ringBigNum, TABULAR_NUMS]}>
                      {progress.completedSets}
                    </Text>
                    <Text style={[styles.ringSubNum, TABULAR_NUMS]}>/{progress.totalSets}</Text>
                  </View>
                )}
              </ProgressRing>
            )}
          </View>

          {/* Distinct Color-Coded Quick Action Strip */}
          <View style={styles.quickActionsRow}>
            <Pressable
              onPress={() => setSwapOpen(true)}
              style={({ pressed }) => [
                styles.actionPill,
                styles.actionSwap,
                pressed && styles.actionPressed,
              ]}
            >
              <Ionicons name="swap-horizontal" size={15} color={COLORS.primaryDark} />
              <Text style={[styles.actionText, { color: COLORS.primaryDark }]}>换一套练</Text>
            </Pressable>

            <Pressable
              onPress={() => setPickerOpen(true)}
              style={({ pressed }) => [
                styles.actionPill,
                styles.actionAdd,
                pressed && styles.actionPressed,
              ]}
            >
              <Ionicons name="add-circle" size={15} color={COLORS.blue} />
              <Text style={[styles.actionText, { color: COLORS.blue }]}>选/加动作</Text>
            </Pressable>

            <Pressable
              onPress={() => setTodayRestDay(!isRest)}
              style={({ pressed }) => [
                styles.actionPill,
                isRest ? styles.actionRestActive : styles.actionRest,
                pressed && styles.actionPressed,
              ]}
            >
              <Ionicons
                name={isRest ? 'flash' : 'moon'}
                size={14}
                color={isRest ? COLORS.white : COLORS.inkSecondary}
              />
              <Text style={[styles.actionText, isRest && { color: COLORS.white }]}>
                {isRest ? '改为训练' : '今日休息'}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Section Label */}
        {!isRest && todayLog.exercises.length > 0 && (
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionLabel}>今日训练清单</Text>
            <Text style={styles.sectionHint}>点击 − / + 快速微调重量与次数</Text>
          </View>
        )}

        {/* Rest / Empty / Active Workout List */}
        {isRest ? (
          <View style={styles.emptyCard}>
            <SparkyMascot mood="rest" size={96} />
            <Text style={styles.emptyTitle}>今天是休息恢复日</Text>
            <Text style={styles.emptyDesc}>
              充分休息能让你下次训练状态更猛。如果今天手痒想临时练一会，随时点下面换一套或挑几个动作！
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
              从 8 大部位内置动作库挑选想练的内容，或者直接套用一套经典训练日模板！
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
              style={({ pressed }) => [styles.appendExerciseBtn, pressed && { opacity: 0.85 }]}
            >
              <Ionicons name="add-circle-outline" size={18} color={COLORS.primaryDark} />
              <Text style={styles.appendExerciseText}>再加一个动作</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      {/* Floating Tactile Check-In Pill CTA */}
      {!isRest && (
        <View style={styles.floatingDock} pointerEvents="box-none">
          <Pressable
            onPress={completeTodayCheckIn}
            style={({ pressed }) => [
              styles.ctaButton,
              isCompleted || allSetsDone ? styles.ctaButtonSuccess : styles.ctaButtonPrimary,
              pressed && styles.ctaButtonPressed,
            ]}
          >
            <View style={styles.ctaIconBadge}>
              <Ionicons
                name={isCompleted ? 'checkmark-done' : allSetsDone ? 'trophy' : 'flame'}
                size={20}
                color={isCompleted || allSetsDone ? COLORS.successDark : COLORS.primaryDark}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.ctaTitle}>
                {isCompleted
                  ? '今日已打卡 ✓'
                  : allSetsDone
                    ? '全部搞定！点击完成今日打卡'
                    : '完成今日打卡'}
              </Text>
              <Text style={styles.ctaSubtitle}>
                {isCompleted
                  ? '点击再次查看今日战报 · 仍可继续补录组数'
                  : progress.completedSets === 0 && progress.totalSets > 0
                    ? '点击即自动全勾完成并结算 XP 与连击'
                    : `已完成 ${progress.completedSets}/${progress.totalSets} 组 · 随时可结算打卡`}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.9)" />
          </Pressable>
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

const ctaShadow: ViewStyle =
  Platform.OS === 'web'
    ? ({
        boxShadow: '0 10px 26px rgba(21, 29, 44, 0.18)',
      } as ViewStyle)
    : {
        shadowColor: '#151D2C',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.18,
        shadowRadius: 12,
        elevation: 6,
      };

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
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 110,
  },
  heroSurface: {
    padding: 16,
    marginBottom: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  glassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  streakGlassPill: {
    backgroundColor: 'rgba(21,29,44,0.24)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  glassPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.white,
  },
  heroMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  heroCopy: {
    flex: 1,
  },
  heroDate: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.82)',
    letterSpacing: 0.4,
  },
  heroGreeting: {
    fontSize: 21,
    fontWeight: '900',
    color: COLORS.white,
    marginTop: 1,
    marginBottom: 7,
    letterSpacing: -0.3,
  },
  speechPill: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  speechText: {
    fontSize: 12,
    color: COLORS.white,
    lineHeight: 17,
    fontWeight: '600',
  },
  xpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  xpText: {
    fontSize: 11,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.9)',
  },
  xpTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.24)',
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#FFE066',
  },
  stageCard: {
    ...SHADOW_CARD,
    padding: 15,
    marginBottom: 16,
  },
  stageTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 5,
  },
  sourcePill: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  sourcePillText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.inkSecondary,
  },
  resetLink: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.blue,
  },
  workoutTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.ink,
    letterSpacing: -0.3,
  },
  workoutMeta: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    fontWeight: '600',
    marginTop: 4,
  },
  ringBigNum: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.ink,
    lineHeight: 16,
  },
  ringSubNum: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.inkMuted,
    lineHeight: 12,
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  actionPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: 13,
    paddingVertical: 9,
    borderWidth: 1,
  },
  actionSwap: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primaryBorder,
  },
  actionAdd: {
    backgroundColor: COLORS.blueSoft,
    borderColor: COLORS.blueBorder,
  },
  actionRest: {
    backgroundColor: COLORS.cardSoft,
    borderColor: COLORS.border,
  },
  actionRestActive: {
    backgroundColor: COLORS.slateDark,
    borderColor: COLORS.slateDark,
  },
  actionPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.88,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.ink,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.ink,
  },
  sectionHint: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkMuted,
  },
  emptyCard: {
    ...SHADOW_CARD,
    padding: 24,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '900',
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
    borderRadius: 18,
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
  floatingDock: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 12,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 4,
    ...ctaShadow,
  },
  ctaButtonPrimary: {
    backgroundColor: COLORS.primary,
    borderBottomColor: COLORS.primaryDark,
  },
  ctaButtonSuccess: {
    backgroundColor: COLORS.success,
    borderBottomColor: COLORS.successDark,
  },
  ctaButtonPressed: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 2,
  },
  ctaIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaTitle: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '900',
  },
  ctaSubtitle: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
});
