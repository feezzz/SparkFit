import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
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
import { ConfirmDialogModal } from '../../src/components/ConfirmDialogModal';
import { ExerciseCard } from '../../src/components/ExerciseCard';
import { ExerciseDetailModal } from '../../src/components/ExerciseDetailModal';
import { ExerciseEditorModal } from '../../src/components/ExerciseEditorModal';
import { ExercisePickerModal } from '../../src/components/ExercisePickerModal';
import { PhotoLightboxModal } from '../../src/components/PhotoLightboxModal';
import { SparkyMascot, type SparkyMood } from '../../src/components/SparkyMascot';
import { SwapWorkoutModal } from '../../src/components/SwapWorkoutModal';
import { TodayPracticedCard } from '../../src/components/TodayPracticedCard';
import { UndoToast } from '../../src/components/UndoToast';
import type { DailyQuestIcon } from '../../src/domain/dailyQuests';
import { formatFriendlyDate } from '../../src/domain/dateUtils';
import { getExerciseGuide } from '../../src/domain/exerciseGuides';
import { summarizeLogProgress } from '../../src/domain/planResolver';
import { getExerciseMemory } from '../../src/domain/workoutMemory';
import { useFitness } from '../../src/store/FitnessContext';
import type { PhotoGalleryItem, ResolvedExerciseGuide } from '../../src/types/fitness';
import { pickCheckInPhoto } from '../../src/utils/photoPicker';
import {
  COLORS,
  DUO_CARD,
  HERO_BLOCK_SHADOW,
  HIT_SLOP_SM,
  ICON_SIZE,
  TABULAR_NUMS,
} from '../../src/theme/tokens';

const QUEST_ICON_MAP: Record<DailyQuestIcon, keyof typeof Ionicons.glyphMap> = {
  sets: 'flame',
  exercise: 'barbell',
  checkin: 'checkmark-circle',
};

