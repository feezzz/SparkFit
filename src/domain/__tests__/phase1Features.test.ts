import { act, createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemoryStorageAdapter } from '../../storage/storageAdapter';
import {
  createInitialAppData,
  FitnessProvider,
  useFitness,
  type FitnessContextValue,
} from '../../store/FitnessContext';
import type { BodyWeightEntry, DailyWorkoutLog, Exercise, WorkoutExerciseLog } from '../../types/fitness';
import { parseAndValidateBackup, serializeBackup } from '../backup';
import {
  computeBodyWeightSummary,
  deleteBodyWeightEntry,
  normalizeWeightKg,
  upsertBodyWeightEntry,
} from '../bodyWeight';
import { getRecentFrequentExercises, toggleFavoriteExerciseId } from '../exerciseDiscovery';
import { computeGamificationStats } from '../gamification';
import { createExerciseLogFromExercise, resolveDailyWorkoutLog } from '../planResolver';
import {
  applyClearHistoryLogs,
  applyDeleteHistoryDate,
  applyRemoveHistoryExercise,
  applyTodayCheckIn,
  applyUndoTodayCheckIn,
  buildWorkoutHistory,
} from '../workoutHistory';

vi.mock('react-native', () => ({
  AppState: { addEventListener: () => ({ remove: vi.fn() }) },
  Platform: { OS: 'web' },
}));
vi.mock('expo-haptics', () => ({}));
vi.mock('@react-native-async-storage/async-storage', () => ({ default: {} }));

const today = '2026-12-31';
const yesterday = '2026-12-30';
const earlier = '2026-12-29';
const now = '2026-12-31T02:00:00.000Z';
const later = '2026-12-31T03:00:00.000Z';
const bench: Exercise = {
  id: 'bench', name: '卧推', category: 'chest', metricType: 'strength', defaultSets: 1,
  defaultWeightKg: 20, defaultReps: 10, isPreset: true, createdAt: now,
};
const row: Exercise = { ...bench, id: 'row', name: '划船', category: 'back' };
const squat: Exercise = { ...bench, id: 'squat', name: '深蹲', category: 'legs' };
const weight: BodyWeightEntry = {
  id: 'bw_1', date: yesterday, weightKg: 71.4, note: '晨起', updatedAt: now,
};

function practiced(exercise = bench, count = 1) {
  return createExerciseLogFromExercise(exercise, { targetSets: count }, null, {
    markCompleted: true, loggedAt: now,
  });
}

function day(date: string, ...exercises: WorkoutExerciseLog[]): DailyWorkoutLog {
  return { date, title: '力量训练', status: 'completed', checkedInAt: now, exercises, isCustomOverride: false };
}

function initial(...logs: DailyWorkoutLog[]) {
  const state = createInitialAppData(now);
  state.profile.activePlanId = null;
  state.exercises = [bench, row, squat];
  state.plans = [];
  state.logs = Object.fromEntries(logs.map((log) => [log.date, log]));
  return state;
}

