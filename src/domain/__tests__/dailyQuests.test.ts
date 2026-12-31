import { describe, expect, it } from 'vitest';
import { PRESET_EXERCISES } from '../../data/presetExercises';
import { PRESET_PLANS } from '../../data/presetPlans';
import type { DailyWorkoutLog, Exercise, WorkoutExerciseLog } from '../../types/fitness';
import { computeDailyQuests, computeWeeklyGoalSummary } from '../dailyQuests';
import { createExerciseLogFromExercise, resolveDailyWorkoutLog } from '../planResolver';
import type { ExerciseMemorySnapshot } from '../workoutMemory';

function day(
  date: string,
  status: DailyWorkoutLog['status'],
  ...exercises: WorkoutExerciseLog[]
): DailyWorkoutLog {
  return { date, status, exercises, title: '训练', isCustomOverride: false };
}

function bench(...checks: boolean[]): WorkoutExerciseLog {
  return {
    id: 'bench',
    exerciseId: 'ex_bench_press',
    exerciseName: '卧推',
    category: 'chest',
    metricType: 'strength',
    sets: checks.map((completed, i) => ({ id: `s_${i}`, completed })),
  };
}

describe('computeDailyQuests', () => {
  it('starts an empty day with three pending quests worth 60 XP', () => {
    const result = computeDailyQuests(day('2026-12-31', 'planned'));
    expect(result).toMatchObject({
      completedCount: 0, totalCount: 3, earnedXp: 0, totalPossibleXp: 60,
      quests: [
        { id: 'q_sets_3', icon: 'sets', title: '完成 3 组', target: 3, xpReward: 15 },
        { id: 'q_exercise_1', icon: 'exercise', title: '攻克 1 动作', target: 1, xpReward: 20 },
        { id: 'q_checkin', icon: 'checkin', title: '每日打卡', target: 1, xpReward: 25 },
      ],
    });
    expect(result.quests.every((quest) => !quest.completed && quest.current === 0)).toBe(true);
  });

  it('counts checked sets without rewarding partial or empty exercises', () => {
    const result = computeDailyQuests(day('2026-12-31', 'planned', bench(), bench(true, false, true)));
    expect(result.quests.map((quest) => quest.current)).toEqual([2, 0, 0]);
    expect(result.earnedXp).toBe(0);
  });

  it('rewards three sets across exercises even when neither exercise is finished', () => {
    const result = computeDailyQuests(
      day('2026-12-31', 'planned', bench(true, false), bench(true, true, false))
    );
    expect(result.quests.map((quest) => quest.completed)).toEqual([true, false, false]);
    expect(result.earnedXp).toBe(15);
  });

  it('rewards one finished exercise before three sets or check-in', () => {
    const result = computeDailyQuests(day('2026-12-31', 'planned', bench(false), bench(true)));
    expect(result.quests.map((quest) => quest.current)).toEqual([1, 1, 0]);
    expect(result).toMatchObject({ completedCount: 1, earnedXp: 20 });
  });

  it('awards only check-in XP on an empty completed day', () => {
    expect(computeDailyQuests(day('2026-12-31', 'completed'))).toMatchObject({
      completedCount: 1, earnedXp: 25,
    });
  });

  it('caps both training quests and grants full XP after check-in', () => {
    const result = computeDailyQuests(day('2026-12-31', 'completed', bench(true, true), bench(true, true)));
    expect(result.quests.map((quest) => quest.current)).toEqual([3, 1, 1]);
    expect(result).toMatchObject({ completedCount: 3, earnedXp: 60, totalPossibleXp: 60 });
  });
});

describe('computeWeeklyGoalSummary', () => {
  it('aligns a new-year week and counts only completed days inside it', () => {
    const logs = {
      '2026-12-27': day('2026-12-27', 'completed'),
      '2026-12-28': day('2026-12-28', 'completed'),
      '2026-12-29': day('2026-12-29', 'rest'),
      '2026-12-30': day('2026-12-30', 'planned'),
      '2027-01-01': day('2027-01-01', 'completed'),
      '2027-01-04': day('2027-01-04', 'completed'),
    };
    expect(computeWeeklyGoalSummary(logs, '2027-01-01', 5)).toEqual({
      completedDays: 2,
      targetDays: 5,
      weekDays: [
        { date: '2026-12-28', shortLabel: '一', isToday: false, status: 'completed' },
        { date: '2026-12-29', shortLabel: '二', isToday: false, status: 'rest' },
        { date: '2026-12-30', shortLabel: '三', isToday: false, status: 'none' },
        { date: '2026-12-31', shortLabel: '四', isToday: false, status: 'none' },
        { date: '2027-01-01', shortLabel: '五', isToday: true, status: 'completed' },
        { date: '2027-01-02', shortLabel: '六', isToday: false, status: 'none' },
        { date: '2027-01-03', shortLabel: '日', isToday: false, status: 'none' },
      ],
    });
  });

  it('keeps Sunday in the week spanning leap day and enforces the minimum goal', () => {
    const result = computeWeeklyGoalSummary({}, '2024-03-03');
    expect(result).toMatchObject({ targetDays: 3, completedDays: 0 });
    expect(result.weekDays[0].date).toBe('2024-02-26');
    expect(result.weekDays[3].date).toBe('2024-02-29');
    expect(result.weekDays[6].isToday).toBe(true);
    expect(computeWeeklyGoalSummary({}, '2024-02-26', 0).targetDays).toBe(1);
  });
});