export default function TodayScreen() {
  const router = useRouter();
  const {
    hydrated,
    data,
    todayDate,
    todayLog,
    todayPracticed,
    favoriteExerciseIds,
    recentExercises,
    photoUriMap,
    photoGallery,
    undoSnapshot,
    stats,
    dailyQuests,
    activePlan,
    lastCelebration,
    toggleSetCompleted,
    toggleExerciseCompleted,
    toggleFavoriteExercise,
    updateSetValue,
    addSetToExercise,
    removeSetFromExercise,
    addExercisesToToday,
    addPracticedExercisesToToday,
    removeExerciseFromToday,
    swapTodayWorkout,
    setTodayRestDay,
    resetTodayToPlan,
    completeTodayCheckIn,
    undoTodayCheckIn,
    addPhotoToToday,
    removePhotoFromDate,
    togglePhotoWatermark,
    restoreLastUndo,
    dismissUndo,
    dismissCelebration,
    createExercise,
  } = useFitness();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerMode, setPickerMode] = useState<'practiced' | 'planned'>('planned');
  const [swapOpen, setSwapOpen] = useState(false);
  const [newExerciseOpen, setNewExerciseOpen] = useState(false);
  const [undoDialogOpen, setUndoDialogOpen] = useState(false);
  const [guideModal, setGuideModal] = useState<ResolvedExerciseGuide | null>(null);
  const [activePhoto, setActivePhoto] = useState<PhotoGalleryItem | null>(null);
  const [photoErrorMsg, setPhotoErrorMsg] = useState<string | null>(null);

  const handleCapturePhoto = async (source: 'camera' | 'library') => {
    const picked = await pickCheckInPhoto(source);
    if (!picked.ok) {
      if (!picked.cancelled && picked.error) {
        setPhotoErrorMsg(picked.error);
      }
      return;
    }
    const saved = await addPhotoToToday({
      uri: picked.uri,
      width: picked.width,
      height: picked.height,
      showWatermark: true,
    });
    if (!saved.ok) {
      setPhotoErrorMsg(saved.error);
    }
  };

  const exerciseMetaMap = useMemo(
    () => new Map(data.exercises.map((e) => [e.id, e])),
    [data.exercises]
  );

  const progress = useMemo(() => summarizeLogProgress(todayLog), [todayLog]);
  const isCompleted = todayLog.status === 'completed';
  const isRest = todayLog.status === 'rest';
  const allSetsDone = progress.totalSets > 0 && progress.completedSets === progress.totalSets;

  const openPracticedPicker = () => {
    setPickerMode('practiced');
    setPickerOpen(true);
  };

  const openAddPicker = () => {
    setPickerMode(isCompleted ? 'practiced' : 'planned');
    setPickerOpen(true);
  };

  const openHistoryTimeline = () => {
    router.push({ pathname: '/(tabs)/calendar', params: { view: 'history' } });
  };

  const sparkyMood: SparkyMood = isCompleted
    ? 'celebrate'
    : isRest
      ? 'rest'
      : progress.completedSets > 0
        ? 'working'
        : 'ready';

  const heroAccent = isCompleted
    ? COLORS.duoGreen
    : isRest
      ? '#64748B'
      : COLORS.primary;

  if (!hydrated) {
    return (
      <SafeAreaView style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Pro Max High-Contrast Compact HUD */}
      <View style={styles.hudBar}>
        <View style={styles.hudLeft}>
          <View
            style={[styles.hudChip, { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primaryBorder }]}
            accessible
            accessibilityLabel={`连续打卡 ${stats.currentStreak} 天`}
          >
            <Ionicons name="flame" size={15} color={COLORS.primaryDark} />
            <Text style={[styles.hudValue, TABULAR_NUMS, { color: COLORS.primaryDark }]}>
              {stats.currentStreak}
            </Text>
          </View>

          <View
            style={[styles.hudChip, { backgroundColor: COLORS.goldSoft, borderColor: COLORS.goldBorder }]}
            accessible
            accessibilityLabel={`总经验 ${stats.totalXp}`}
          >
            <Ionicons name="flash" size={14} color={COLORS.goldDark} />
            <Text style={[styles.hudValue, TABULAR_NUMS, { color: COLORS.goldDark }]}>
              {stats.totalXp}
            </Text>
          </View>

          <View
            style={[styles.hudChip, { backgroundColor: COLORS.blueSoft, borderColor: COLORS.blueBorder }]}
            accessible
            accessibilityLabel={`等级 ${stats.level}`}
          >
            <Ionicons name="ribbon" size={14} color={COLORS.blueDark} />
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
        {/* Pro Max Vibrant & Block-based Obsidian Hero Stage */}
        <View style={[styles.heroBlock, HERO_BLOCK_SHADOW, { borderBottomColor: heroAccent }]}>
          <View style={styles.heroLeft}>
            <View style={styles.heroTagRow}>
              <View style={styles.planPill}>
                <Ionicons name="layers-outline" size={12} color="#CBD5E1" />
                <Text style={styles.planPillText} numberOfLines={1}>
                  {todayLog.isCustomOverride
                    ? '今日自选'
                    : activePlan
                      ? activePlan.name
                      : '自由训练'}
                </Text>
              </View>

              {todayLog.isCustomOverride && activePlan && !isCompleted && (
                <Pressable
                  onPress={resetTodayToPlan}
                  style={({ pressed }) => [styles.resetPill, pressed && { opacity: 0.75 }]}
                  hitSlop={HIT_SLOP_SM}
                  accessibilityRole="button"
                  accessibilityLabel="恢复原计划"
                >
                  <Ionicons name="refresh" size={11} color="#F8FAFC" />
                  <Text style={styles.resetPillText}>复原</Text>
                </Pressable>
              )}
            </View>

            <Text style={styles.heroTitle} numberOfLines={1}>
              {todayLog.title}
            </Text>

            {/* Kinetic Numeric Progress Bar */}
            {!isRest ? (
              <View style={styles.heroProgRow}>
                <View style={styles.heroProgTrack}>
                  <View
                    style={[
                      styles.heroProgFill,
                      {
                        backgroundColor: heroAccent,
                        width: `${Math.max(
                          progress.completedSets > 0 || isCompleted ? 10 : 4,
                          Math.round((isCompleted ? 1 : progress.progressRatio) * 100)
                        )}%`,
                      },
                    ]}
                  />
                </View>

                {isCompleted ? (
                  <View style={styles.heroDonePill}>
                    <Ionicons name="checkmark" size={13} color={COLORS.obsidian} />
                    <Text style={[styles.heroDoneText, TABULAR_NUMS]}>
                      已打卡 · {todayPracticed.practicedExerciseCount}项
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.heroProgNum, TABULAR_NUMS]} numberOfLines={1}>
                    {progress.completedSets}/{progress.totalSets}
                  </Text>
                )}
              </View>
            ) : (
              <View style={styles.restStatusBadge}>
                <Ionicons name="moon" size={13} color="#CBD5E1" />
                <Text style={styles.restStatusText}>休息恢复中</Text>
              </View>
            )}
          </View>

          <View style={styles.mascotSlot}>
            <SparkyMascot mood={sparkyMood} size={78} onVibrantBg />
          </View>
        </View>

        {/* 3 WCAG-AA High-Contrast Tactile Action Pills */}
        <View style={styles.actionPillsRow}>
          <Pressable
            onPress={() => setSwapOpen(true)}
            style={({ pressed }) => [
              styles.pillBtn,
              styles.pillBlue,
              pressed && styles.pressedFade,
            ]}
            accessibilityRole="button"
            accessibilityLabel="换一套训练"
          >
            <Ionicons name="swap-horizontal" size={ICON_SIZE.sm} color={COLORS.white} />
            <Text style={styles.pillWhiteText}>换一套</Text>
          </Pressable>

          <Pressable
            onPress={openAddPicker}
            style={({ pressed }) => [
              styles.pillBtn,
              styles.pillPurple,
              pressed && styles.pressedFade,
            ]}
            accessibilityRole="button"
            accessibilityLabel={isCompleted ? '添加今日已练项目' : '添加动作'}
          >
            <Ionicons name="add-circle" size={ICON_SIZE.sm} color={COLORS.white} />
            <Text style={styles.pillWhiteText}>{isCompleted ? '记已练' : '加动作'}</Text>
          </Pressable>

          {isCompleted ? (
            <Pressable
              onPress={openHistoryTimeline}
              style={({ pressed }) => [
                styles.pillBtn,
                styles.pillLight,
                pressed && styles.pressedFade,
              ]}
              accessibilityRole="button"
              accessibilityLabel="查看训练历史记录"
            >
              <Ionicons name="time-outline" size={ICON_SIZE.sm} color={COLORS.inkStrong} />
              <Text style={styles.pillDarkText}>查历史</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => setTodayRestDay(!isRest)}
              style={({ pressed }) => [
                styles.pillBtn,
                isRest ? styles.pillGreen : styles.pillLight,
                pressed && styles.pressedFade,
              ]}
              accessibilityRole="button"
              accessibilityLabel={isRest ? '切换为训练日' : '设为今日休息日'}
            >
              <Ionicons
                name={isRest ? 'flash' : 'moon-outline'}
                size={ICON_SIZE.sm}
                color={isRest ? COLORS.obsidian : COLORS.inkStrong}
              />
              <Text style={styles.pillDarkText}>{isRest ? '去训练' : '休息日'}</Text>
            </Pressable>
          )}
        </View>

        {/* Dedicated Today Practiced Projects Board (Check-in First + Auto Archive) */}
        {(!isRest || isCompleted || todayPracticed.practicedExerciseCount > 0) && (
          <TodayPracticedCard
            summary={todayPracticed}
            isCheckedIn={isCompleted}
            hasPlannedItems={todayLog.exercises.length > 0}
            photos={todayLog.photos}
            photoUriMap={photoUriMap}
            streak={stats.currentStreak}
            onCapturePhoto={handleCapturePhoto}
            onPressPhoto={(photo) => {
              const found = photoGallery.find((item) => item.photo.id === photo.id);
              setActivePhoto(
                found ?? {
                  photo,
                  date: todayDate,
                  workoutTitle: todayLog.title,
                  practicedCount: todayPracticed.practicedExerciseCount,
                  completedSets: todayPracticed.completedSets,
                  streakAtDate: stats.currentStreak,
                }
              );
            }}
            onAddPracticed={openPracticedPicker}
            onQuickCheckIn={() => completeTodayCheckIn()}
            onRequestUndoCheckIn={() => setUndoDialogOpen(true)}
            onOpenHistory={openHistoryTimeline}
            onRemoveExercise={removeExerciseFromToday}
          />
        )}

        {/* Daily Quests 3-Card Strip (Zero Emojis, Crisp Vector Icons) */}
        {!isRest && (
          <View style={styles.questsSection}>
            <View style={styles.sectionHeadRow}>
              <View style={styles.sectionTitleGroup}>
                <View style={styles.sectionIconDot}>
                  <Ionicons name="flash" size={13} color={COLORS.primaryDark} />
                </View>
                <Text style={styles.sectionTitle}>今日任务</Text>
              </View>

              <View style={styles.questCountChip}>
                <Text style={[styles.questCountText, TABULAR_NUMS]}>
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
                          styles.questIconBox,
                          q.completed && styles.questIconBoxDone,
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

        {/* Workout Section Header */}
        {!isRest && todayLog.exercises.length > 0 && (
          <View style={styles.sectionHeadRow}>
            <View style={styles.sectionTitleGroup}>
              <View style={[styles.sectionIconDot, { backgroundColor: COLORS.blueSoft }]}>
                <Ionicons name="barbell" size={13} color={COLORS.blueDark} />
              </View>
              <Text style={styles.sectionTitle}>
                {isCompleted ? '今日训练明细' : '训练清单'}
              </Text>
            </View>
            <Text style={[styles.volumeSummary, TABULAR_NUMS]}>
              {progress.totalVolumeKg > 0
                ? `${Math.round(progress.totalVolumeKg)} KG`
                : `已练 ${todayPracticed.practicedExerciseCount}/${todayLog.exercises.length} 项`}
            </Text>
          </View>
        )}

        {/* Rest / Empty / Active Workout Cards */}
        {isRest ? (
          <View style={styles.emptyCard}>
            <SparkyMascot mood="rest" size={88} />
            <Text style={styles.emptyTitle}>今日休息恢复</Text>
            <View style={styles.emptyBtnRow}>
              <Pressable
                onPress={() => setSwapOpen(true)}
                style={({ pressed }) => [styles.outlineBtn, pressed && styles.pressedFade]}
                accessibilityRole="button"
                accessibilityLabel="换模板"
              >
                <Text style={styles.outlineBtnText}>换模板</Text>
              </Pressable>
              <Pressable
                onPress={openPracticedPicker}
                style={({ pressed }) => [styles.solidBlueBtn, pressed && styles.pressedFade]}
                accessibilityRole="button"
                accessibilityLabel="添加已练项目"
              >
                <Text style={styles.solidWhiteText}>添加项目</Text>
              </Pressable>
            </View>
          </View>
        ) : todayLog.exercises.length === 0 ? (
          isCompleted ? null : (
            <View style={styles.emptyCard}>
              <SparkyMascot mood="ready" size={88} />
              <Text style={styles.emptyTitle}>选择今日动作</Text>
              <View style={styles.emptyBtnRow}>
                <Pressable
                  onPress={() => setSwapOpen(true)}
                  style={({ pressed }) => [styles.outlineBtn, pressed && styles.pressedFade]}
                  accessibilityRole="button"
                  accessibilityLabel="选模板"
                >
                  <Text style={styles.outlineBtnText}>选模板</Text>
                </Pressable>
                <Pressable
                  onPress={openAddPicker}
                  style={({ pressed }) => [styles.solidBlueBtn, pressed && styles.pressedFade]}
                  accessibilityRole="button"
                  accessibilityLabel="挑选动作"
                >
                  <Text style={styles.solidWhiteText}>挑选动作</Text>
                </Pressable>
              </View>
            </View>
          )
        ) : (
          <View>
            {todayLog.exercises.map((exLog) => {
              const exMeta = exerciseMetaMap.get(exLog.exerciseId);
              return (
              <ExerciseCard
                key={exLog.id}
                exerciseLog={exLog}
                exerciseMeta={exMeta}
                memory={getExerciseMemory(data.logs, exLog.exerciseId, todayDate)}
                onToggleSet={(setId) => toggleSetCompleted(exLog.id, setId)}
                onToggleExerciseComplete={() => toggleExerciseCompleted(exLog.id)}
                onOpenGuide={
                  exMeta
                    ? () => setGuideModal(getExerciseGuide(exMeta, data.exercises))
                    : undefined
                }
                onUpdateSet={(setId, patch) => updateSetValue(exLog.id, setId, patch)}
                onAddSet={() => addSetToExercise(exLog.id)}
                onRemoveSet={(setId) => removeSetFromExercise(exLog.id, setId)}
                onRemoveExercise={() => removeExerciseFromToday(exLog.id)}
              />
              );
            })}

            <Pressable
              onPress={openAddPicker}
              style={({ pressed }) => [styles.addMoreCard, pressed && styles.pressedFade]}
              accessibilityRole="button"
              accessibilityLabel={isCompleted ? '继续添加已练项目' : '继续添加动作'}
            >
              <Ionicons name="add-circle-outline" size={18} color={COLORS.blueDark} />
              <Text style={styles.addMoreText}>
                {isCompleted ? '继续添加已练项目' : '添加动作'}
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      {/* Pro Max AAA High-Contrast Floating CTA */}
      <View style={styles.bottomDock} pointerEvents="box-none">
        {isCompleted ? (
          <View style={styles.dockSplitRow}>
            <Pressable
              onPress={openPracticedPicker}
              style={({ pressed }) => [
                styles.ctaBtn,
                styles.ctaGreen,
                { flex: 1 },
                pressed && styles.pressedFade,
              ]}
              accessibilityRole="button"
              accessibilityLabel="添加今天做过的项目"
            >
              <Ionicons name="add-circle" size={21} color={COLORS.obsidian} />
              <Text style={styles.ctaText}>添加已练项目</Text>
              <View style={styles.ctaBadge}>
                <Text style={[styles.ctaBadgeText, TABULAR_NUMS]}>
                  {todayPracticed.practicedExerciseCount} 项
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => completeTodayCheckIn()}
              style={({ pressed }) => [
                styles.ctaReportBtn,
                pressed && styles.pressedFade,
              ]}
              accessibilityRole="button"
              accessibilityLabel="查看今日打卡战报"
            >
              <Ionicons name="trophy" size={18} color={COLORS.gold} />
              <Text style={styles.ctaReportText}>战报</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={() => completeTodayCheckIn()}
            style={({ pressed }) => [
              styles.ctaBtn,
              allSetsDone ? styles.ctaGreen : styles.ctaOrange,
              pressed && styles.pressedFade,
            ]}
            accessibilityRole="button"
            accessibilityLabel={
              todayPracticed.practicedExerciseCount > 0 ? '完成今日打卡' : '今日先打卡'
            }
          >
            <Ionicons name="flame" size={22} color={COLORS.obsidian} />
            <Text style={styles.ctaText}>
              {todayPracticed.practicedExerciseCount > 0 ? '完成今日打卡' : '今日先打卡'}
            </Text>
            <View style={styles.ctaBadge}>
              <Text style={[styles.ctaBadgeText, TABULAR_NUMS]}>
                {todayPracticed.practicedExerciseCount > 0
                  ? `已练 ${todayPracticed.practicedExerciseCount} 项`
                  : '打卡后可添项'}
              </Text>
            </View>
          </Pressable>
        )}
      </View>

      {/* Modals */}
      <CheckInModal
        celebration={lastCelebration}
        onClose={dismissCelebration}
        onAddPracticedExercises={openPracticedPicker}
        onCapturePhoto={handleCapturePhoto}
      />

      <ExercisePickerModal
        visible={pickerOpen}
        exercises={data.exercises}
        favoriteIds={favoriteExerciseIds}
        recentExercises={recentExercises}
        onToggleFavorite={toggleFavoriteExercise}
        title={pickerMode === 'practiced' || isCompleted ? '添加今日已练项目' : '挑选动作'}
        subtitle={
          pickerMode === 'practiced' || isCompleted
            ? '勾选今天已经练过的项目，确认后自动标记为已完成并保存到今日记录'
            : undefined
        }
        confirmLabel={pickerMode === 'practiced' || isCompleted ? '记入今日已练' : '加入今日'}
        onConfirm={(ids) => {
          if (pickerMode === 'practiced' || isCompleted) {
            addPracticedExercisesToToday(ids);
          } else {
            addExercisesToToday(ids);
          }
        }}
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
          if (pickerMode === 'practiced' || isCompleted) {
            addPracticedExercisesToToday([created.id]);
          } else {
            addExercisesToToday([created.id]);
          }
        }}
        onClose={() => setNewExerciseOpen(false)}
      />

      <ConfirmDialogModal
        visible={undoDialogOpen}
        icon="arrow-undo-circle"
        iconTone="danger"
        title="撤销今日打卡？"
        message="如果只是误触了打卡，可以选择仅撤销打卡状态保留已填项目，或直接清空今天全部记录（5 秒内仍可一键恢复）。"
        actions={[
          {
            label: '仅撤销打卡状态（保留已练项目）',
            sublabel: '回到未打卡进行中状态，稍后可重新打卡',
            tone: 'neutral',
            icon: 'arrow-undo-outline',
            onPress: () => undoTodayCheckIn('keep_items'),
          },
          {
            label: '清空今日全部记录',
            sublabel: '删除今日打卡与所有已添加项目，重置为原计划',
            tone: 'danger',
            icon: 'trash-outline',
            onPress: () => undoTodayCheckIn('clear_all'),
          },
        ]}
        onClose={() => setUndoDialogOpen(false)}
      />

      <ExerciseDetailModal
        visible={Boolean(guideModal)}
        guide={guideModal}
        isFavorite={
          guideModal ? favoriteExerciseIds.includes(guideModal.exercise.id) : false
        }
        onToggleFavorite={toggleFavoriteExercise}
        onSelectAlternative={(alt) => setGuideModal(getExerciseGuide(alt, data.exercises))}
        onAddPracticed={(exerciseId) => addPracticedExercisesToToday([exerciseId])}
        onClose={() => setGuideModal(null)}
      />

      <PhotoLightboxModal
        visible={Boolean(activePhoto)}
        item={
          activePhoto
            ? photoGallery.find((i) => i.photo.id === activePhoto.photo.id) ?? activePhoto
            : null
        }
        uri={activePhoto ? photoUriMap[activePhoto.photo.id] : undefined}
        onToggleWatermark={togglePhotoWatermark}
        onDeletePhoto={(date, photoId) => {
          removePhotoFromDate(date, photoId);
          setActivePhoto(null);
        }}
        onClose={() => setActivePhoto(null)}
      />

      <ConfirmDialogModal
        visible={Boolean(photoErrorMsg)}
        icon="camera"
        iconTone="info"
        title="拍照提示"
        message={photoErrorMsg ?? ''}
        actions={[]}
        cancelLabel="知道了"
        onClose={() => setPhotoErrorMsg(null)}
      />

      <UndoToast
        snapshot={undoSnapshot}
        onUndo={restoreLastUndo}
        onDismiss={dismissUndo}
        bottomOffset={74}
      />
    </SafeAreaView>
  );
}