describe('undo and history cleanup', () => {
  it('keeps the title, additions and checked sets but revokes the first check-in and its rewards', () => {
    const log = day(today, practiced(), createExerciseLogFromExercise(row));
    log.isCustomOverride = true;
    const before = initial(log);
    before.unlockedBadges = { first_checkin: now };
    const after = applyUndoTodayCheckIn(before, today, 'keep_items', later);
    expect(after.logs[today]).toMatchObject({
      title: log.title, exercises: log.exercises, status: 'planned', updatedAt: later, isCustomOverride: true,
    });
    expect(after.logs[today].checkedInAt).toBeUndefined();
    expect(after.unlockedBadges).toEqual({});
    expect(computeGamificationStats(after, today)).toMatchObject({
      totalCheckInDays: 0, currentStreak: 0, totalXp: 0, level: 1, totalCompletedSets: 0,
    });
    expect(before.logs[today]).toMatchObject({ status: 'completed', checkedInAt: now });
    expect(before.unlockedBadges).toEqual({ first_checkin: now });
  });

  it.each(['keep_items', 'clear_all'] as const)('reverses a wrapped cycle exactly once for %s', (mode) => {
    const state = createInitialAppData(now);
    state.profile.activePlanId = 'plan_strength_4day_cycle';
    state.profile.activeCycleDayIndex = 3;
    const current = resolveDailyWorkoutLog({ ...state, date: today });
    const checked = applyTodayCheckIn(state, current, now).state;
    expect(checked.profile.activeCycleDayIndex).toBe(0);
    const undone = applyUndoTodayCheckIn(checked, today, mode, later);
    expect(undone.profile.activeCycleDayIndex).toBe(3);
    expect(undone.unlockedBadges).toEqual({});
    if (mode === 'clear_all') expect(undone.logs).toEqual({});
    const restored = resolveDailyWorkoutLog({ ...undone, date: today });
    expect(restored.planDayId).toBe(current.planDayId);
    expect(applyTodayCheckIn(undone, restored, later).state.profile.activeCycleDayIndex).toBe(0);
  });

  it('does not rewind custom workouts or replace state for missing history targets', () => {
    const state = createInitialAppData(now);
    state.profile.activePlanId = 'plan_strength_4day_cycle';
    state.profile.activeCycleDayIndex = 2;
    state.logs[today] = { ...day(today), isCustomOverride: true };
    expect(applyUndoTodayCheckIn(state, today, 'clear_all', later).profile.activeCycleDayIndex).toBe(2);
    expect(applyUndoTodayCheckIn(state, yesterday, 'keep_items', later)).toBe(state);
    expect(applyDeleteHistoryDate(state, yesterday, later)).toBe(state);
    expect(applyRemoveHistoryExercise(state, today, 'missing', later)).toBe(state);
  });

  it('breaks streaks, recomputes bonuses and levels, and retains only eligible unlock times', () => {
    const state = initial(day(earlier, practiced()), day(yesterday, practiced()), day(today, practiced()));
    state.unlockedBadges = { first_checkin: now, streak_3: now };
    expect(computeGamificationStats(state, today)).toMatchObject({ currentStreak: 3, totalXp: 225 });
    const gap = applyDeleteHistoryDate(state, yesterday, later);
    expect(Object.keys(gap.logs)).toEqual([earlier, today]);
    expect(computeGamificationStats(gap, today)).toMatchObject({
      currentStreak: 1, longestStreak: 1, totalXp: 130, level: 2,
    });
    expect(gap.unlockedBadges).toEqual({ first_checkin: now });
    const single = applyDeleteHistoryDate(gap, earlier, later);
    expect(computeGamificationStats(single, today)).toMatchObject({ totalXp: 65, level: 1 });
    expect(applyDeleteHistoryDate(single, today, later).unlockedBadges).toEqual({});
  });

  it('removes only the selected block and preserves an empty checked-in day', () => {
    const first = practiced(bench, 50);
    const second = practiced();
    const state = initial(day(yesterday, first, second));
    state.unlockedBadges = { sets_50: now, volume_10k: now };
    const next = applyRemoveHistoryExercise(state, yesterday, first.id, later);
    expect(next.logs[yesterday]).toMatchObject({
      exercises: [second], isCustomOverride: true, updatedAt: later, checkedInAt: now,
    });
    expect(next.unlockedBadges).toEqual({ first_checkin: later });
    expect(state.logs[yesterday].exercises).toHaveLength(2);
    const empty = applyRemoveHistoryExercise(next, yesterday, second.id, later);
    expect(buildWorkoutHistory(empty.logs, today)).toMatchObject([
      { date: yesterday, status: 'completed', practicedExerciseCount: 0 },
    ]);
    expect(computeGamificationStats(empty, today)).toMatchObject({
      totalCheckInDays: 1, currentStreak: 1, totalXp: 60, totalStrengthVolumeKg: 0,
    });
  });

  it('clears only history by default and keeps the library, plans, favorites and creator badge', () => {
    const state = createInitialAppData(now);
    state.profile.activeCycleDayIndex = 2;
    state.exercises.push({ ...bench, isPreset: false });
    state.plans.push({ ...state.plans[0], id: 'my-plan', isPreset: false });
    state.logs[today] = day(today, practiced());
    state.unlockedBadges = { first_checkin: now, custom_creator: now };
    state.bodyWeights = [weight];
    state.favoriteExerciseIds = [bench.id];
    expect(applyClearHistoryLogs(state, later)).toEqual({
      ...state, profile: { ...state.profile, activeCycleDayIndex: 0 },
      logs: {}, unlockedBadges: { custom_creator: now },
    });
    expect(applyClearHistoryLogs(state, later, { includeBodyWeights: true }).bodyWeights).toEqual([]);
    expect(state.bodyWeights).toEqual([weight]);
  });
});

describe('exercise discovery', () => {
  it('prepends a new favorite and removes duplicates without mutating the list', () => {
    const ids = ['row', 'bench', 'row'];
    expect(toggleFavoriteExerciseId(undefined, 'bench')).toEqual(['bench']);
    expect(toggleFavoriteExerciseId(ids, 'squat')).toEqual(['squat', 'row', 'bench']);
    expect(toggleFavoriteExerciseId(ids, 'row')).toEqual(['bench']);
    expect(ids).toEqual(['row', 'bench', 'row']);
  });

  it('ranks distinct practice days before recency, including partial work and excluding deleted items', () => {
    const retired = { ...row, id: 'retired' };
    const untouched = { ...row, id: 'untouched' };
    const partial = practiced(squat, 2);
    partial.sets[0].completed = false;
    const state = initial(
      { ...day(today, partial, practiced(squat), practiced(retired)), status: 'planned', checkedInAt: undefined },
      day(earlier, practiced(bench), practiced(retired)),
      day(yesterday, practiced(bench), practiced(row), createExerciseLogFromExercise(untouched))
    );
    const library = [untouched, row, squat, bench];
    expect(getRecentFrequentExercises(state.logs, library)).toEqual([bench, squat, row]);
    expect(getRecentFrequentExercises(state.logs, library, 2)).toEqual([bench, squat]);
    expect(getRecentFrequentExercises(state.logs, library, 0)).toEqual([]);
  });

  it('limits exact ties to eight entries in library order', () => {
    const library = Array.from({ length: 10 }, (_, i) => ({ ...bench, id: String(i) }));
    const log = day(today, ...[...library].reverse().map((exercise) => practiced(exercise)));
    expect(getRecentFrequentExercises({ [today]: log }, library)).toEqual(library.slice(0, 8));
  });
});