describe('exercise memory prefill', () => {
  const exercise: Exercise = {
    id: 'bench', name: '卧推', category: 'chest', metricType: 'strength',
    defaultSets: 2, defaultReps: 12, defaultWeightKg: 30, isPreset: false, createdAt: '2026-12-01',
  };
  const emptyMemory: ExerciseMemorySnapshot = {
    lastDate: '2026-12-27', lastSets: [], bestWeightKg: 0, lastTotalVolumeKg: 0,
  };

  it('keeps defaults and overrides when memory is omitted, null or empty', () => {
    expect(createExerciseLogFromExercise(exercise).sets).toMatchObject([
      { weightKg: 30, reps: 12 }, { weightKg: 30, reps: 12 },
    ]);
    const overrides = { targetSets: 1, targetWeightKg: 42, targetReps: 8 };
    for (const memory of [undefined, null, emptyMemory]) {
      expect(createExerciseLogFromExercise(exercise, overrides, memory).sets).toMatchObject([
        { weightKg: 42, reps: 8, completed: false },
      ]);
    }
  });

  it('preserves zero weight and falls back per missing field', () => {
    const memory = { ...emptyMemory, lastSets: [{ weightKg: 0 }, { reps: 5 }] };
    const result = createExerciseLogFromExercise(exercise, { targetReps: 9 }, memory);
    expect(result.sets).toMatchObject([{ weightKg: 0, reps: 9 }, { weightKg: 30, reps: 5 }]);
  });

  it('extends the last duration to extra sets without copying completion', () => {
    const timer: Exercise = { ...exercise, metricType: 'duration', defaultDurationSec: 60 };
    const result = createExerciseLogFromExercise(
      timer,
      { targetSets: 3, targetDurationSec: 90 },
      { ...emptyMemory, lastSets: [{ durationSec: 45 }, { durationSec: 30 }] }
    );
    expect(result.sets).toMatchObject([
      { durationSec: 45, completed: false },
      { durationSec: 30, completed: false },
      { durationSec: 30, completed: false },
    ]);
  });

  it('prefills a new plan from earlier completed sets only and preserves a saved edit', () => {
    const previous = bench(true, false, true);
    previous.sets = [
      { id: 'a', weightKg: 52.5, reps: 6, completed: true },
      { id: 'b', weightKg: 65, reps: 2, completed: false },
      { id: 'c', weightKg: 45, reps: 9, completed: true },
    ];
    const params = {
      date: '2026-12-28',
      logs: {
        '2026-12-26': day('2026-12-26', 'completed', previous),
        '2026-12-27': day('2026-12-27', 'planned', bench(true)),
        '2026-12-29': day('2026-12-29', 'completed', bench(true)),
      },
      plans: PRESET_PLANS,
      exercises: PRESET_EXERCISES,
      profile: {
        nickname: '测试', avatarId: 'flame', activePlanId: 'plan_ppl_weekly',
        activeCycleDayIndex: 0, createdAt: '2026-12-01',
      },
    };
    const log = resolveDailyWorkoutLog(params);
    expect(log.exercises[0].sets).toMatchObject([
      { weightKg: 52.5, reps: 6, completed: false },
      { weightKg: 45, reps: 9, completed: false },
      { weightKg: 45, reps: 9, completed: false },
      { weightKg: 45, reps: 9, completed: false },
    ]);
    log.exercises[0].sets[0].weightKg = 55;
    const saved = resolveDailyWorkoutLog({ ...params, logs: { ...params.logs, [log.date]: log } });
    expect(saved.exercises[0].sets[0].weightKg).toBe(55);
  });
});
