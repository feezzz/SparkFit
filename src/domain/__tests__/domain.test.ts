import { describe, expect, it } from 'vitest';
import { PRESET_EXERCISES } from '../../data/presetExercises';
import { PRESET_PLANS } from '../../data/presetPlans';
import type { AppDataState, DailyWorkoutLog } from '../../types/fitness';
import { parseAndValidateBackup, serializeBackup } from '../backup';
import {
  addDays,
  diffDays,
  formatDurationLabel,
  getMonthCalendarGrid,
  getWeekdayIndexMon0,
} from '../dateUtils';
import {
  calculateLevelFromXp,
  calculateStreaks,
  computeGamificationStats,
  reconcileUnlockedBadges,
} from '../gamification';
import {
  buildDailyLogFromPlanDay,
  resolveDailyWorkoutLog,
  resolvePlanDayForDate,
  summarizeLogProgress,
} from '../planResolver';

function makeCompletedLog(date: string, setsDone = 4, weightKg = 50, reps = 10): DailyWorkoutLog {
  return {
    date,
    title: '力量训练',
    status: 'completed',
    checkedInAt: `${date}T12:00:00.000Z`,
    isCustomOverride: false,
    exercises: [
      {
        id: `wex_${date}`,
        exerciseId: 'ex_bench_press',
        exerciseName: '平板杠铃卧推',
        category: 'chest',
        metricType: 'strength',
        sets: Array.from({ length: setsDone }, (_, idx) => ({
          id: `s_${idx}`,
          weightKg,
          reps,
          completed: true,
        })),
      },
    ],
  };
}

function makeBaseState(logs: Record<string, DailyWorkoutLog> = {}): AppDataState {
  return {
    schemaVersion: 1,
    profile: {
      nickname: '测试健儿',
      avatarId: 'flame',
      activePlanId: 'plan_ppl_weekly',
      activeCycleDayIndex: 0,
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    exercises: PRESET_EXERCISES,
    plans: PRESET_PLANS,
    logs,
    unlockedBadges: {},
  };
}

describe('dateUtils', () => {
  it('computes Monday-first weekday indices accurately', () => {
    // 2026-12-28 is Monday, 2026-12-31 is Thursday, 2027-01-03 is Sunday
    expect(getWeekdayIndexMon0('2026-12-28')).toBe(0);
    expect(getWeekdayIndexMon0('2026-12-31')).toBe(3);
    expect(getWeekdayIndexMon0('2027-01-03')).toBe(6);
  });

  it('adds and diffs calendar days across year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(diffDays('2026-12-30', '2027-01-02')).toBe(3);
  });

  it('builds a full 7-column month grid for December 2026', () => {
    const grid = getMonthCalendarGrid(2026, 12);
    expect(grid.length % 7).toBe(0);
    const nonNull = grid.filter((c) => c.dateStr !== null);
    expect(nonNull).toHaveLength(31);
    expect(nonNull[0]?.dateStr).toBe('2026-12-01');
    expect(nonNull[30]?.dateStr).toBe('2026-12-31');
  });

  it('formats durations nicely in Chinese', () => {
    expect(formatDurationLabel(45)).toBe('45秒');
    expect(formatDurationLabel(180)).toBe('3分钟');
    expect(formatDurationLabel(125)).toBe('2分5秒');
  });
});

describe('preset content & planResolver', () => {
  it('provides preset exercises covering all 8 categories and valid plan references', () => {
    const categories = new Set(PRESET_EXERCISES.map((e) => e.category));
    expect(categories.size).toBe(8);

    const exIds = new Set(PRESET_EXERCISES.map((e) => e.id));
    for (const plan of PRESET_PLANS) {
      for (const day of plan.days) {
        for (const item of day.exercises) {
          expect(exIds.has(item.exerciseId)).toBe(true);
        }
      }
    }
  });

  it('resolves weekly plan days and cycle plan days accurately', () => {
    const weeklyPlan = PRESET_PLANS.find((p) => p.id === 'plan_ppl_weekly')!;
    const thursday = resolvePlanDayForDate(weeklyPlan, '2026-12-31', 0);
    expect(thursday?.dayIndex).toBe(3);
    expect(thursday?.isRestDay).toBe(false);

    const cyclePlan = PRESET_PLANS.find((p) => p.id === 'plan_strength_4day_cycle')!;
    expect(resolvePlanDayForDate(cyclePlan, '2026-12-31', 1)?.dayIndex).toBe(1);
    expect(resolvePlanDayForDate(cyclePlan, '2026-12-31', 5)?.dayIndex).toBe(1);
  });

  it('preserves existing custom daily log over active plan', () => {
    const customLog = makeCompletedLog('2026-12-31', 3);
    const state = makeBaseState({ '2026-12-31': customLog });
    const resolved = resolveDailyWorkoutLog({
      date: '2026-12-31',
      logs: state.logs,
      plans: state.plans,
      exercises: state.exercises,
      profile: state.profile,
    });
    expect(resolved).toBe(customLog);
  });

  it('summarizes completed sets, strength volume and duration accurately', () => {
    const weeklyPlan = PRESET_PLANS.find((p) => p.id === 'plan_ppl_weekly')!;
    const log = buildDailyLogFromPlanDay({
      date: '2026-12-31',
      plan: weeklyPlan,
      planDay: weeklyPlan.days[3],
      exercisesLibrary: PRESET_EXERCISES,
    });
    log.exercises[0].sets[0].completed = true; // 50kg x 8 reps = 400kg
    log.exercises[4].sets[0].completed = true; // 240s stretch

    const summary = summarizeLogProgress(log);
    expect(summary.completedSets).toBe(2);
    expect(summary.totalVolumeKg).toBe(400);
    expect(summary.totalDurationSec).toBe(240);
  });
});