describe('body weight', () => {
  it('clamps, rounds and updates one local date in place by ID, newest date first', () => {
    expect([10, 61.27, 310].map(normalizeWeightKg)).toEqual([20, 61.3, 300]);
    const first = upsertBodyWeightEntry(undefined, { date: today, weightKg: 70.28, note: '晨起' }, now);
    expect(first[0]).toMatchObject({ id: expect.stringMatching(/^bw_/), weightKg: 70.3, note: '晨起' });
    const backfilled = upsertBodyWeightEntry(first, { date: earlier, weightKg: 72 }, now);
    const updated = upsertBodyWeightEntry(backfilled, { date: today, weightKg: 70.12, note: '晚间' }, later);
    expect(updated).toEqual([
      { id: first[0].id, date: today, weightKg: 70.1, note: '晚间', updatedAt: later },
      backfilled[1],
    ]);
    expect(first[0].weightKg).toBe(70.3);
    expect(deleteBodyWeightEntry(updated, earlier)).toEqual([updated[0]]);
    expect(deleteBodyWeightEntry(updated, first[0].id)).toEqual([backfilled[1]]);
    expect(deleteBodyWeightEntry(undefined, today)).toEqual([]);
  });

  it('ignores invalid numbers and impossible dates without returning the caller’s array', () => {
    const entries = [weight];
    for (const weightKg of [0, -1, NaN, Infinity, -Infinity]) {
      const next = upsertBodyWeightEntry(entries, { date: yesterday, weightKg }, later);
      expect(next).not.toBe(entries);
      expect(next).toEqual(entries);
    }
    expect(upsertBodyWeightEntry(entries, { date: '2026-02-29', weightKg: 69 }, later)).toEqual(entries);
  });

  it('derives chronological trend, extrema and signed change, including empty and single samples', () => {
    expect(computeBodyWeightSummary(undefined)).toEqual({
      latest: null, previous: null, deltaKg: null, minWeightKg: null, maxWeightKg: null,
      totalRecords: 0, trend: [],
    });
    expect(computeBodyWeightSummary([weight])).toMatchObject({
      latest: weight, previous: null, deltaKg: null, minWeightKg: 71.4, maxWeightKg: 71.4,
    });
    const oldest = { ...weight, id: 'old', date: earlier, weightKg: 69.6 };
    const latest = { ...weight, id: 'new', date: today, weightKg: 70.2 };
    const entries = [latest, oldest, weight];
    expect(computeBodyWeightSummary(entries)).toEqual({
      latest, previous: weight, deltaKg: -1.2, minWeightKg: 69.6, maxWeightKg: 71.4,
      totalRecords: 3, trend: [oldest, weight, latest],
    });
    expect(entries).toEqual([latest, oldest, weight]);
  });
});

describe('version 1 backups', () => {
  it('fills missing lists on import and export of legacy data', () => {
    const legacy = initial();
    delete legacy.favoriteExerciseIds;
    delete legacy.bodyWeights;
    const defaults = { favoriteExerciseIds: [], bodyWeights: [] };
    expect(parseAndValidateBackup(JSON.stringify(legacy))).toMatchObject({ ok: true, data: defaults });
    expect(JSON.parse(serializeBackup(legacy))).toMatchObject({ schemaVersion: 1, data: defaults });
  });

  it('round-trips favorites and complete body weight entries', () => {
    const data = { ...initial(), favoriteExerciseIds: ['row', 'bench'], bodyWeights: [weight] };
    expect(parseAndValidateBackup(serializeBackup(data, later))).toEqual({ ok: true, data, exportedAt: later });
  });

  it.each([
    { favoriteExerciseIds: null }, { favoriteExerciseIds: 'bench' }, { favoriteExerciseIds: ['row', 2] },
    { bodyWeights: null }, { bodyWeights: weight }, { bodyWeights: [weight, null] },
    ...[
      { id: 1 }, { date: '2026-1-2' }, { date: '2026-02-30' }, { weightKg: 0 },
      { weightKg: -2 }, { weightKg: '70' }, { note: 12 }, { updatedAt: null },
    ].map((patch) => ({ bodyWeights: [{ ...weight, ...patch }] })),
  ])('rejects invalid fields %j', (patch) => {
    expect(parseAndValidateBackup(JSON.stringify({ ...initial(), ...patch })).ok).toBe(false);
  });
});
