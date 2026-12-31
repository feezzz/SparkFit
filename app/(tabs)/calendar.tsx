import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  formatDurationLabel,
  formatFriendlyDate,
  getMonthCalendarGrid,
  parseLocalDate,
} from '../../src/domain/dateUtils';
import { summarizeLogProgress } from '../../src/domain/planResolver';
import { useFitness } from '../../src/store/FitnessContext';
import { CATEGORY_MAP, COLORS, SHADOW_CARD, TABULAR_NUMS } from '../../src/theme/tokens';

const WEEK_HEADERS = ['一', '二', '三', '四', '五', '六', '日'];

export default function CalendarScreen() {
  const { data, todayDate, stats } = useFitness();
  const router = useRouter();
  const todayObj = useMemo(() => parseLocalDate(todayDate), [todayDate]);

  const [viewYear, setViewYear] = useState(todayObj.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayObj.getMonth() + 1);
  const [selectedDate, setSelectedDate] = useState(todayDate);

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
  const selectedSummary = useMemo(
    () => (selectedLog ? summarizeLogProgress(selectedLog) : null),
    [selectedLog]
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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>打卡日历</Text>
          <Text style={styles.headerSub}>每一天的坚持都看得见</Text>
        </View>
        <View style={styles.monthPill}>
          <Ionicons name="flame" size={13} color={COLORS.primaryDark} />
          <Text style={[styles.monthPillText, TABULAR_NUMS]}>本月 {monthCheckInCount} 天</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* 3 Medallion KPI Stat Cards */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { borderBottomColor: COLORS.primary }]}>
            <View style={[styles.statIconWrap, { backgroundColor: COLORS.primarySoft }]}>
              <Ionicons name="calendar-outline" size={16} color={COLORS.primary} />
            </View>
            <Text style={[styles.statValue, TABULAR_NUMS, { color: COLORS.ink }]}>
              {stats.totalCheckInDays}
            </Text>
            <Text style={styles.statLabel}>累计打卡</Text>
          </View>

          <View style={[styles.statCard, { borderBottomColor: COLORS.gold }]}>
            <View style={[styles.statIconWrap, { backgroundColor: COLORS.goldSoft }]}>
              <Ionicons name="flame" size={16} color={COLORS.goldDark} />
            </View>
            <Text style={[styles.statValue, TABULAR_NUMS, { color: COLORS.goldDark }]}>
              {stats.currentStreak}
            </Text>
            <Text style={styles.statLabel}>当前连击</Text>
          </View>

          <View style={[styles.statCard, { borderBottomColor: COLORS.success }]}>
            <View style={[styles.statIconWrap, { backgroundColor: COLORS.successSoft }]}>
              <Ionicons name="trophy" size={16} color={COLORS.successDark} />
            </View>
            <Text style={[styles.statValue, TABULAR_NUMS, { color: COLORS.successDark }]}>
              {stats.longestStreak}
            </Text>
            <Text style={styles.statLabel}>最长连击</Text>
          </View>
        </View>

        {/* Crisp Month Calendar Card */}
        <View style={styles.calendarCard}>
          <View style={styles.calNavRow}>
            <Pressable onPress={goPrevMonth} style={styles.navIconBtn}>
              <Ionicons name="chevron-back" size={17} color={COLORS.ink} />
            </Pressable>
            <Text style={[styles.calMonthTitle, TABULAR_NUMS]}>
              {viewYear} 年 {viewMonth} 月
            </Text>
            <View style={styles.navRightGroup}>
              <Pressable onPress={goToday} style={styles.todayJumpBtn}>
                <Text style={styles.todayJumpText}>今</Text>
              </Pressable>
              <Pressable onPress={goNextMonth} style={styles.navIconBtn}>
                <Ionicons name="chevron-forward" size={17} color={COLORS.ink} />
              </Pressable>
            </View>
          </View>

          <View style={styles.weekHeaderRow}>
            {WEEK_HEADERS.map((w) => (
              <Text key={w} style={styles.weekHeaderText}>
                {w}
              </Text>
            ))}
          </View>

          <View style={styles.gridWrap}>
            {grid.map((cell, idx) => {
              if (!cell.dateStr || !cell.dayNumber) {
                return <View key={`blank_${idx}`} style={styles.dayCell} />;
              }

              const log = data.logs[cell.dateStr];
              const isChecked = log?.status === 'completed';
              const isRestDay = log?.status === 'rest';
              const isToday = cell.dateStr === todayDate;
              const isSelected = cell.dateStr === selectedDate;

              return (
                <Pressable
                  key={cell.dateStr}
                  onPress={() => setSelectedDate(cell.dateStr!)}
                  style={styles.dayCell}
                >
                  <View
                    style={[
                      styles.dayCircle,
                      isChecked && styles.dayCircleChecked,
                      isRestDay && !isChecked && styles.dayCircleRest,
                      isToday && !isChecked && styles.dayCircleToday,
                      isSelected && styles.dayCircleSelected,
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
                    {isChecked && (
                      <Ionicons name="flame" size={9} color="#FFE066" style={{ marginTop: -1 }} />
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: COLORS.primary }]} />
              <Text style={styles.legendText}>已打卡</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#CBD5E1' }]} />
              <Text style={styles.legendText}>休息日</Text>
            </View>
            <View style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  { backgroundColor: COLORS.primarySoft, borderWidth: 1.5, borderColor: COLORS.primary },
                ]}
              />
              <Text style={styles.legendText}>今天</Text>
            </View>
          </View>
        </View>

        {/* Selected Date Detail Card */}
        <View style={styles.detailCard}>
          <View style={styles.detailHeader}>
            <Text style={styles.detailDate}>{formatFriendlyDate(selectedDate)}</Text>
            <View
              style={[
                styles.statusBadge,
                selectedLog?.status === 'completed'
                  ? styles.statusBadgeDone
                  : selectedLog?.status === 'rest'
                    ? styles.statusBadgeRest
                    : styles.statusBadgeEmpty,
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  selectedLog?.status === 'completed'
                    ? { color: COLORS.successDark }
                    : { color: COLORS.inkSecondary },
                ]}
              >
                {selectedLog?.status === 'completed'
                  ? '✅ 已打卡'
                  : selectedLog?.status === 'rest'
                    ? '😴 休息日'
                    : '未打卡'}
              </Text>
            </View>
          </View>

          {selectedLog && selectedLog.status === 'completed' && selectedSummary ? (
            <>
              <Text style={styles.detailTitle}>{selectedLog.title}</Text>
              <View style={styles.summaryPillsRow}>
                <View style={styles.summaryPill}>
                  <Ionicons name="checkmark-done" size={13} color={COLORS.successDark} />
                  <Text style={[styles.summaryPillText, TABULAR_NUMS]}>
                    {selectedSummary.completedSets}/{selectedSummary.totalSets} 组
                  </Text>
                </View>
                {selectedSummary.totalVolumeKg > 0 && (
                  <View style={styles.summaryPill}>
                    <Ionicons name="barbell-outline" size={13} color={COLORS.primaryDark} />
                    <Text style={[styles.summaryPillText, TABULAR_NUMS]}>
                      总容量 {Math.round(selectedSummary.totalVolumeKg)} kg
                    </Text>
                  </View>
                )}
                {selectedSummary.totalDurationSec > 0 && (
                  <View style={styles.summaryPill}>
                    <Ionicons name="time-outline" size={13} color={COLORS.blue} />
                    <Text style={[styles.summaryPillText, TABULAR_NUMS]}>
                      {formatDurationLabel(selectedSummary.totalDurationSec)}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.detailExercisesList}>
                {selectedLog.exercises.map((ex) => {
                  const cat = CATEGORY_MAP[ex.category];
                  const doneSets = ex.sets.filter((s) => s.completed);
                  return (
                    <View key={ex.id} style={styles.detailExItem}>
                      <View style={[styles.detailExStripe, { backgroundColor: cat.color }]} />
                      <View style={{ flex: 1 }}>
                        <View style={styles.detailExHead}>
                          <Text style={styles.detailExName}>
                            {cat.emoji} {ex.exerciseName}
                          </Text>
                          <Text style={[styles.detailExCount, TABULAR_NUMS]}>
                            {doneSets.length}/{ex.sets.length} 组
                          </Text>
                        </View>
                        <View style={styles.setChipsRow}>
                          {ex.sets.map((s, idx) => (
                            <View
                              key={s.id}
                              style={[styles.setMiniChip, s.completed && styles.setMiniChipDone]}
                            >
                              <Text
                                style={[
                                  styles.setMiniText,
                                  TABULAR_NUMS,
                                  s.completed && styles.setMiniTextDone,
                                ]}
                              >
                                {idx + 1}:{' '}
                                {ex.metricType === 'duration'
                                  ? formatDurationLabel(s.durationSec ?? 0)
                                  : `${s.weightKg ?? 0}kg×${s.reps ?? 0}`}
                              </Text>
                            </View>
                          ))}
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            </>
          ) : selectedLog?.status === 'rest' ? (
            <Text style={styles.emptyDetailText}>这一天安排了休息与恢复，养精蓄锐！</Text>
          ) : (
            <View>
              <Text style={styles.emptyDetailText}>这一天还没有打卡记录。</Text>
              {selectedDate === todayDate && (
                <Pressable
                  onPress={() => router.push('/(tabs)')}
                  style={styles.goTodayBtn}
                >
                  <Text style={styles.goTodayBtnText}>去「今日」开始打卡 →</Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      </ScrollView>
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
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 23,
    fontWeight: '900',
    color: COLORS.ink,
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    marginTop: 2,
    fontWeight: '600',
  },
  monthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  monthPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  content: {
    paddingHorizontal: 14,
    paddingBottom: 32,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  statCard: {
    ...SHADOW_CARD,
    flex: 1,
    paddingVertical: 13,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  statIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '900',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  calendarCard: {
    ...SHADOW_CARD,
    padding: 14,
    marginBottom: 14,
  },
  calNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  navIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  todayJumpBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayJumpText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.primaryDark,
  },
  calMonthTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.ink,
  },
  weekHeaderRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekHeaderText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '800',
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
  dayCircle: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleChecked: {
    backgroundColor: COLORS.primary,
    borderBottomWidth: 2.5,
    borderBottomColor: COLORS.primaryDark,
  },
  dayCircleRest: {
    backgroundColor: '#E2E8F0',
  },
  dayCircleToday: {
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  dayCircleSelected: {
    borderWidth: 2.5,
    borderColor: COLORS.ink,
  },
  dayNum: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
  },
  dayNumChecked: {
    color: COLORS.white,
    fontWeight: '900',
    fontSize: 12,
  },
  dayNumToday: {
    color: COLORS.primaryDark,
    fontWeight: '900',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 18,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F2EFE8',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  detailCard: {
    ...SHADOW_CARD,
    padding: 15,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  detailDate: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.ink,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusBadgeDone: {
    backgroundColor: COLORS.successSoft,
  },
  statusBadgeRest: {
    backgroundColor: '#E2E8F0',
  },
  statusBadgeEmpty: {
    backgroundColor: COLORS.surfaceMuted,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  detailTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.ink,
    marginBottom: 10,
  },
  summaryPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 12,
  },
  summaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.cardSoft,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.ink,
  },
  detailExercisesList: {
    gap: 9,
  },
  detailExItem: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: COLORS.cardSoft,
    borderRadius: 14,
    padding: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  detailExStripe: {
    width: 4,
    borderRadius: 2,
  },
  detailExHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 7,
  },
  detailExName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
  detailExCount: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.successDark,
  },
  setChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  setMiniChip: {
    backgroundColor: COLORS.white,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  setMiniChipDone: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.successBorder,
  },
  setMiniText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkMuted,
  },
  setMiniTextDone: {
    color: COLORS.successDark,
  },
  emptyDetailText: {
    fontSize: 13,
    color: COLORS.inkSecondary,
    paddingVertical: 6,
  },
  goTodayBtn: {
    marginTop: 10,
    backgroundColor: COLORS.primarySoft,
    borderRadius: 13,
    paddingVertical: 11,
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: COLORS.primaryBorder,
  },
  goTodayBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
});
