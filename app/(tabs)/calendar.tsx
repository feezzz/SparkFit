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
import { CATEGORY_MAP, COLORS, DUO_CARD, TABULAR_NUMS } from '../../src/theme/tokens';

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
        <Text style={styles.headerTitle}>日历</Text>
        <View style={styles.monthPill}>
          <Ionicons name="flame" size={14} color={COLORS.primaryDark} />
          <Text style={[styles.monthPillText, TABULAR_NUMS]}>本月 {monthCheckInCount} 天</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* 3 Chunky Duo Stat Cards */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { borderColor: COLORS.blueBorder, borderBottomColor: COLORS.blue }]}>
            <Ionicons name="calendar" size={20} color={COLORS.blue} />
            <Text style={[styles.statNum, TABULAR_NUMS]}>{stats.totalCheckInDays}</Text>
            <Text style={styles.statTag}>累计</Text>
          </View>

          <View style={[styles.statCard, { borderColor: COLORS.primaryBorder, borderBottomColor: COLORS.primary }]}>
            <Ionicons name="flame" size={20} color={COLORS.primary} />
            <Text style={[styles.statNum, TABULAR_NUMS, { color: COLORS.primaryDark }]}>
              {stats.currentStreak}
            </Text>
            <Text style={styles.statTag}>连击</Text>
          </View>

          <View style={[styles.statCard, { borderColor: COLORS.goldBorder, borderBottomColor: COLORS.gold }]}>
            <Ionicons name="trophy" size={20} color={COLORS.goldDark} />
            <Text style={[styles.statNum, TABULAR_NUMS, { color: COLORS.goldDark }]}>
              {stats.longestStreak}
            </Text>
            <Text style={styles.statTag}>最长</Text>
          </View>
        </View>

        {/* Duolingo Flame Calendar */}
        <View style={styles.calendarCard}>
          <View style={styles.calNavRow}>
            <Pressable onPress={goPrevMonth} style={styles.navBtn}>
              <Ionicons name="chevron-back" size={18} color={COLORS.ink} />
            </Pressable>
            <Text style={[styles.calTitle, TABULAR_NUMS]}>
              {viewYear}年{viewMonth}月
            </Text>
            <View style={styles.navRight}>
              <Pressable onPress={goToday} style={styles.todayBtn}>
                <Text style={styles.todayBtnText}>今</Text>
              </Pressable>
              <Pressable onPress={goNextMonth} style={styles.navBtn}>
                <Ionicons name="chevron-forward" size={18} color={COLORS.ink} />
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
              const isRest = log?.status === 'rest';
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
                      styles.dayTile,
                      isChecked && styles.dayTileChecked,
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
                    {isChecked && <Ionicons name="flame" size={9} color="#FFF3DC" />}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Crisp Selected Day Card */}
        <View style={styles.detailCard}>
          <View style={styles.detailTop}>
            <Text style={styles.detailDate}>{formatFriendlyDate(selectedDate)}</Text>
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
              <Text
                style={[
                  styles.statusChipText,
                  selectedLog?.status === 'completed'
                    ? { color: COLORS.duoGreenDark }
                    : { color: COLORS.inkSecondary },
                ]}
              >
                {selectedLog?.status === 'completed'
                  ? '✓ 已打卡'
                  : selectedLog?.status === 'rest'
                    ? '🌙 休息'
                    : '未打卡'}
              </Text>
            </View>
          </View>

          {selectedLog && selectedLog.status === 'completed' && selectedSummary ? (
            <>
              <Text style={styles.detailTitle}>{selectedLog.title}</Text>
              <View style={styles.kpiRow}>
                <View style={styles.kpiPill}>
                  <Text style={[styles.kpiText, TABULAR_NUMS]}>
                    ✓ {selectedSummary.completedSets}/{selectedSummary.totalSets} 组
                  </Text>
                </View>
                {selectedSummary.totalVolumeKg > 0 && (
                  <View style={styles.kpiPill}>
                    <Text style={[styles.kpiText, TABULAR_NUMS]}>
                      🏋️ {Math.round(selectedSummary.totalVolumeKg)} kg
                    </Text>
                  </View>
                )}
                {selectedSummary.totalDurationSec > 0 && (
                  <View style={styles.kpiPill}>
                    <Text style={[styles.kpiText, TABULAR_NUMS]}>
                      ⏱ {formatDurationLabel(selectedSummary.totalDurationSec)}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.exList}>
                {selectedLog.exercises.map((ex) => {
                  const cat = CATEGORY_MAP[ex.category];
                  return (
                    <View key={ex.id} style={styles.exCard}>
                      <View style={styles.exHead}>
                        <Text style={styles.exName}>
                          {cat.emoji} {ex.exerciseName}
                        </Text>
                        <Text style={[styles.exCount, TABULAR_NUMS]}>
                          {ex.sets.filter((s) => s.completed).length}/{ex.sets.length}
                        </Text>
                      </View>
                      <View style={styles.setChips}>
                        {ex.sets.map((s) => (
                          <View
                            key={s.id}
                            style={[styles.setPill, s.completed && styles.setPillDone]}
                          >
                            <Text
                              style={[
                                styles.setPillText,
                                TABULAR_NUMS,
                                s.completed && styles.setPillTextDone,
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
            </>
          ) : selectedDate === todayDate && selectedLog?.status !== 'rest' ? (
            <Pressable onPress={() => router.push('/(tabs)')} style={styles.goBtn}>
              <Text style={styles.goBtnText}>去打卡 →</Text>
            </Pressable>
          ) : (
            <Text style={styles.emptyText}>
              {selectedLog?.status === 'rest' ? '休息充电中 🌙' : '暂无记录'}
            </Text>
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
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 2,
    borderColor: COLORS.primaryBorder,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  monthPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  content: {
    paddingHorizontal: 14,
    paddingBottom: 32,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 14,
  },
  statCard: {
    ...DUO_CARD,
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 2,
  },
  statNum: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  statTag: {
    fontSize: 11,
    fontWeight: '800',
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
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.bg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  todayBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1.5,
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
    fontSize: 16,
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
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayTileChecked: {
    backgroundColor: COLORS.primary,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.primaryDark,
  },
  dayTileRest: {
    backgroundColor: '#E8ECF2',
  },
  dayTileToday: {
    borderWidth: 2,
    borderColor: COLORS.blue,
    backgroundColor: COLORS.blueSoft,
  },
  dayTileSelected: {
    borderWidth: 2.5,
    borderColor: COLORS.inkStrong,
  },
  dayNum: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
  },
  dayNumChecked: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 12,
  },
  dayNumToday: {
    color: COLORS.blueDark,
    fontWeight: '700',
  },
  detailCard: {
    ...DUO_CARD,
    padding: 15,
  },
  detailTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  detailDate: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  chipDone: {
    backgroundColor: COLORS.duoGreenSoft,
  },
  chipRest: {
    backgroundColor: '#E8ECF2',
  },
  chipNone: {
    backgroundColor: COLORS.bg,
  },
  statusChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  detailTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.inkStrong,
    marginBottom: 10,
  },
  kpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  kpiPill: {
    backgroundColor: COLORS.bg,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  kpiText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.inkStrong,
  },
  exList: {
    gap: 8,
  },
  exCard: {
    backgroundColor: COLORS.bg,
    borderRadius: 14,
    padding: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  exHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  exName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  exCount: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.duoGreenDark,
  },
  setChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  setPill: {
    backgroundColor: COLORS.white,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  setPillDone: {
    backgroundColor: COLORS.duoGreenSoft,
    borderColor: COLORS.duoGreenBorder,
  },
  setPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.inkMuted,
  },
  setPillTextDone: {
    color: COLORS.duoGreenDark,
  },
  goBtn: {
    marginTop: 6,
    backgroundColor: COLORS.duoGreen,
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: 'center',
    borderBottomWidth: 4,
    borderBottomColor: COLORS.duoGreenDark,
  },
  goBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
  emptyText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkMuted,
    paddingVertical: 4,
  },
});
