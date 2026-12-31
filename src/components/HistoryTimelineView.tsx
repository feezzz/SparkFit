import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatDurationLabel, formatFriendlyDate } from '../domain/dateUtils';
import { buildWorkoutHistory, groupWorkoutHistoryByMonth } from '../domain/workoutHistory';
import {
  CATEGORY_LIST,
  CATEGORY_MAP,
  COLORS,
  DUO_CARD,
  HIT_SLOP_SM,
  TABULAR_NUMS,
} from '../theme/tokens';
import type {
  DailyWorkoutLog,
  ExerciseCategory,
  PhotoGalleryItem,
  PracticedExerciseSummary,
} from '../types/fitness';
import { ConfirmDialogModal } from './ConfirmDialogModal';
import { PhotoWatermarkView } from './PhotoWatermarkView';
import { SparkyMascot } from './SparkyMascot';

interface HistoryTimelineViewProps {
  logs: Record<string, DailyWorkoutLog>;
  todayDate: string;
  photoUriMap?: Record<string, string>;
  photoGallery?: PhotoGalleryItem[];
  onPressPhoto?: (item: PhotoGalleryItem) => void;
  onGoToToday: () => void;
  onDeleteDay?: (date: string) => void;
  onDeleteDayExercise?: (date: string, exerciseLogId: string) => void;
}

