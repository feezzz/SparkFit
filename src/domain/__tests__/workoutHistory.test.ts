import { act, createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryStorageAdapter } from '../../storage/storageAdapter';
import {
  createInitialAppData,
  FitnessProvider,
  useFitness,
  type FitnessContextValue,
} from '../../store/FitnessContext';
import type { DailyLogStatus, DailyWorkoutLog, Exercise, WorkoutExerciseLog } from '../../types/fitness';
import { parseAndValidateBackup, serializeBackup } from '../backup';
import { computeGamificationStats } from '../gamification';
import { createExerciseLogFromExercise, resolveDailyWorkoutLog } from '../planResolver';
import {
  applyTodayCheckIn,
  buildWorkoutHistory,
  buildWorkoutHistoryEntry,
  extractPracticedExercises,
  getTodayPracticedSummary,
  groupWorkoutHistoryByMonth,
} from '../workoutHistory';

const appState = vi.hoisted(() => ({
  addEventListener: vi.fn((_event: string, _listener: (state: string) => void) => ({ remove: vi.fn() })),
}));
vi.mock('react-native', () => ({ AppState: appState, Platform: { OS: 'web' } }));
vi.mock('expo-haptics', () => ({}));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: {} }));

const today = '2026-12-31';
const now = '2026-12-31T08:00:00.000Z';
const later = '2026-12-31T10:00:00.000Z';
const bench: Exercise = {
  id: 'bench', name: 'Bench Press', category: 'chest', metricType: 'strength',
  defaultSets: 2, defaultWeightKg: 40, defaultReps: 8, isPreset: true, createdAt: now,
};
const plank: Exercise = {
  id: 'plank', name: '平板支撑', category: 'core', metricType: 'duration',
  defaultSets: 1, defaultDurationSec: 90, isPreset: true, createdAt: now,
};

function practiced(exercise: Exercise) {
  return createExerciseLogFromExercise(exercise, undefined, undefined, { markCompleted: true, loggedAt: now });
}

function day(date: string, status: DailyLogStatus, ...exercises: WorkoutExerciseLog[]): DailyWorkoutLog {
  return { date, status, title: 'Gym 训练', exercises, isCustomOverride: false };
}

function initial(...logs: DailyWorkoutLog[]) {
  const state = createInitialAppData(now);
  state.profile.activePlanId = null;
  state.exercises = [bench, plank];
  state.plans = [];
  state.logs = Object.fromEntries(logs.map((log) => [log.date, log]));
  return state;
}

describe('practiced exercise summaries', () => {
  it('counts only completed sets of the correct metric and preserves all set details', () => {
    const strength = practiced(bench);
    strength.sets = [
      { id: 'a', completed: true, weightKg: 42.5, reps: 8, durationSec: 60 },
      { id: 'b', completed: false, weightKg: 100, reps: 10 },
      { id: 'c', completed: true, weightKg: -5, reps: 4 },
      { id: 'd', completed: true, weightKg: 20, reps: -5 },
    ];
    const timer = practiced(plank);
    timer.sets = [
      { id: 'e', completed: true, durationSec: 75, weightKg: 80, reps: 10 },
      { id: 'f', completed: false, durationSec: 120 },
    ];
    const untouched = createExerciseLogFromExercise({ ...bench, category: 'legs' });
    const log = day(today, 'planned', strength, untouched, timer, practiced(bench));
    expect(extractPracticedExercises(log)).toMatchObject([
      {
        exerciseLogId: strength.id, exerciseId: 'bench', exerciseName: 'Bench Press',
        metricType: 'strength', category: 'chest', completedSets: 3, totalSets: 4,
        totalVolumeKg: 340, maxWeightKg: 42.5, totalReps: 12, totalDurationSec: 0,
        loggedAt: now, sets: strength.sets,
      },
      {
        completedSets: 1, totalSets: 2, totalVolumeKg: 0, maxWeightKg: 0,
        totalReps: 0, totalDurationSec: 75, sets: timer.sets,
      },
      { exerciseId: 'bench', completedSets: 2, totalVolumeKg: 640 },
    ]);
    expect(getTodayPracticedSummary(log)).toMatchObject({
      isToday: true, isArchived: false, totalExerciseCount: 4, practicedExerciseCount: 3,
      totalSets: 10, completedSets: 6, totalVolumeKg: 980, totalDurationSec: 75,
      categories: ['chest', 'core'],
    });
  });

  it('keeps old logs without timestamps and ignores empty exercises', () => {
    const legacy = createExerciseLogFromExercise(bench);
    legacy.sets[1].completed = true;
    const log = day(today, 'completed', { ...practiced(plank), sets: [] }, legacy);
    expect(buildWorkoutHistoryEntry(log, '2027-01-01')).toMatchObject({
      isToday: false, isArchived: true, categories: ['chest'],
      practicedExercises: [{ exerciseLogId: legacy.id, totalVolumeKg: 320 }],
    });
  });
});