describe('gamification engine', () => {
  it('keeps active streak alive when yesterday is completed and today is pending', () => {
    const result = calculateStreaks(['2026-12-28', '2026-12-29', '2026-12-30'], '2026-12-31');
    expect(result.currentStreak).toBe(3);
    expect(result.longestStreak).toBe(3);
  });

  it('resets current streak to 0 if gap >= 2 days while retaining longest streak', () => {
    const result = calculateStreaks(
      ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-28'],
      '2026-12-31'
    );
    expect(result.currentStreak).toBe(0);
    expect(result.longestStreak).toBe(4);
  });

  it('calculates progressive XP levels and unlocks badges deterministically', () => {
    const levelInfo = calculateLevelFromXp(120); // Lv1 needs 100 -> Lv2 with 20/160
    expect(levelInfo.level).toBe(2);
    expect(levelInfo.xpIntoCurrentLevel).toBe(20);
    expect(levelInfo.xpForNextLevel).toBe(160);

    const state = makeBaseState({
      '2026-12-29': makeCompletedLog('2026-12-29', 6, 60, 10), // 50 + 30 + 10 = 90
      '2026-12-30': makeCompletedLog('2026-12-30', 6, 60, 10), // 50 + 30 + 20 = 100
      '2026-12-31': makeCompletedLog('2026-12-31', 6, 60, 10), // 50 + 30 + 30 = 110 -> total 300 XP
    });

    const stats = computeGamificationStats(state, '2026-12-31');
    expect(stats.totalXp).toBe(300);
    expect(stats.totalCheckInDays).toBe(3);
    expect(stats.currentStreak).toBe(3);
    expect(stats.totalStrengthVolumeKg).toBe(10800);

    const reconciled = reconcileUnlockedBadges(state, '2026-12-31T12:00:00.000Z', '2026-12-31');
    const newlyIds = reconciled.newlyUnlocked.map((b) => b.id);
    expect(newlyIds).toContain('first_checkin');
    expect(newlyIds).toContain('streak_3');
    expect(newlyIds).toContain('volume_10k');
  });
});

describe('backup serializer & validator', () => {
  it('round-trips a full AppDataState backup cleanly', () => {
    const original = makeBaseState({
      '2026-12-31': makeCompletedLog('2026-12-31', 4, 40, 12),
    });
    const json = serializeBackup(original, '2026-12-31T08:00:00.000Z');
    const parsed = parseAndValidateBackup(json);

    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.profile.nickname).toBe('测试健儿');
      expect(parsed.data.logs['2026-12-31']?.status).toBe('completed');
      expect(parsed.data.exercises.length).toBe(PRESET_EXERCISES.length);
    }
  });

  it('rejects malformed JSON and invalid schemas safely', () => {
    expect(parseAndValidateBackup('')).toEqual(expect.objectContaining({ ok: false }));
    expect(parseAndValidateBackup('{not json')).toEqual(expect.objectContaining({ ok: false }));
    expect(
      parseAndValidateBackup(JSON.stringify({ appName: 'OtherApp', schemaVersion: 1, data: {} }))
    ).toEqual(expect.objectContaining({ ok: false }));
    expect(
      parseAndValidateBackup(
        JSON.stringify({
          appName: 'SparkFit',
          schemaVersion: 1,
          data: {
            schemaVersion: 1,
            profile: { nickname: 'A', avatarId: 'flame', activeCycleDayIndex: 0 },
            exercises: [{ id: 'bad', name: '', category: 'invalid' }],
            plans: [],
            logs: {},
          },
        })
      )
    ).toEqual(expect.objectContaining({ ok: false }));
  });
});