function formatClock(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function formatMetricBadge(ex: PracticedExerciseSummary): string {
  if (ex.metricType === 'duration') {
    return `${ex.completedSets}组 · ${formatDurationLabel(ex.totalDurationSec)}`;
  }
  if (ex.maxWeightKg > 0) {
    return `${ex.completedSets}组 · ${ex.maxWeightKg}kg`;
  }
  return `${ex.completedSets}组 · ${ex.totalReps}次`;
}

export function HistoryTimelineView({
  logs,
  todayDate,
  photoUriMap = {},
  photoGallery = [],
  onPressPhoto,
  onGoToToday,
  onDeleteDay,
  onDeleteDayExercise,
}: HistoryTimelineViewProps) {
  const [scope, setScope] = useState<'all' | 'archived'>('all');
  const [category, setCategory] = useState<ExerciseCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const [expandedDates, setExpandedDates] = useState<Record<string, boolean>>({});
  const [confirmDeleteDay, setConfirmDeleteDay] = useState<string | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<{
    date: string;
    exerciseLogId: string;
    exerciseName: string;
  } | null>(null);

  const allEntriesCount = useMemo(
    () => buildWorkoutHistory(logs, todayDate, { scope: 'all' }).length,
    [logs, todayDate]
  );

  const archivedEntriesCount = useMemo(
    () => buildWorkoutHistory(logs, todayDate, { scope: 'archived' }).length,
    [logs, todayDate]
  );

  const filteredEntries = useMemo(
    () =>
      buildWorkoutHistory(logs, todayDate, {
        scope,
        category,
        query,
      }),
    [logs, todayDate, scope, category, query]
  );

  const monthGroups = useMemo(
    () => groupWorkoutHistoryByMonth(filteredEntries),
    [filteredEntries]
  );

  const hasActiveFilter = scope !== 'all' || category !== 'all' || query.trim().length > 0;

  const toggleDateExpanded = (date: string) => {
    setExpandedDates((prev) => ({ ...prev, [date]: !prev[date] }));
  };

  const resetFilters = () => {
    setScope('all');
    setCategory('all');
    setQuery('');
  };

  return (
    <View style={styles.wrap}>
      {/* Search Box */}
      <View style={styles.searchBar}>
        <Ionicons name="search" size={17} color={COLORS.inkMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="搜索历史项目或日期（如：卧推、深蹲、跑步）"
          placeholderTextColor={COLORS.inkMuted}
          value={query}
          onChangeText={setQuery}
          accessibilityLabel="搜索历史训练项目"
        />
        {query.length > 0 && (
          <Pressable
            onPress={() => setQuery('')}
            hitSlop={HIT_SLOP_SM}
            accessibilityRole="button"
            accessibilityLabel="清空搜索"
          >
            <Ionicons name="close-circle" size={18} color={COLORS.inkMuted} />
          </Pressable>
        )}
      </View>

      {/* Scope Toggle Row */}
      <View style={styles.scopeRow}>
        <Pressable
          onPress={() => setScope('all')}
          style={[styles.scopeChip, scope === 'all' && styles.scopeChipActive]}
          accessibilityRole="button"
          accessibilityState={{ selected: scope === 'all' }}
        >
          <Ionicons
            name="layers"
            size={13}
            color={scope === 'all' ? COLORS.white : COLORS.inkSecondary}
          />
          <Text style={[styles.scopeText, scope === 'all' && styles.scopeTextActive]}>
            全部记录 ({allEntriesCount})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setScope('archived')}
          style={[styles.scopeChip, scope === 'archived' && styles.scopeChipActive]}
          accessibilityRole="button"
          accessibilityState={{ selected: scope === 'archived' }}
        >
          <Ionicons
            name="archive"
            size={13}
            color={scope === 'archived' ? COLORS.white : COLORS.inkSecondary}
          />
          <Text style={[styles.scopeText, scope === 'archived' && styles.scopeTextActive]}>
            往日归档 ({archivedEntriesCount})
          </Text>
        </Pressable>
      </View>

      {/* Category Filter Strip */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.catRow}
        style={styles.catScroll}
      >
        <Pressable
          onPress={() => setCategory('all')}
          style={[styles.catChip, category === 'all' && styles.catChipAllActive]}
          accessibilityRole="button"
          accessibilityState={{ selected: category === 'all' }}
        >
          <Text style={[styles.catChipText, category === 'all' && styles.catChipTextWhite]}>
            全部部位
          </Text>
        </Pressable>

        {CATEGORY_LIST.map((cat) => {
          const active = category === cat.key;
          return (
            <Pressable
              key={cat.key}
              onPress={() => setCategory(cat.key)}
              style={[
                styles.catChip,
                active && { backgroundColor: cat.softBg, borderColor: cat.color },
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Ionicons
                name={cat.iconName}
                size={12}
                color={active ? cat.darkColor : COLORS.inkSecondary}
              />
              <Text style={[styles.catChipText, active && { color: cat.darkColor }]}>
                {cat.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Empty States or Month-Grouped History Timeline */}
      {allEntriesCount === 0 ? (
        <View style={styles.emptyCard}>
          <SparkyMascot mood="ready" size={84} />
          <Text style={styles.emptyTitle}>还没有训练历史记录</Text>
          <Text style={styles.emptyDesc}>
            在「今日」先打卡并添加做过的项目，当天记录会实时保存，过了今天自动归档留存，随时回来翻看。
          </Text>
          <Pressable
            onPress={onGoToToday}
            style={({ pressed }) => [styles.emptyCtaBtn, pressed && { opacity: 0.84 }]}
            accessibilityRole="button"
            accessibilityLabel="去今日打卡并记录项目"
          >
            <Ionicons name="flame" size={16} color={COLORS.obsidian} />
            <Text style={styles.emptyCtaText}>去今日打卡</Text>
          </Pressable>
        </View>
      ) : monthGroups.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="search-outline" size={32} color={COLORS.inkMuted} />
          <Text style={styles.emptyTitle}>没有匹配的历史记录</Text>
          <Text style={styles.emptyDesc}>
            {scope === 'archived' && archivedEntriesCount === 0
              ? '今天的记录会在明天自动归档到往日历史中，目前可以切换到「全部记录」查看今日打卡。'
              : '换个项目名称或清空筛选试试'}
          </Text>
          {hasActiveFilter && (
            <Pressable
              onPress={resetFilters}
              style={({ pressed }) => [styles.clearFilterBtn, pressed && { opacity: 0.8 }]}
              accessibilityRole="button"
              accessibilityLabel="清空筛选条件"
            >
              <Text style={styles.clearFilterText}>查看全部记录</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <View style={styles.groupsWrap}>
          {monthGroups.map((group) => (
            <View key={group.monthKey} style={styles.monthGroup}>
              <View style={styles.monthHeader}>
                <Text style={[styles.monthTitle, TABULAR_NUMS]}>
                  {group.year} 年 {group.month} 月
                </Text>
                <View style={styles.monthStatsPill}>
                  <Text style={[styles.monthStatsText, TABULAR_NUMS]}>
                    {group.checkInCount} 天打卡 · {group.totalPracticedExercises} 项已练
                  </Text>
                </View>
              </View>

              {group.entries.map((entry) => {
                const isExpanded = Boolean(expandedDates[entry.date]);
                const clock = formatClock(entry.checkedInAt ?? entry.updatedAt);

                return (
                  <View
                    key={entry.date}
                    style={[
                      styles.entryCard,
                      entry.isToday && styles.entryCardToday,
                    ]}
                  >
                    {/* Date & Archive Status Row */}
                    <View style={styles.entryTopRow}>
                      <View style={styles.entryDateGroup}>
                        <Text style={styles.entryDate}>{formatFriendlyDate(entry.date)}</Text>
                        <View
                          style={[
                            styles.archiveBadge,
                            entry.isToday ? styles.badgeToday : styles.badgeArchived,
                          ]}
                        >
                          <Ionicons
                            name={entry.isToday ? 'create-outline' : 'archive-outline'}
                            size={11}
                            color={entry.isToday ? COLORS.primaryDark : COLORS.duoGreenDark}
                          />
                          <Text
                            style={[
                              styles.archiveBadgeText,
                              {
                                color: entry.isToday
                                  ? COLORS.primaryDark
                                  : COLORS.duoGreenDark,
                              },
                            ]}
                          >
                            {entry.isToday ? '今日 · 可继续补充' : '已归档保存'}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.entryTopRight}>
                        {clock && (
                          <Text style={[styles.entryClock, TABULAR_NUMS]}>
                            {entry.status === 'completed' ? `${clock} 打卡` : clock}
                          </Text>
                        )}
                        {onDeleteDay && (
                          <Pressable
                            onPress={() => setConfirmDeleteDay(entry.date)}
                            style={({ pressed }) => [
                              styles.deleteDayBtn,
                              pressed && { opacity: 0.72 },
                            ]}
                            hitSlop={HIT_SLOP_SM}
                            accessibilityRole="button"
                            accessibilityLabel={`删除 ${entry.date} 的训练记录`}
                          >
                            <Ionicons name="trash-outline" size={14} color={COLORS.danger} />
                          </Pressable>
                        )}
                      </View>
                    </View>

                    {/* Title & Summary KPIs */}
                    <View style={styles.entryTitleRow}>
                      <Text style={styles.entryTitle} numberOfLines={1}>
                        {entry.title}
                      </Text>
                      {entry.practicedExercises.length > 0 && (
                        <Pressable
                          onPress={() => toggleDateExpanded(entry.date)}
                          style={({ pressed }) => [
                            styles.expandToggle,
                            pressed && { opacity: 0.72 },
                          ]}
                          hitSlop={HIT_SLOP_SM}
                          accessibilityRole="button"
                          accessibilityLabel={isExpanded ? '收起组数明细' : '展开组数明细'}
                          accessibilityState={{ expanded: isExpanded }}
                        >
                          <Text style={styles.expandToggleText}>
                            {isExpanded ? '收起明细' : '组数明细'}
                          </Text>
                          <Ionicons
                            name={isExpanded ? 'chevron-up' : 'chevron-down'}
                            size={13}
                            color={COLORS.blueDark}
                          />
                        </Pressable>
                      )}
                    </View>

                    <View style={styles.kpiRow}>
                      <View style={styles.kpiPill}>
                        <Ionicons name="list" size={12} color={COLORS.purple} />
                        <Text style={[styles.kpiText, TABULAR_NUMS]}>
                          {entry.practicedExerciseCount} 项
                        </Text>
                      </View>
                      <View style={styles.kpiPill}>
                        <Ionicons name="checkmark-done" size={12} color={COLORS.duoGreenDark} />
                        <Text style={[styles.kpiText, TABULAR_NUMS]}>
                          {entry.completedSets} 组
                        </Text>
                      </View>
                      {entry.totalVolumeKg > 0 && (
                        <View style={styles.kpiPill}>
                          <Ionicons name="barbell" size={12} color={COLORS.primaryDark} />
                          <Text style={[styles.kpiText, TABULAR_NUMS]}>
                            {Math.round(entry.totalVolumeKg)} KG
                          </Text>
                        </View>
                      )}
                      {entry.totalDurationSec > 0 && (
                        <View style={styles.kpiPill}>
                          <Ionicons name="time" size={12} color={COLORS.blueDark} />
                          <Text style={[styles.kpiText, TABULAR_NUMS]}>
                            {formatDurationLabel(entry.totalDurationSec)}
                          </Text>
                        </View>
                      )}
                    </View>

                    {/* Practiced Projects List */}
                    {entry.practicedExercises.length > 0 ? (
                      <View style={styles.projectsList}>
                        {entry.practicedExercises.map((ex) => {
                          const cat = CATEGORY_MAP[ex.category];
                          const doneSets = ex.sets.filter((s) => s.completed);

                          return (
                            <View key={ex.exerciseLogId} style={styles.projectRow}>
                              <View style={styles.projectTop}>
                                <View style={styles.projectNameGroup}>
                                  <View style={[styles.projectIcon, { backgroundColor: cat.softBg }]}>
                                    <Ionicons
                                      name={cat.iconName}
                                      size={12}
                                      color={cat.darkColor}
                                    />
                                  </View>
                                  <Text style={styles.projectName} numberOfLines={1}>
                                    {ex.exerciseName}
                                  </Text>
                                </View>
                                <Text style={[styles.projectMetric, TABULAR_NUMS]}>
                                  {formatMetricBadge(ex)}
                                </Text>
                              </View>

                              {isExpanded && doneSets.length > 0 && (
                                <View style={styles.expandedProjectFooter}>
                                  <View style={styles.setsRow}>
                                    {doneSets.map((s) => (
                                      <View key={s.id} style={styles.setChip}>
                                        <Text style={[styles.setChipText, TABULAR_NUMS]}>
                                          {ex.metricType === 'duration'
                                            ? formatDurationLabel(s.durationSec ?? 0)
                                            : `${s.weightKg ?? 0}×${s.reps ?? 0}`}
                                        </Text>
                                      </View>
                                    ))}
                                  </View>

                                  {onDeleteDayExercise && (
                                    <Pressable
                                      onPress={() =>
                                        setConfirmDeleteItem({
                                          date: entry.date,
                                          exerciseLogId: ex.exerciseLogId,
                                          exerciseName: ex.exerciseName,
                                        })
                                      }
                                      style={({ pressed }) => [
                                        styles.delItemBtn,
                                        pressed && { opacity: 0.72 },
                                      ]}
                                      hitSlop={HIT_SLOP_SM}
                                      accessibilityRole="button"
                                      accessibilityLabel={`删除 ${entry.date} 的 ${ex.exerciseName}`}
                                    >
                                      <Ionicons name="trash-outline" size={12} color={COLORS.danger} />
                                      <Text style={styles.delItemText}>删此项</Text>
                                    </Pressable>
                                  )}
                                </View>
                              )}
                            </View>
                          );
                        })}
                      </View>
                    ) : (
                      <View style={styles.noProjectsRow}>
                        <Ionicons
                          name="checkmark-circle-outline"
                          size={15}
                          color={COLORS.inkSecondary}
                        />
                        <Text style={styles.noProjectsText}>
                          {entry.isToday
                            ? '今日已打卡，暂未补充具体项目'
                            : '当日已打卡，未记录具体训练项目'}
                        </Text>
                        {entry.isToday && (
                          <Pressable
                            onPress={onGoToToday}
                            style={({ pressed }) => [
                              styles.goAddSmallBtn,
                              pressed && { opacity: 0.78 },
                            ]}
                            accessibilityRole="button"
                            accessibilityLabel="去今日添加已练项目"
                          >
                            <Text style={styles.goAddSmallText}>去添加</Text>
                          </Pressable>
                        )}
                      </View>
                    )}

                    {/* Check-in Photos Strip for this day */}
                    {(() => {
                      const dayPhotos = photoGallery.filter((item) => item.date === entry.date);
                      if (dayPhotos.length === 0) return null;
                      return (
                        <View style={styles.dayPhotosWrap}>
                          <View style={styles.dayPhotosHead}>
                            <Ionicons name="camera" size={12} color={COLORS.blueDark} />
                            <Text style={styles.dayPhotosLabel}>
                              打卡照片（{dayPhotos.length}）
                            </Text>
                          </View>
                          <View style={styles.dayPhotosRow}>
                            {dayPhotos.map((item) => (
                              <Pressable
                                key={item.photo.id}
                                onPress={() => onPressPhoto?.(item)}
                                style={({ pressed }) => [
                                  styles.dayPhotoThumb,
                                  pressed && { opacity: 0.84 },
                                ]}
                                accessibilityRole="button"
                                accessibilityLabel={`查看 ${entry.date} 打卡照`}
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
                      );
                    })()}
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      )}

      <ConfirmDialogModal
        visible={Boolean(confirmDeleteDay)}
        icon="trash"
        iconTone="danger"
        title="删除当日打卡记录？"
        message={
          confirmDeleteDay
            ? `确定删除 ${formatFriendlyDate(confirmDeleteDay)} 的打卡和已练项目吗？删除后会自动重算连击与经验，5 秒内可撤销恢复。`
            : ''
        }
        actions={[
          {
            label: '确认删除该日记录',
            tone: 'danger',
            icon: 'trash',
            onPress: () => {
              if (confirmDeleteDay && onDeleteDay) onDeleteDay(confirmDeleteDay);
              setConfirmDeleteDay(null);
            },
          },
        ]}
        onClose={() => setConfirmDeleteDay(null)}
      />

      <ConfirmDialogModal
        visible={Boolean(confirmDeleteItem)}
        icon="trash"
        iconTone="danger"
        title="删除这个已练项目？"
        message={
          confirmDeleteItem
            ? `确定从 ${formatFriendlyDate(confirmDeleteItem.date)} 的记录中移除「${confirmDeleteItem.exerciseName}」吗？5 秒内可撤销恢复。`
            : ''
        }
        actions={[
          {
            label: '确认移除',
            tone: 'danger',
            icon: 'trash',
            onPress: () => {
              if (confirmDeleteItem && onDeleteDayExercise) {
                onDeleteDayExercise(confirmDeleteItem.date, confirmDeleteItem.exerciseLogId);
              }
              setConfirmDeleteItem(null);
            },
          },
        ]}
        onClose={() => setConfirmDeleteItem(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.inkStrong,
  },
  scopeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  scopeChip: {
    flex: 1,
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  scopeChipActive: {
    backgroundColor: COLORS.obsidian,
    borderColor: COLORS.obsidian,
  },
  scopeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  scopeTextActive: {
    color: COLORS.white,
  },
  catScroll: {
    flexGrow: 0,
  },
  catRow: {
    gap: 7,
    paddingVertical: 2,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    borderWidth: 1.2,
    borderColor: COLORS.border,
  },
  catChipAllActive: {
    backgroundColor: COLORS.blueDark,
    borderColor: COLORS.blueDark,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  catChipTextWhite: {
    color: COLORS.white,
  },
  emptyCard: {
    ...DUO_CARD,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.inkStrong,
    marginTop: 4,
  },
  emptyDesc: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.inkSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyCtaBtn: {
    marginTop: 8,
    minHeight: 44,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    borderBottomWidth: 3.5,
    borderBottomColor: COLORS.primaryDark,
  },
  emptyCtaText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.obsidian,
  },
  clearFilterBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: COLORS.blueSoft,
  },
  clearFilterText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.blueDark,
  },
  groupsWrap: {
    gap: 16,
  },
  monthGroup: {
    gap: 10,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  monthTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  monthStatsPill: {
    backgroundColor: COLORS.cardSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  monthStatsText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  entryCard: {
    ...DUO_CARD,
    padding: 14,
  },
  entryCardToday: {
    borderColor: COLORS.primaryBorder,
    borderBottomColor: COLORS.primary,
    backgroundColor: '#FFFDFB',
  },
  entryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  entryDateGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexWrap: 'wrap',
  },
  entryDate: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  archiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  badgeToday: {
    backgroundColor: COLORS.primarySoft,
  },
  badgeArchived: {
    backgroundColor: COLORS.duoGreenSoft,
  },
  archiveBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  entryClock: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkMuted,
  },
  entryTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  deleteDayBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expandedProjectFooter: {
    gap: 7,
  },
  delItemBtn: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.dangerSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  delItemText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.danger,
  },
  entryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  entryTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  expandToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.blueSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  expandToggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.blueDark,
  },
  kpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  kpiPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.bg,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  kpiText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  projectsList: {
    gap: 7,
  },
  projectRow: {
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 7,
  },
  projectTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  projectNameGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
    minWidth: 0,
  },
  projectIcon: {
    width: 24,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  projectName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  projectMetric: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.duoGreenDark,
  },
  setsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  setChip: {
    backgroundColor: COLORS.duoGreenSoft,
    borderWidth: 1,
    borderColor: COLORS.duoGreenBorder,
    borderRadius: 7,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  setChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.duoGreenDark,
  },
  noProjectsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.bg,
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  noProjectsText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  goAddSmallBtn: {
    backgroundColor: COLORS.purple,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
  },
  goAddSmallText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.white,
  },
  dayPhotosWrap: {
    marginTop: 10,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardSoft,
    gap: 7,
  },
  dayPhotosHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dayPhotosLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  dayPhotosRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dayPhotoThumb: {
    width: 74,
  },
});