describe('workout history', () => {
  const { logs } = initial(
    day('2026-12-30', 'planned', practiced(plank)),
    day('2026-12-28', 'rest'),
    day('2026-12-29', 'planned', createExerciseLogFromExercise(bench)),
    day('2026-11-30', 'completed', practiced(bench), practiced(plank)),
    day('2026-12-27', 'completed', createExerciseLogFromExercise(bench)),
    day('2027-01-01', 'planned', practiced(bench)),
    day(today, 'planned', practiced(bench))
  );

  it('retains check-ins with no activity and actual practice without a check-in', () => {
    const entries = buildWorkoutHistory(logs, today);
    expect(entries.map((entry) => entry.date)).toEqual([today, '2026-12-30', '2026-12-27', '2026-11-30']);
    expect(entries[0]).toMatchObject({ isToday: true, status: 'planned', practicedExerciseCount: 1 });
    expect(entries[2]).toMatchObject({ status: 'completed', practicedExerciseCount: 0, totalSets: 2 });
    const archived = buildWorkoutHistory(logs, today, { scope: 'archived' });
    expect(archived).toEqual(entries.slice(1));
    expect(archived[0]).toMatchObject({ isArchived: true, status: 'planned', totalDurationSec: 90 });
  });

  it('combines scope, month, category and case-insensitive title, date or practiced name filters', () => {
    const filtered = buildWorkoutHistory(logs, today, {
      scope: 'archived', monthPrefix: '2026-12', category: 'core', query: '  平板 ',
    });
    expect(filtered.map((entry) => entry.date)).toEqual(['2026-12-30']);
    expect(buildWorkoutHistory(logs, today, { query: '  bENch ' }).map((entry) => entry.date))
      .toEqual([today, '2026-11-30']);
    expect(buildWorkoutHistory(logs, today, { query: '12-27' })).toHaveLength(1);
    expect(buildWorkoutHistory(logs, today, { query: 'GYM', category: 'all' })).toHaveLength(4);
    expect(buildWorkoutHistory(logs, today, { query: '   ', category: 'chest' })).toHaveLength(2);
    expect(buildWorkoutHistory(logs, today, { category: 'legs' })).toEqual([]);
  });

  it('sorts months and days without reordering input and counts only completed days as check-ins', () => {
    const entries = buildWorkoutHistory(logs, '2027-01-01').reverse();
    expect(groupWorkoutHistoryByMonth(entries)).toMatchObject([
      {
        monthKey: '2027-01', year: 2027, month: 1, checkInCount: 0,
        totalPracticedExercises: 1, totalCompletedSets: 2,
      },
      {
        monthKey: '2026-12', year: 2026, month: 12, checkInCount: 1,
        totalPracticedExercises: 2, totalCompletedSets: 3,
        entries: [{ date: today }, { date: '2026-12-30' }, { date: '2026-12-27' }],
      },
      { monthKey: '2026-11', checkInCount: 1, totalPracticedExercises: 2, totalCompletedSets: 3 },
    ]);
    expect(entries[0].date).toBe('2026-11-30');
    expect(groupWorkoutHistoryByMonth([])).toEqual([]);
  });
});

