import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ConfirmDialogModal } from '../../src/components/ConfirmDialogModal';
import { HistoryTimelineView } from '../../src/components/HistoryTimelineView';
import { PhotoLightboxModal } from '../../src/components/PhotoLightboxModal';
import { PhotoWatermarkView } from '../../src/components/PhotoWatermarkView';
import { UndoToast } from '../../src/components/UndoToast';
import type { PhotoGalleryItem } from '../../src/types/fitness';
import {
  formatDurationLabel,
  formatFriendlyDate,
  getMonthCalendarGrid,
  parseLocalDate,
} from '../../src/domain/dateUtils';
import { buildWorkoutHistoryEntry } from '../../src/domain/workoutHistory';
import { useFitness } from '../../src/store/FitnessContext';
import {
  CATEGORY_MAP,
  COLORS,
  DUO_CARD,
  HIT_SLOP_SM,
  TABULAR_NUMS,
} from '../../src/theme/tokens';

const WEEK_HEADERS = ['一', '二', '三', '四', '五', '六', '日'];

export default function CalendarScreen() {
  const {
    data,
    todayDate,
    stats,
    historyEntries,
    archivedHistoryEntries,
    photoUriMap,
    photoGallery,
    undoSnapshot,
    deleteHistoryLog,
    removeExerciseFromHistoryLog,
    removePhotoFromDate,
    togglePhotoWatermark,
    restoreLastUndo,
    dismissUndo,
  } = useFitness();
  const router = useRouter();
  const params = useLocalSearchParams<{ view?: string }>();
  const todayObj = useMemo(() => parseLocalDate(todayDate), [todayDate]);

  const [viewMode, setViewMode] = useState<'history' | 'calendar'>(
    params.view === 'calendar' ? 'calendar' : 'history'
  );
  const [viewYear, setViewYear] = useState(todayObj.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayObj.getMonth() + 1);
  const [selectedDate, setSelectedDate] = useState(todayDate);
  const [confirmDeleteDate, setConfirmDeleteDate] = useState<string | null>(null);
  const [activePhoto, setActivePhoto] = useState<PhotoGalleryItem | null>(null);

  const selectedDayPhotos = useMemo(
    () => photoGallery.filter((item) => item.date === selectedDate),
    [photoGallery, selectedDate]
  );

  useEffect(() => {
    if (params.view === 'history' || params.view === 'calendar') {
      setViewMode(params.view);
    }
  }, [params.view]);

  const grid = useMemo(
    () => getMonthCalendarGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const monthPrefix = `${viewYear}-${String(viewMonth).padStart(2, '0')}`;
  const monthCheckInCount = useMemo(
    () =>
      Object.values(data.logs).filter(
        (l) => l.status === 'completed' && l.date.startsWith(monthPrefix)
      ).length,
    [data.logs, monthPrefix]
  );

  const selectedLog = data.logs[selectedDate];
  const selectedEntry = useMemo(
    () => (selectedLog ? buildWorkoutHistoryEntry(selectedLog, todayDate) : null),
    [selectedLog, todayDate]
  );

  const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(todayObj.getFullYear());
    setViewMonth(todayObj.getMonth() + 1);
    setSelectedDate(todayDate);
  };

  const hasSelectedWorkoutRecord = Boolean(
    selectedEntry &&
      (selectedEntry.status === 'completed' || selectedEntry.practicedExerciseCount > 0)
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>训练记录</Text>
        <View
          style={[
            styles.monthPill,
            viewMode === 'history' && styles.monthPillArchive,
          ]}
        >
          <Ionicons
            name={viewMode === 'history' ? 'archive' : 'flame'}
            size={14}
            color={viewMode === 'history' ? COLORS.duoGreenDark : COLORS.primaryDark}
          />
          <Text
            style={[
              styles.monthPillText,
              TABULAR_NUMS,
              viewMode === 'history' && { color: COLORS.duoGreenDark },
            ]}
          >
            {viewMode === 'history'
              ? `往日归档 ${archivedHistoryEntries.length} 天`
              : `本月 ${monthCheckInCount} 天`}
          </Text>
        </View>
      </View>

      {/* Tactile 2-Way Segmented Switcher: History Timeline vs Flame Calendar */}
      <View style={styles.segmentWrap}>
        <Pressable
          onPress={() => setViewMode('history')}
          style={[styles.segmentBtn, viewMode === 'history' && styles.segmentBtnActive]}
          accessibilityRole="tab"
          accessibilityLabel="训练历史记录"
          accessibilityState={{ selected: viewMode === 'history' }}
        >
          <Ionicons
            name="time"
            size={15}
            color={viewMode === 'history' ? COLORS.white : COLORS.inkSecondary}
          />
          <Text
            style={[styles.segmentText, viewMode === 'history' && styles.segmentTextActive]}
          >
            历史记录
          </Text>
          <View
            style={[
              styles.segmentCount,
              viewMode === 'history' && styles.segmentCountActive,
            ]}
          >
            <Text
              style={[
                styles.segmentCountText,
                TABULAR_NUMS,
                viewMode === 'history' && styles.segmentCountTextActive,
              ]}
            >
              {historyEntries.length}
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={() => setViewMode('calendar')}
          style={[styles.segmentBtn, viewMode === 'calendar' && styles.segmentBtnActive]}
          accessibilityRole="tab"
          accessibilityLabel="打卡月历"
          accessibilityState={{ selected: viewMode === 'calendar' }}
        >
          <Ionicons
            name="calendar"
            size={15}
            color={viewMode === 'calendar' ? COLORS.white : COLORS.inkSecondary}
          />
          <Text
            style={[styles.segmentText, viewMode === 'calendar' && styles.segmentTextActive]}
          >
            打卡月历
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* 3 Pro Max KPI Stat Blocks */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { borderBottomColor: COLORS.blueDark }]}>
            <View style={[styles.statIconWrap, { backgroundColor: COLORS.blueSoft }]}>
              <Ionicons name="calendar" size={17} color={COLORS.blueDark} />
            </View>
            <Text style={[styles.statNum, TABULAR_NUMS]}>{stats.totalCheckInDays}</Text>
            <Text style={styles.statTag}>累计打卡</Text>
          </View>

          <View style={[styles.statCard, { borderBottomColor: COLORS.primary }]}>
            <View style={[styles.statIconWrap, { backgroundColor: COLORS.primarySoft }]}>
              <Ionicons name="flame" size={17} color={COLORS.primaryDark} />
            </View>
            <Text style={[styles.statNum, TABULAR_NUMS, { color: COLORS.primaryDark }]}>
              {stats.currentStreak}
            </Text>
            <Text style={styles.statTag}>当前连击</Text>
          </View>

          <View style={[styles.statCard, { borderBottomColor: COLORS.gold }]}>
            <View style={[styles.statIconWrap, { backgroundColor: COLORS.goldSoft }]}>
              <Ionicons name="trophy" size={17} color={COLORS.goldDark} />
            </View>
            <Text style={[styles.statNum, TABULAR_NUMS, { color: COLORS.goldDark }]}>
              {stats.longestStreak}
            </Text>
            <Text style={styles.statTag}>最长连击</Text>
          </View>
        </View>

        {viewMode === 'history' ? (
          <HistoryTimelineView
            logs={data.logs}
            todayDate={todayDate}
            photoUriMap={photoUriMap}
            photoGallery={photoGallery}
            onPressPhoto={setActivePhoto}
            onGoToToday={() => router.push('/(tabs)')}
            onDeleteDay={deleteHistoryLog}
            onDeleteDayExercise={removeExerciseFromHistoryLog}
          />
        ) : (
          <>
            {/* Calendar Card */}
            <View style={styles.calendarCard}>
              <View style={styles.calNavRow}>
                <Pressable
                  onPress={goPrevMonth}
                  style={({ pressed }) => [styles.navBtn, pressed && { opacity: 0.72 }]}
                  hitSlop={HIT_SLOP_SM}
                  accessibilityRole="button"
                  accessibilityLabel="上个月"
                >
                  <Ionicons name="chevron-back" size={18} color={COLORS.inkStrong} />
                </Pressable>
                <Text style={[styles.calTitle, TABULAR_NUMS]}>
                  {viewYear} 年 {viewMonth} 月
                </Text>
                <View style={styles.navRight}>
                  <Pressable
                    onPress={goToday}
                    style={({ pressed }) => [styles.todayBtn, pressed && { opacity: 0.75 }]}
                    hitSlop={HIT_SLOP_SM}
                    accessibilityRole="button"
                    accessibilityLabel="回到今天"
                  >
                    <Text style={styles.todayBtnText}>今</Text>
                  </Pressable>
                  <Pressable
                    onPress={goNextMonth}
                    style={({ pressed }) => [styles.navBtn, pressed && { opacity: 0.72 }]}
                    hitSlop={HIT_SLOP_SM}
                    accessibilityRole="button"
                    accessibilityLabel="下个月"
                  >
                    <Ionicons name="chevron-forward" size={18} color={COLORS.inkStrong} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.weekRow}>
                {WEEK_HEADERS.map((w) => (
                  <Text key={w} style={styles.weekText}>
                    {w}
                  </Text>
                ))}
              </View>

              <View style={styles.gridWrap}>
                {grid.map((cell, idx) => {
                  if (!cell.dateStr || !cell.dayNumber) {
                    return <View key={`b_${idx}`} style={styles.dayCell} />;
                  }

                  const log = data.logs[cell.dateStr];
                  const isChecked = log?.status === 'completed';
                  const hasPracticed =
                    !isChecked &&
                    Boolean(log?.exercises.some((ex) => ex.sets.some((s) => s.completed)));
                  const isRest = log?.status === 'rest';
                  const isToday = cell.dateStr === todayDate;
                  const isSelected = cell.dateStr === selectedDate;

                  return (
                    <Pressable
                      key={cell.dateStr}
                      onPress={() => setSelectedDate(cell.dateStr!)}
                      style={styles.dayCell}
                      accessibilityRole="button"
                      accessibilityLabel={`${cell.dateStr}，${
                        isChecked
                          ? '已打卡'
                          : hasPracticed
                            ? '有训练记录'
                            : isRest
                              ? '休息日'
                              : '未打卡'
                      }`}
                      accessibilityState={{ selected: isSelected }}
                    >
                      <View
                        style={[
                          styles.dayTile,
                          isChecked && styles.dayTileChecked,
                          hasPracticed && styles.dayTilePracticed,
                          isRest && !isChecked && styles.dayTileRest,
                          isToday && !isChecked && styles.dayTileToday,
                          isSelected && styles.dayTileSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.dayNum,
                            TABULAR_NUMS,
                            isChecked && styles.dayNumChecked,
                            isToday && !isChecked && styles.dayNumToday,
                          ]}
                        >
                          {cell.dayNumber}
                        </Text>
                        {isChecked && <Ionicons name="flame" size={10} color={COLORS.obsidian} />}
                        {hasPracticed && <View style={styles.practicedDot} />}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Selected Day Detail Card */}
            <View style={styles.detailCard}>
              <View style={styles.detailTop}>
                <View style={styles.detailDateGroup}>
                  <Text style={styles.detailDate}>{formatFriendlyDate(selectedDate)}</Text>
                  {selectedEntry && hasSelectedWorkoutRecord && (
                    <View
                      style={[
                        styles.archiveChip,
                        selectedEntry.isArchived ? styles.archiveChipSaved : styles.archiveChipToday,
                      ]}
                    >
                      <Ionicons
                        name={selectedEntry.isArchived ? 'archive-outline' : 'create-outline'}
                        size={11}
                        color={
                          selectedEntry.isArchived ? COLORS.duoGreenDark : COLORS.primaryDark
                        }
                      />
                      <Text
                        style={[
                          styles.archiveChipText,
                          {
                            color: selectedEntry.isArchived
                              ? COLORS.duoGreenDark
                              : COLORS.primaryDark,
                          },
                        ]}
                      >
                        {selectedEntry.isArchived ? '已归档保存' : '今日可补充'}
                      </Text>
                    </View>
                  )}
                </View>

                <View
                  style={[
                    styles.statusChip,
                    selectedLog?.status === 'completed'
                      ? styles.chipDone
                      : selectedLog?.status === 'rest'
                        ? styles.chipRest
                        : styles.chipNone,
                  ]}
                >
                  <Ionicons
                    name={
                      selectedLog?.status === 'completed'
                        ? 'checkmark-circle'
                        : selectedLog?.status === 'rest'
                          ? 'moon'
                          : 'ellipse-outline'
                    }
                    size={13}
                    color={
                      selectedLog?.status === 'completed'
                        ? COLORS.duoGreenDark
                        : COLORS.inkSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.statusChipText,
                      selectedLog?.status === 'completed'
                        ? { color: COLORS.duoGreenDark }
                        : { color: COLORS.inkSecondary },
                    ]}
                  >
                    {selectedLog?.status === 'completed'
                      ? '已打卡'
                      : selectedLog?.status === 'rest'
                        ? '休息日'
                        : hasSelectedWorkoutRecord
                          ? '有记录'
                          : '未打卡'}
                  </Text>
                </View>
              </View>

              {selectedEntry && hasSelectedWorkoutRecord ? (
                <>
                  <Text style={styles.detailTitle}>{selectedEntry.title}</Text>
                  <View style={styles.kpiRow}>
                    <View style={styles.kpiPill}>
                      <Ionicons name="list" size={13} color={COLORS.purple} />
                      <Text style={[styles.kpiText, TABULAR_NUMS]}>
                        {selectedEntry.practicedExerciseCount} 项已练
                      </Text>
                    </View>
                    <View style={styles.kpiPill}>
                      <Ionicons name="checkmark-done" size={13} color={COLORS.duoGreenDark} />
                      <Text style={[styles.kpiText, TABULAR_NUMS]}>
                        {selectedEntry.completedSets} 组
                      </Text>
                    </View>
                    {selectedEntry.totalVolumeKg > 0 && (
                      <View style={styles.kpiPill}>
                        <Ionicons name="barbell" size={13} color={COLORS.primaryDark} />
                        <Text style={[styles.kpiText, TABULAR_NUMS]}>
                          {Math.round(selectedEntry.totalVolumeKg)} KG
                        </Text>
                      </View>
                    )}
                    {selectedEntry.totalDurationSec > 0 && (
                      <View style={styles.kpiPill}>
                        <Ionicons name="time" size={13} color={COLORS.blueDark} />
                        <Text style={[styles.kpiText, TABULAR_NUMS]}>
                          {formatDurationLabel(selectedEntry.totalDurationSec)}
                        </Text>
                      </View>
                    )}
                  </View>

                  {selectedEntry.practicedExercises.length > 0 ? (
                    <View style={styles.exList}>
                      {selectedEntry.practicedExercises.map((ex) => {
                        const cat = CATEGORY_MAP[ex.category];
                        const doneSets = ex.sets.filter((s) => s.completed);
                        return (
                          <View key={ex.exerciseLogId} style={styles.exCard}>
                            <View style={styles.exHead}>
                              <View style={styles.exNameGroup}>
                                <Ionicons name={cat.iconName} size={13} color={cat.darkColor} />
                                <Text style={styles.exName}>{ex.exerciseName}</Text>
                              </View>
                              <Text style={[styles.exCount, TABULAR_NUMS]}>
                                {ex.completedSets} 组
                              </Text>
                            </View>
                            <View style={styles.setChips}>
                              {doneSets.map((s) => (
                                <View key={s.id} style={[styles.setPill, styles.setPillDone]}>
                                  <Text
                                    style={[
                                      styles.setPillText,
                                      TABULAR_NUMS,
                                      styles.setPillTextDone,
                                    ]}
                                  >
                                    {ex.metricType === 'duration'
                                      ? formatDurationLabel(s.durationSec ?? 0)
                                      : `${s.weightKg ?? 0}×${s.reps ?? 0}`}
                                  </Text>
                                </View>
                              ))}
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  ) : (
                    <View style={styles.emptyRow}>
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={16}
                        color={COLORS.inkSecondary}
                      />
                      <Text style={styles.emptyText}>
                        {selectedEntry.isToday
                          ? '今日已打卡，还没添加具体练过的项目'
                          : '当日已打卡，未补充具体项目'}
                      </Text>
                    </View>
                  )}

                  {selectedDayPhotos.length > 0 && (
                    <View style={styles.selectedPhotosBlock}>
                      <View style={styles.selectedPhotosHead}>
                        <Ionicons name="camera" size={13} color={COLORS.blueDark} />
                        <Text style={styles.selectedPhotosTitle}>
                          当日打卡照（{selectedDayPhotos.length}）
                        </Text>
                      </View>
                      <View style={styles.selectedPhotosRow}>
                        {selectedDayPhotos.map((item) => (
                          <Pressable
                            key={item.photo.id}
                            onPress={() => setActivePhoto(item)}
                            style={({ pressed }) => [
                              styles.selectedPhotoThumb,
                              pressed && { opacity: 0.84 },
                            ]}
                            accessibilityRole="button"
                            accessibilityLabel={`查看 ${item.date} 打卡照`}
                          >
                            <PhotoWatermarkView
                              uri={photoUriMap[item.photo.id]}
                              date={item.date}
                              workoutTitle={item.workoutTitle}
                              practicedCount={item.practicedCount}
                              completedSets={item.completedSets}
                              streak={item.streakAtDate}
                              showWatermark={item.photo.showWatermark}
                              aspectRatio={1}
                              compact
                            />
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  )}

                  {selectedDate === todayDate ? (
                    <View style={styles.detailFooterRow}>
                      <Pressable
                        onPress={() => router.push('/(tabs)')}
                        style={({ pressed }) => [styles.goBtn, { flex: 1, marginTop: 0 }, pressed && { opacity: 0.84 }]}
                        accessibilityRole="button"
                        accessibilityLabel="前往今日继续添加已练项目"
                      >
                        <Text style={styles.goBtnText}>去今日继续添加已练项目</Text>
                        <Ionicons name="arrow-forward" size={16} color={COLORS.obsidian} />
                      </Pressable>
                      <Pressable
                        onPress={() => setConfirmDeleteDate(selectedDate)}
                        style={({ pressed }) => [styles.delRecordBtn, pressed && { opacity: 0.78 }]}
                        accessibilityRole="button"
                        accessibilityLabel="删除今日打卡记录"
                      >
                        <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable
                      onPress={() => setConfirmDeleteDate(selectedDate)}
                      style={({ pressed }) => [styles.delDayFullBtn, pressed && { opacity: 0.78 }]}
                      accessibilityRole="button"
                      accessibilityLabel={`删除 ${selectedDate} 的训练记录`}
                    >
                      <Ionicons name="trash-outline" size={15} color={COLORS.danger} />
                      <Text style={styles.delDayFullText}>删除当日打卡记录</Text>
                    </Pressable>
                  )}
                </>
              ) : selectedDate === todayDate && selectedLog?.status !== 'rest' ? (
                <Pressable
                  onPress={() => router.push('/(tabs)')}
                  style={({ pressed }) => [styles.goBtn, pressed && { opacity: 0.84 }]}
                  accessibilityRole="button"
                  accessibilityLabel="前往今日页面打卡"
                >
                  <Text style={styles.goBtnText}>去今日打卡</Text>
                  <Ionicons name="arrow-forward" size={16} color={COLORS.obsidian} />
                </Pressable>
              ) : (
                <View style={styles.emptyRow}>
                  <Ionicons
                    name={selectedLog?.status === 'rest' ? 'moon-outline' : 'calendar-clear-outline'}
                    size={16}
                    color={COLORS.inkSecondary}
                  />
                  <Text style={styles.emptyText}>
                    {selectedLog?.status === 'rest' ? '休息充电日' : '当日暂无记录'}
                  </Text>
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>

      <ConfirmDialogModal
        visible={Boolean(confirmDeleteDate)}
        icon="trash"
        iconTone="danger"
        title="删除当日打卡记录？"
        message={
          confirmDeleteDate
            ? `确定删除 ${formatFriendlyDate(confirmDeleteDate)} 的全部打卡与项目记录吗？删除后将重算连击与经验，5 秒内可撤销恢复。`
            : ''
        }
        actions={[
          {
            label: '确认删除',
            tone: 'danger',
            icon: 'trash',
            onPress: () => {
              if (confirmDeleteDate) deleteHistoryLog(confirmDeleteDate);
              setConfirmDeleteDate(null);
            },
          },
        ]}
        onClose={() => setConfirmDeleteDate(null)}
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

      <UndoToast
        snapshot={undoSnapshot}
        onUndo={restoreLastUndo}
        onDismiss={dismissUndo}
        bottomOffset={16}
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
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  monthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1.2,
    borderColor: COLORS.primaryBorder,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  monthPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  monthPillArchive: {
    backgroundColor: COLORS.duoGreenSoft,
    borderColor: COLORS.duoGreenBorder,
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
  segmentCount: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 999,
  },
  segmentCountActive: {
    backgroundColor: COLORS.primary,
  },
  segmentCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  segmentCountTextActive: {
    color: COLORS.obsidian,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  statCard: {
    ...DUO_CARD,
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 4,
  },
  statIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statNum: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.inkStrong,
    lineHeight: 28,
  },
  statTag: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  calendarCard: {
    ...DUO_CARD,
    padding: 14,
    marginBottom: 14,
  },
  calNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: COLORS.cardSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  todayBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  calTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkMuted,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  dayTile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayTileChecked: {
    backgroundColor: COLORS.primary,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.primaryDark,
  },
  dayTilePracticed: {
    backgroundColor: COLORS.duoGreenSoft,
    borderWidth: 1.5,
    borderColor: COLORS.duoGreenBorder,
  },
  dayTileRest: {
    backgroundColor: COLORS.cardSoft,
  },
  dayTileToday: {
    borderWidth: 2,
    borderColor: COLORS.blueDark,
    backgroundColor: COLORS.blueSoft,
  },
  dayTileSelected: {
    borderWidth: 2.5,
    borderColor: COLORS.obsidian,
  },
  dayNum: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
  },
  dayNumChecked: {
    color: COLORS.obsidian,
    fontSize: 14,
  },
  dayNumToday: {
    color: COLORS.blueDark,
  },
  practicedDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.duoGreenDark,
    marginTop: 1,
  },
  detailCard: {
    ...DUO_CARD,
    padding: 16,
  },
  detailTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  detailDateGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexWrap: 'wrap',
    flex: 1,
  },
  detailDate: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  archiveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  archiveChipSaved: {
    backgroundColor: COLORS.duoGreenSoft,
  },
  archiveChipToday: {
    backgroundColor: COLORS.primarySoft,
  },
  archiveChipText: {
    fontSize: 10,
    fontWeight: '700',
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  chipDone: {
    backgroundColor: COLORS.duoGreenSoft,
  },
  chipRest: {
    backgroundColor: COLORS.cardSoft,
  },
  chipNone: {
    backgroundColor: COLORS.cardSoft,
  },
  statusChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  detailTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.inkStrong,
    marginBottom: 10,
  },
  kpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  kpiPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.bg,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  kpiText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  exList: {
    gap: 8,
  },
  exCard: {
    backgroundColor: COLORS.bg,
    borderRadius: 14,
    padding: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  exHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 7,
  },
  exNameGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  exName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  exCount: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.duoGreenDark,
  },
  setChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  setPill: {
    backgroundColor: COLORS.white,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  setPillDone: {
    backgroundColor: COLORS.duoGreenSoft,
    borderColor: COLORS.duoGreenBorder,
  },
  setPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  setPillTextDone: {
    color: COLORS.duoGreenDark,
  },
  goBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    minHeight: 46,
    backgroundColor: COLORS.duoGreen,
    borderRadius: 14,
    borderBottomWidth: 3.5,
    borderBottomColor: COLORS.duoGreenDark,
  },
  goBtnText: {
    color: COLORS.obsidian,
    fontSize: 14,
    fontWeight: '700',
  },
  emptyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  emptyText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  detailFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  delRecordBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1.2,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  delDayFullBtn: {
    marginTop: 12,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 13,
    borderWidth: 1.2,
    borderColor: '#FECACA',
  },
  delDayFullText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.danger,
  },
  selectedPhotosBlock: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardSoft,
    gap: 7,
  },
  selectedPhotosHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  selectedPhotosTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  selectedPhotosRow: {
    flexDirection: 'row',
    gap: 8,
  },
  selectedPhotoThumb: {
    width: 78,
  },
});
