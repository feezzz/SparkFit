import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDurationLabel } from '../domain/dateUtils';
import { CATEGORY_MAP, COLORS, DUO_CARD, HIT_SLOP_SM, TABULAR_NUMS } from '../theme/tokens';
import type { CheckInPhotoMeta, PracticedExerciseSummary, WorkoutHistoryEntry } from '../types/fitness';
import { PhotoWatermarkView } from './PhotoWatermarkView';

interface TodayPracticedCardProps {
  summary: WorkoutHistoryEntry;
  isCheckedIn: boolean;
  hasPlannedItems: boolean;
  photos?: CheckInPhotoMeta[];
  photoUriMap?: Record<string, string>;
  streak?: number;
  onCapturePhoto?: (source: 'camera' | 'library') => void;
  onPressPhoto?: (photo: CheckInPhotoMeta) => void;
  onAddPracticed: () => void;
  onQuickCheckIn: () => void;
  onRequestUndoCheckIn?: () => void;
  onOpenHistory: () => void;
  onRemoveExercise?: (exerciseLogId: string) => void;
}

function formatIsoTime(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatExerciseMetricSummary(item: PracticedExerciseSummary): string {
  if (item.metricType === 'duration') {
    return `${item.completedSets}组 · ${formatDurationLabel(item.totalDurationSec)}`;
  }
  if (item.maxWeightKg > 0) {
    return `${item.completedSets}组 · 最高${item.maxWeightKg}kg`;
  }
  return `${item.completedSets}组 · 共${item.totalReps}次`;
}

export function TodayPracticedCard({
  summary,
  isCheckedIn,
  hasPlannedItems,
  photos = [],
  photoUriMap = {},
  streak = 0,
  onCapturePhoto,
  onPressPhoto,
  onAddPracticed,
  onQuickCheckIn,
  onRequestUndoCheckIn,
  onOpenHistory,
  onRemoveExercise,
}: TodayPracticedCardProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const practiced = summary.practicedExercises;
  const checkInTime = formatIsoTime(summary.checkedInAt);

  return (
    <View
      style={[
        styles.card,
        isCheckedIn ? styles.cardCheckedIn : practiced.length > 0 ? styles.cardActive : null,
      ]}
    >
      {/* Card Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View
            style={[
              styles.iconDot,
              { backgroundColor: isCheckedIn ? COLORS.duoGreenSoft : COLORS.primarySoft },
            ]}
          >
            <Ionicons
              name={isCheckedIn ? 'checkmark-done' : 'barbell'}
              size={14}
              color={isCheckedIn ? COLORS.duoGreenDark : COLORS.primaryDark}
            />
          </View>
          <Text style={styles.title}>今日已练项目</Text>
          <View
            style={[
              styles.countBadge,
              isCheckedIn ? styles.countBadgeGreen : styles.countBadgeOrange,
            ]}
          >
            <Text
              style={[
                styles.countBadgeText,
                TABULAR_NUMS,
                { color: isCheckedIn ? COLORS.duoGreenDark : COLORS.primaryDark },
              ]}
            >
              {practiced.length} 项
            </Text>
          </View>
        </View>

        <Pressable
          onPress={onOpenHistory}
          style={({ pressed }) => [styles.historyLink, pressed && { opacity: 0.72 }]}
          hitSlop={HIT_SLOP_SM}
          accessibilityRole="button"
          accessibilityLabel="查看历史训练记录"
        >
          <Ionicons name="time-outline" size={14} color={COLORS.blueDark} />
          <Text style={styles.historyLinkText}>历史记录</Text>
          <Ionicons name="chevron-forward" size={13} color={COLORS.blueDark} />
        </Pressable>
      </View>

      {/* Persistence / Workflow Status Strip */}
      <View style={[styles.statusStrip, isCheckedIn && styles.statusStripDone]}>
        <Ionicons
          name={isCheckedIn ? 'cloud-done-outline' : 'sparkles-outline'}
          size={14}
          color={isCheckedIn ? COLORS.duoGreenDark : COLORS.inkSecondary}
        />
        <Text style={[styles.statusText, isCheckedIn && styles.statusTextDone]} numberOfLines={2}>
          {isCheckedIn
            ? `${checkInTime ? `${checkInTime} 已打卡` : '今日已打卡'} · 添加的项目实时保存，过了今天自动归档`
            : '支持先打卡，再把今天练过的项目逐个添加上来'}
        </Text>
        {isCheckedIn && onRequestUndoCheckIn && (
          <Pressable
            onPress={onRequestUndoCheckIn}
            style={({ pressed }) => [styles.undoChipBtn, pressed && { opacity: 0.72 }]}
            hitSlop={HIT_SLOP_SM}
            accessibilityRole="button"
            accessibilityLabel="撤销或清除今日打卡"
          >
            <Ionicons name="arrow-undo-outline" size={12} color={COLORS.danger} />
            <Text style={styles.undoChipText}>撤销</Text>
          </Pressable>
        )}
      </View>

      {/* Body */}
      {practiced.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyTitle}>
            {isCheckedIn ? '已打卡！来添加今天练了什么项目' : '今天还没有记录已练项目'}
          </Text>
          <Text style={styles.emptySub}>
            {isCheckedIn
              ? '点下方按钮选择做过的项目，马上在这里展示并永久留存历史'
              : hasPlannedItems
                ? '你可以先点“先打卡”，也可以直接勾选下方清单或添加已练项目'
                : '点“先打卡”或直接添加今天做过的项目，完成后自动保存历史'}
          </Text>

          <View style={styles.emptyActionsRow}>
            {!isCheckedIn && (
              <Pressable
                onPress={onQuickCheckIn}
                style={({ pressed }) => [styles.checkInFirstBtn, pressed && { opacity: 0.84 }]}
                accessibilityRole="button"
                accessibilityLabel="今日先打卡"
              >
                <Ionicons name="flame" size={16} color={COLORS.obsidian} />
                <Text style={styles.checkInFirstText}>先打卡</Text>
              </Pressable>
            )}

            <Pressable
              onPress={onAddPracticed}
              style={({ pressed }) => [
                styles.addPracticedPrimaryBtn,
                !isCheckedIn && { flex: 1.2 },
                pressed && { opacity: 0.84 },
              ]}
              accessibilityRole="button"
              accessibilityLabel="添加今天练过的项目"
            >
              <Ionicons name="add-circle" size={17} color={COLORS.white} />
              <Text style={styles.addPracticedPrimaryText}>添加已练项目</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <>
          {/* Compact KPI pills */}
          <View style={styles.kpiRow}>
            <View style={styles.kpiChip}>
              <Ionicons name="checkmark-circle" size={13} color={COLORS.duoGreenDark} />
              <Text style={[styles.kpiChipText, TABULAR_NUMS]}>{summary.completedSets} 组</Text>
            </View>
            {summary.totalVolumeKg > 0 && (
              <View style={styles.kpiChip}>
                <Ionicons name="barbell" size={13} color={COLORS.primaryDark} />
                <Text style={[styles.kpiChipText, TABULAR_NUMS]}>
                  {Math.round(summary.totalVolumeKg)} KG
                </Text>
              </View>
            )}
            {summary.totalDurationSec > 0 && (
              <View style={styles.kpiChip}>
                <Ionicons name="time" size={13} color={COLORS.blueDark} />
                <Text style={[styles.kpiChipText, TABULAR_NUMS]}>
                  {formatDurationLabel(summary.totalDurationSec)}
                </Text>
              </View>
            )}
          </View>

          {/* Practiced Items List */}
          <View style={styles.listWrap}>
            {practiced.map((item) => {
              const cat = CATEGORY_MAP[item.category];
              const isExpanded = expandedId === item.exerciseLogId;
              const loggedTime = formatIsoTime(item.loggedAt);
              const doneSets = item.sets.filter((s) => s.completed);

              return (
                <View key={item.exerciseLogId} style={styles.itemCard}>
                  <Pressable
                    onPress={() =>
                      setExpandedId((prev) =>
                        prev === item.exerciseLogId ? null : item.exerciseLogId
                      )
                    }
                    style={styles.itemMainRow}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.exerciseName}，${formatExerciseMetricSummary(item)}`}
                    accessibilityState={{ expanded: isExpanded }}
                  >
                    <View style={[styles.catBadge, { backgroundColor: cat.softBg }]}>
                      <Ionicons name={cat.iconName} size={15} color={cat.darkColor} />
                    </View>

                    <View style={styles.itemInfo}>
                      <View style={styles.itemNameRow}>
                        <Text style={styles.itemName} numberOfLines={1}>
                          {item.exerciseName}
                        </Text>
                        {loggedTime && (
                          <Text style={[styles.itemTime, TABULAR_NUMS]}>{loggedTime}</Text>
                        )}
                      </View>
                      <View style={styles.itemMetaRow}>
                        <View style={[styles.catMiniTag, { backgroundColor: cat.softBg }]}>
                          <Text style={[styles.catMiniText, { color: cat.darkColor }]}>
                            {cat.shortLabel}
                          </Text>
                        </View>
                        <Text style={[styles.itemMetric, TABULAR_NUMS]}>
                          {formatExerciseMetricSummary(item)}
                        </Text>
                      </View>
                    </View>

                    <Ionicons
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={COLORS.inkMuted}
                    />
                  </Pressable>

                  {isExpanded && (
                    <View style={styles.expandedArea}>
                      <View style={styles.setsChipsWrap}>
                        {doneSets.map((s, idx) => (
                          <View key={s.id} style={styles.setPill}>
                            <Text style={[styles.setPillIndex, TABULAR_NUMS]}>#{idx + 1}</Text>
                            <Text style={[styles.setPillVal, TABULAR_NUMS]}>
                              {item.metricType === 'duration'
                                ? formatDurationLabel(s.durationSec ?? 0)
                                : `${s.weightKg ?? 0}kg × ${s.reps ?? 0}`}
                            </Text>
                          </View>
                        ))}
                      </View>

                      {onRemoveExercise && (
                        <Pressable
                          onPress={() => onRemoveExercise(item.exerciseLogId)}
                          style={({ pressed }) => [styles.removeBtn, pressed && { opacity: 0.72 }]}
                          hitSlop={HIT_SLOP_SM}
                          accessibilityRole="button"
                          accessibilityLabel={`移除今日已练项目${item.exerciseName}`}
                        >
                          <Ionicons name="trash-outline" size={13} color={COLORS.danger} />
                          <Text style={styles.removeBtnText}>移除此项</Text>
                        </Pressable>
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </View>

          {/* Footer Quick Actions */}
          <View style={styles.footerActions}>
            <Pressable
              onPress={onAddPracticed}
              style={({ pressed }) => [styles.addMorePracticedBtn, pressed && { opacity: 0.82 }]}
              accessibilityRole="button"
              accessibilityLabel="继续添加今天练过的项目"
            >
              <Ionicons name="add-circle" size={16} color={COLORS.white} />
              <Text style={styles.addMorePracticedText}>继续添加已练项目</Text>
            </Pressable>

            {!isCheckedIn && (
              <Pressable
                onPress={onQuickCheckIn}
                style={({ pressed }) => [styles.compactCheckInBtn, pressed && { opacity: 0.82 }]}
                accessibilityRole="button"
                accessibilityLabel="立即打卡"
              >
                <Ionicons name="flame" size={15} color={COLORS.obsidian} />
                <Text style={styles.compactCheckInText}>立即打卡</Text>
              </Pressable>
            )}
          </View>
        </>
      )}

      {/* Check-in Photo Diary Strip */}
      {(isCheckedIn || photos.length > 0) && onCapturePhoto && (
        <View style={styles.photoSection}>
          <View style={styles.photoHeadRow}>
            <View style={styles.photoTitleGroup}>
              <Ionicons name="camera" size={14} color={COLORS.blueDark} />
              <Text style={styles.photoTitle}>今日打卡照</Text>
              <Text style={[styles.photoCount, TABULAR_NUMS]}>{photos.length}/3</Text>
            </View>

            {photos.length < 3 && (
              <View style={styles.photoActionBtns}>
                <Pressable
                  onPress={() => onCapturePhoto('camera')}
                  style={({ pressed }) => [styles.photoSmallBtn, pressed && { opacity: 0.76 }]}
                  hitSlop={HIT_SLOP_SM}
                  accessibilityRole="button"
                  accessibilityLabel="拍摄今日打卡照"
                >
                  <Ionicons name="camera-outline" size={13} color={COLORS.blueDark} />
                  <Text style={styles.photoSmallBtnText}>拍照</Text>
                </Pressable>
                <Pressable
                  onPress={() => onCapturePhoto('library')}
                  style={({ pressed }) => [styles.photoSmallBtn, pressed && { opacity: 0.76 }]}
                  hitSlop={HIT_SLOP_SM}
                  accessibilityRole="button"
                  accessibilityLabel="从相册选择打卡照"
                >
                  <Ionicons name="images-outline" size={13} color={COLORS.blueDark} />
                  <Text style={styles.photoSmallBtnText}>相册</Text>
                </Pressable>
              </View>
            )}
          </View>

          {photos.length > 0 ? (
            <View style={styles.photoThumbsRow}>
              {photos.map((photo) => (
                <Pressable
                  key={photo.id}
                  onPress={() => onPressPhoto?.(photo)}
                  style={({ pressed }) => [styles.photoThumbSlot, pressed && { opacity: 0.84 }]}
                  accessibilityRole="button"
                  accessibilityLabel="查看大图预览"
                >
                  <PhotoWatermarkView
                    uri={photoUriMap[photo.id]}
                    date={photo.date}
                    workoutTitle={summary.title}
                    practicedCount={summary.practicedExerciseCount}
                    completedSets={summary.completedSets}
                    streak={streak}
                    showWatermark={photo.showWatermark}
                    aspectRatio={1}
                    compact
                  />
                </Pressable>
              ))}
            </View>
          ) : (
            <Text style={styles.photoHintText}>
              可选记录练后状态，支持运动水印与历史照片墙对比（纯本地保存）
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...DUO_CARD,
    padding: 14,
    marginBottom: 16,
  },
  cardCheckedIn: {
    borderColor: COLORS.duoGreenBorder,
    borderBottomColor: COLORS.duoGreenDark,
    backgroundColor: '#FBFFFD',
  },
  cardActive: {
    borderColor: COLORS.primaryBorder,
    borderBottomColor: COLORS.primary,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
    minWidth: 0,
  },
  iconDot: {
    width: 26,
    height: 26,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  countBadgeGreen: {
    backgroundColor: COLORS.duoGreenSoft,
    borderColor: COLORS.duoGreenBorder,
  },
  countBadgeOrange: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primaryBorder,
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  historyLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.blueSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  historyLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.blueDark,
  },
  statusStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.cardSoft,
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 12,
  },
  statusStripDone: {
    backgroundColor: COLORS.duoGreenSoft,
    borderWidth: 1,
    borderColor: COLORS.duoGreenBorder,
  },
  statusText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkSecondary,
    lineHeight: 17,
  },
  statusTextDone: {
    color: COLORS.duoGreenDark,
  },
  undoChipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 9,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  undoChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.danger,
  },
  emptyBox: {
    backgroundColor: COLORS.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 13,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  emptySub: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.inkSecondary,
    lineHeight: 18,
    marginTop: 4,
  },
  emptyActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  checkInFirstBtn: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.primary,
    borderRadius: 13,
    borderBottomWidth: 3.5,
    borderBottomColor: COLORS.primaryDark,
  },
  checkInFirstText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.obsidian,
  },
  addPracticedPrimaryBtn: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.purple,
    borderRadius: 13,
    borderBottomWidth: 3.5,
    borderBottomColor: COLORS.purpleDark,
  },
  addPracticedPrimaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },
  kpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 10,
  },
  kpiChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  kpiChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  listWrap: {
    gap: 8,
  },
  itemCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: COLORS.border,
    paddingHorizontal: 11,
    paddingVertical: 10,
  },
  itemMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  catBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: {
    flex: 1,
    minWidth: 0,
  },
  itemNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  itemTime: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkMuted,
  },
  itemMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  catMiniTag: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  catMiniText: {
    fontSize: 10,
    fontWeight: '700',
  },
  itemMetric: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.duoGreenDark,
  },
  expandedArea: {
    marginTop: 9,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardSoft,
    gap: 8,
  },
  setsChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  setPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.duoGreenSoft,
    borderWidth: 1,
    borderColor: COLORS.duoGreenBorder,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  setPillIndex: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  setPillVal: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.duoGreenDark,
  },
  removeBtn: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: COLORS.dangerSoft,
  },
  removeBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.danger,
  },
  footerActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  addMorePracticedBtn: {
    flex: 1,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.purple,
    borderRadius: 13,
    borderBottomWidth: 3.5,
    borderBottomColor: COLORS.purpleDark,
  },
  addMorePracticedText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.white,
  },
  compactCheckInBtn: {
    minHeight: 42,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    borderRadius: 13,
    borderBottomWidth: 3.5,
    borderBottomColor: COLORS.primaryDark,
  },
  compactCheckInText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.obsidian,
  },
  photoSection: {
    marginTop: 12,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 8,
  },
  photoHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  photoTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  photoTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  photoCount: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkMuted,
  },
  photoActionBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  photoSmallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.blueSoft,
    borderWidth: 1,
    borderColor: COLORS.blueBorder,
    borderRadius: 9,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  photoSmallBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.blueDark,
  },
  photoThumbsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  photoThumbSlot: {
    width: 88,
  },
  photoHintText: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.inkSecondary,
    lineHeight: 16,
  },
});