describe('check-in transitions', () => {
  it('checks in without completing the plan or advancing the cycle twice', () => {
    const state = createInitialAppData(now);
    state.profile.activePlanId = 'plan_strength_4day_cycle';
    const current = resolveDailyWorkoutLog({ ...state, date: today });
    const first = applyTodayCheckIn(state, current, now);
    expect(first.celebration).toMatchObject({
      completedSets: 0, practicedExerciseCount: 0, practicedExerciseNames: [],
      xpGained: 60, newlyUnlockedBadges: [{ id: 'first_checkin' }],
    });
    expect(first.celebration.totalSets).toBeGreaterThan(0);
    expect(first.state.logs[today].exercises).toEqual(current.exercises);
    expect(computeGamificationStats(first.state, today).distinctCategoriesTrained).toBe(0);
    expect(first.state.profile.activeCycleDayIndex).toBe(1);
    const repeat = applyTodayCheckIn(first.state, first.state.logs[today], later);
    expect(repeat.state.profile.activeCycleDayIndex).toBe(1);
    expect(repeat.state.logs[today]).toMatchObject({ checkedInAt: now, updatedAt: later });
    expect(repeat.celebration).toMatchObject({ xpGained: 0, newlyUnlockedBadges: [] });
    expect(state.logs).toEqual({});
  });

  it('only auto-completes untouched plans on explicit request', () => {
    const log = day(today, 'planned', createExerciseLogFromExercise(bench), createExerciseLogFromExercise(plank));
    const options = { autoCompleteSets: true };
    const all = applyTodayCheckIn(initial(log), log, now, options);
    expect(all.celebration).toMatchObject({
      completedSets: 3, totalSets: 3, practicedExerciseNames: ['Bench Press', '平板支撑'], xpGained: 75,
    });
    expect(all.state.logs[today].exercises.map((exercise) => exercise.loggedAt)).toEqual([now, now]);
    log.exercises[0].sets[0].completed = true;
    const partial = applyTodayCheckIn(initial(log), log, later, options);
    expect(partial.celebration).toMatchObject({
      completedSets: 1, totalSets: 3, practicedExerciseNames: ['Bench Press'], xpGained: 65,
    });
    expect(computeGamificationStats(partial.state, today).distinctCategoriesTrained).toBe(1);
  });

  it('records an empty rest-day check-in and keeps it in the archive', () => {
    const rest = day(today, 'rest');
    const { state } = applyTodayCheckIn(initial(rest), rest, now);
    expect(state.logs[today]).toMatchObject({
      status: 'completed', title: '今日打卡训练', exercises: [], checkedInAt: now, updatedAt: now,
    });
    expect(buildWorkoutHistory(state.logs, '2027-01-01', { scope: 'archived' })).toMatchObject([
      { date: today, practicedExerciseCount: 0, isArchived: true },
    ]);
  });
});

describe('workout history backup', () => {
  it('round-trips timestamps, notes and practice without a check-in in a v1 backup', () => {
    const log = day(today, 'completed', { ...practiced(bench), note: '控制下放速度' });
    log.checkedInAt = now;
    log.updatedAt = later;
    const state = initial(log, day('2026-12-30', 'planned', practiced(plank)));
    const parsed = parseAndValidateBackup(serializeBackup(state, later));
    expect(parsed).toEqual({ ok: true, data: state, exportedAt: later });
    if (parsed.ok) {
      expect(buildWorkoutHistory(parsed.data.logs, '2027-01-01')).toMatchObject([
        { checkedInAt: now, updatedAt: later, practicedExercises: [{ loggedAt: now }] },
        { status: 'planned', totalDurationSec: 90 },
      ]);
    }
  });

  it.each(['updatedAt', 'loggedAt', 'note'])('rejects a non-string %s', (field) => {
    const log = day(today, 'completed', practiced(bench));
    const state = initial(log);
    Object.assign(field === 'updatedAt' ? log : log.exercises[0], { [field]: 123 });
    expect(parseAndValidateBackup(serializeBackup(state)).ok).toBe(false);
  });
});