const ctaElevation: ViewStyle =
  Platform.OS === 'web'
    ? ({
        boxShadow: '0 10px 24px rgba(15, 23, 42, 0.16)',
      } as ViewStyle)
    : {
        shadowColor: '#0F172A',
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
  },
  hudBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.border,
  },
  hudLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hudChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1.2,
  },
  hudValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  hudDate: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 96,
  },
  heroBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.obsidian,
    borderRadius: 24,
    borderBottomWidth: 5,
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  heroLeft: {
    flex: 1,
    minWidth: 0,
  },
  mascotSlot: {
    width: 78,
    height: 78,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  planPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.obsidianLight,
    borderWidth: 1,
    borderColor: COLORS.obsidianBorder,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    maxWidth: 170,
  },
  planPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  resetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.obsidianBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  resetPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#F8FAFC',
  },
  heroTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: COLORS.white,
    letterSpacing: 0.1,
  },
  heroProgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  heroProgTrack: {
    flex: 1,
    minWidth: 48,
    height: 10,
    borderRadius: 999,
    backgroundColor: COLORS.obsidianLight,
    overflow: 'hidden',
  },
  heroProgFill: {
    height: '100%',
    borderRadius: 999,
  },
  heroProgNum: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
    flexShrink: 0,
  },
  heroDonePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.duoGreen,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    flexShrink: 0,
  },
  heroDoneText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.obsidian,
  },
  restStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  restStatusText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#CBD5E1',
  },
  actionPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  pillBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    borderRadius: 14,
    borderBottomWidth: 3.5,
  },
  pillBlue: {
    backgroundColor: COLORS.blueDark,
    borderBottomColor: '#075985',
  },
  pillPurple: {
    backgroundColor: COLORS.purple,
    borderBottomColor: COLORS.purpleDark,
  },
  pillGreen: {
    backgroundColor: COLORS.duoGreen,
    borderBottomColor: COLORS.duoGreenDark,
  },
  pillLight: {
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    borderBottomWidth: 3.5,
    borderBottomColor: '#94A3B8',
  },
  pillWhiteText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.white,
  },
  pillDarkText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  pressedFade: {
    opacity: 0.84,
  },
  questsSection: {
    marginBottom: 16,
  },
  sectionHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sectionIconDot: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  questCountChip: {
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 999,
  },
  questCountText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.goldDark,
  },
  volumeSummary: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  questsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  questCard: {
    ...DUO_CARD,
    flex: 1,
    borderRadius: 16,
    padding: 11,
  },
  questCardDone: {
    borderColor: COLORS.duoGreenBorder,
    borderBottomColor: COLORS.duoGreenDark,
    backgroundColor: '#F7FEF9',
  },
  questTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 7,
  },
  questIconBox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: COLORS.goldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questIconBoxDone: {
    backgroundColor: COLORS.duoGreenDark,
  },
  questXp: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.goldDark,
  },
  questTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkStrong,
    marginBottom: 7,
  },
  questTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceMuted,
    overflow: 'hidden',
    marginBottom: 4,
  },
  questFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.primary,
  },
  questFillDone: {
    backgroundColor: COLORS.duoGreenDark,
  },
  questFrac: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    textAlign: 'right',
  },
  emptyCard: {
    ...DUO_CARD,
    padding: 24,
    alignItems: 'center',
    gap: 14,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  emptyBtnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  outlineBtn: {
    flex: 1,
    minHeight: 44,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    borderBottomWidth: 3.5,
  },
  outlineBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  solidBlueBtn: {
    flex: 1,
    minHeight: 44,
    backgroundColor: COLORS.blueDark,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 3.5,
    borderBottomColor: '#075985',
  },
  solidWhiteText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },
  addMoreCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.blueBorder,
    backgroundColor: COLORS.blueSoft,
  },
  addMoreText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.blueDark,
  },
  bottomDock: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 12,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 52,
    borderRadius: 18,
    paddingHorizontal: 18,
    borderBottomWidth: 4,
    ...ctaElevation,
  },
  ctaOrange: {
    backgroundColor: COLORS.primary,
    borderBottomColor: COLORS.primaryDark,
  },
  ctaGreen: {
    backgroundColor: COLORS.duoGreen,
    borderBottomColor: COLORS.duoGreenDark,
  },
  ctaText: {
    color: COLORS.obsidian,
    fontSize: 16,
    fontWeight: '700',
  },
  ctaBadge: {
    backgroundColor: 'rgba(15, 23, 42, 0.14)',
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 999,
  },
  ctaBadgeText: {
    color: COLORS.obsidian,
    fontSize: 13,
    fontWeight: '700',
  },
  dockSplitRow: {
    flexDirection: 'row',
    gap: 8,
  },
  ctaReportBtn: {
    minHeight: 52,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.obsidian,
    borderRadius: 18,
    borderBottomWidth: 4,
    borderBottomColor: '#020617',
    ...ctaElevation,
  },
  ctaReportText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