describe('FitnessProvider', () => {
  let fitness: FitnessContextValue;
  let storage: ReturnType<typeof createMemoryStorageAdapter>;
  let root: { render(node: ReactNode): void; unmount(): void };

  function Probe() {
    fitness = useFitness();
    return null;
  }

  beforeEach(async () => {
    // The probe renders no DOM elements. React DOM only needs an event target for the root.
    const { createRoot } = await vi.importActual<{
      createRoot(container: EventTarget): typeof root;
    }>('react-dom/client');
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('document', new EventTarget());
    vi.stubGlobal('window', { document, HTMLIFrameElement: class {} });
    root = createRoot(Object.assign(new EventTarget(), {
      nodeType: 1, tagName: 'DIV', ownerDocument: document,
    }));
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    vi.setSystemTime(new Date(2026, 11, 31, 12));
    appState.addEventListener.mockClear();
  });

  async function mount(state = initial()) {
    storage = createMemoryStorageAdapter(state);
    await act(async () => {
      root.render(createElement(FitnessProvider, { storage, children: createElement(Probe) }));
    });
    expect(fitness.hydrated).toBe(true);
  }

  afterEach(() => {
    act(() => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('sees check-in, memory-prefilled additions and the real XP in one React batch', async () => {
    const strength = practiced(bench);
    strength.sets = [{ id: 's', completed: true, weightKg: 55, reps: 6 }];
    const timer = practiced(plank);
    timer.sets[0].durationSec = 45;
    await mount(initial(day('2026-12-30', 'completed', strength, timer)));
    const checkedInAt = new Date().toISOString();
    act(() => {
      const first = fitness.completeTodayCheckIn();
      expect(first).toMatchObject({
        practicedExerciseCount: 0, completedSets: 0, xpGained: 70, newTotalXp: 140,
        currentStreak: 2, previousLevel: 1, newLevel: 2, leveledUp: true,
      });
      vi.advanceTimersByTime(1000);
      fitness.addExercisesToToday(['bench', 'plank']);
      fitness.addExercisesToToday(['bench'], { markAsPracticed: false });
      expect(fitness.completeTodayCheckIn()).toMatchObject({
        practicedExerciseCount: 2, practicedExerciseNames: ['Bench Press', '平板支撑'],
        xpGained: 0, newTotalXp: 155, completedSets: 3, totalSets: 5,
      });
    });
    const updatedAt = new Date().toISOString();
    expect(fitness.todayLog).toMatchObject({ status: 'completed', checkedInAt, updatedAt });
    expect(fitness.todayPracticed).toMatchObject({
      practicedExercises: [
        { loggedAt: updatedAt, totalVolumeKg: 660, maxWeightKg: 55, totalReps: 12 },
        { loggedAt: updatedAt, totalDurationSec: 45 },
      ],
    });
    expect(fitness.todayLog.exercises[2].loggedAt).toBeUndefined();
    expect(fitness.historyEntries[0]).toEqual(fitness.todayPracticed);
    expect(fitness.stats.totalXp).toBe(155);
    expect((await storage.load())?.logs[today]).toEqual(fitness.todayLog);
  });

  it('distinguishes pending additions and explicit practice before check-in', async () => {
    await mount(initial(day(today, 'rest')));
    act(() => fitness.addExercisesToToday(['bench']));
    expect(fitness.todayPracticed).toMatchObject({ status: 'planned', completedSets: 0, totalSets: 2 });
    expect(fitness.historyEntries).toEqual([]);
    act(() => fitness.addPracticedExercisesToToday(['plank']));
    expect(fitness.todayPracticed).toMatchObject({ practicedExerciseCount: 1, totalDurationSec: 90 });
    expect(fitness.archivedHistoryEntries).toEqual([]);
    expect(fitness.stats.totalXp).toBe(0);
    act(() => {
      expect(fitness.completeTodayCheckIn()).toMatchObject({
        xpGained: 65, completedSets: 1, totalSets: 3, practicedExerciseNames: ['平板支撑'],
      });
    });
    expect(fitness.stats.distinctCategoriesTrained).toBe(1);
  });

  it('tracks first and last checked sets, whole-exercise toggles and edits after check-in', async () => {
    await mount(initial(day(today, 'planned', createExerciseLogFromExercise(bench))));
    const { id, sets } = fitness.todayLog.exercises[0];
    const first = new Date().toISOString();
    act(() => fitness.toggleSetCompleted(id, sets[0].id));
    expect(fitness.todayLog.exercises[0].loggedAt).toBe(first);
    vi.advanceTimersByTime(1000);
    act(() => fitness.toggleSetCompleted(id, sets[1].id));
    expect(fitness.todayLog.exercises[0].loggedAt).toBe(first);
    act(() => fitness.addSetToExercise(id));
    expect(fitness.todayPracticed).toMatchObject({ completedSets: 2, totalSets: 3 });
    act(() => fitness.toggleExerciseCompleted(id));
    expect(fitness.todayLog.exercises[0].loggedAt).toBe(new Date().toISOString());
    expect(fitness.todayPracticed.completedSets).toBe(3);
    act(() => {
      fitness.completeTodayCheckIn();
      fitness.addSetToExercise(id);
    });
    expect(fitness.todayPracticed).toMatchObject({ completedSets: 4, totalSets: 4 });
    vi.advanceTimersByTime(1000);
    act(() => fitness.updateSetValue(id, sets[0].id, { weightKg: 60, reps: 10 }));
    expect(fitness.todayPracticed).toMatchObject({
      updatedAt: new Date().toISOString(), totalVolumeKg: 1560,
    });
    act(() => fitness.toggleExerciseCompleted(id));
    expect(fitness.todayPracticed.practicedExerciseCount).toBe(0);
    expect(fitness.todayLog.exercises[0].loggedAt).toBeUndefined();
    act(() => {
      fitness.toggleSetCompleted(id, sets[0].id);
      fitness.toggleSetCompleted(id, sets[0].id);
    });
    expect(fitness.todayLog.exercises[0].loggedAt).toBeUndefined();
    act(() => {
      fitness.toggleSetCompleted(id, sets[0].id);
      fitness.addSetToExercise(id);
    });
    expect(fitness.todayPracticed).toMatchObject({ completedSets: 1, totalSets: 5 });
    act(() => fitness.removeSetFromExercise(id, sets[0].id));
    expect(fitness.todayLog.exercises[0].loggedAt).toBeUndefined();
    vi.advanceTimersByTime(1000);
    act(() => fitness.removeExerciseFromToday(id));
    expect(fitness.historyEntries[0]).toMatchObject({
      updatedAt: new Date().toISOString(), totalExerciseCount: 0, status: 'completed',
    });
  });

  it('preserves the first check-in across swaps and rest-day requests', async () => {
    await mount();
    act(() => { fitness.completeTodayCheckIn(); });
    const checkedInAt = new Date().toISOString();
    vi.advanceTimersByTime(1000);
    act(() => {
      fitness.swapTodayWorkout({
        id: 'swap', dayIndex: 0, isRestDay: false, title: '换训练',
        exercises: [{ exerciseId: 'bench', targetSets: 3 }],
      });
      fitness.setTodayRestDay(true);
      fitness.setTodayRestDay(false);
    });
    expect(fitness.todayPracticed).toMatchObject({
      status: 'completed', checkedInAt, updatedAt: new Date().toISOString(),
      title: '换训练', completedSets: 0, totalSets: 3,
    });
  });

  it('unlocks a badge on a post-check-in addition and exports the latest data immediately', async () => {
    await mount();
    act(() => {
      fitness.completeTodayCheckIn();
      const exercise = fitness.createExercise({
        name: '深蹲', category: 'legs', metricType: 'strength',
        defaultSets: 5, defaultWeightKg: 100, defaultReps: 20,
      });
      fitness.addExercisesToToday([exercise.id]);
      const parsed = parseAndValidateBackup(fitness.exportBackupJson());
      expect(parsed).toMatchObject({
        ok: true, data: {
          unlockedBadges: { volume_10k: new Date().toISOString() },
          logs: { [today]: { status: 'completed', exercises: [{ exerciseId: exercise.id }] } },
        },
      });
    });
    expect(fitness.stats).toMatchObject({ totalXp: 85, totalStrengthVolumeKg: 10000 });
  });

  it.each(['active', 'visibilitychange', 'poll'])('archives on %s across the year boundary', async (event) => {
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 30));
    await mount();
    act(() => {
      fitness.completeTodayCheckIn();
      fitness.addExercisesToToday(['bench']);
    });
    const original = fitness.todayLog;
    expect(fitness.archivedHistoryEntries).toEqual([]);
    act(() => {
      vi.advanceTimersByTime(31000);
      if (event === 'active') appState.addEventListener.mock.calls[0][1]('active');
      if (event === 'visibilitychange') document.dispatchEvent(new Event('visibilitychange'));
      if (event === 'poll') vi.advanceTimersByTime(29000);
    });
    expect(fitness.todayDate).toBe('2027-01-01');
    expect(fitness.todayPracticed).toMatchObject({ isToday: true, practicedExerciseCount: 0 });
    expect(fitness.archivedHistoryEntries).toMatchObject([
      { date: today, isToday: false, isArchived: true, completedSets: 2, totalVolumeKg: 640 },
    ]);
    act(() => fitness.addPracticedExercisesToToday(['plank']));
    expect(fitness.data.logs[today]).toEqual(original);
    expect((await storage.load())?.logs[today]).toEqual(original);
    expect(fitness.historyEntries.map((entry) => entry.date)).toEqual(['2027-01-01', today]);
  });

  it('routes edits after midnight to the new day even before a refresh, retaining unchecked practice', async () => {
    await mount();
    act(() => fitness.addPracticedExercisesToToday(['plank']));
    vi.setSystemTime(new Date(2027, 0, 1, 0, 0, 1));
    act(() => {
      expect(fitness.completeTodayCheckIn()).toMatchObject({
        date: '2027-01-01', currentStreak: 1, practicedExerciseCount: 0,
      });
    });
    expect(fitness.archivedHistoryEntries).toMatchObject([
      { date: today, status: 'planned', totalDurationSec: 90 },
    ]);
    expect(fitness.stats.totalCheckInDays).toBe(1);
  });
});
