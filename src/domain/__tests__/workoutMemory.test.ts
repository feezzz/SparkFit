import { describe, expect, it } from 'vitest';
import type { DailyWorkoutLog, WorkoutExerciseLog, WorkoutSetLog } from '../../types/fitness';
import { getExerciseMemory, getTrailing7DaysActivity } from '../workoutMemory';

function exercise(
  exerciseId: string,
  sets: Omit<WorkoutSetLog, 'id'>[],
  metricType: WorkoutExerciseLog['metricType'] = 'strength'
): WorkoutExerciseLog {
  return {
    id: `entry_${exerciseId}`,
    exerciseId,
    exerciseName: exerciseId,
    category: metricType === 'strength' ? 'chest' : 'cardio',
    metricType,
    sets: sets.map((set, i) => ({ id: `set_${i}`, ...set })),
  };
}

function day(
  date: string,
  status: DailyWorkoutLog['status'],
  ...exercises: WorkoutExerciseLog[]
): DailyWorkoutLog {
  return { date, status, title: '训练', exercises, isCustomOverride: false };
}

const bench = exercise('bench', [
  { weightKg: 52.5, reps: 5, completed: true },
  { weightKg: 100, reps: 2, completed: false },
  { weightKg: 40, reps: 8, completed: true },
]);
const run = exercise('run', [
  { durationSec: 180, completed: true },
  { durationSec: 120, completed: false },
  { durationSec: 60, completed: true },
], 'duration');
const heavy = exercise('bench', [{ weightKg: 80, reps: 3, completed: true }]);
const other = exercise('row', [{ weightKg: 110, reps: 2, completed: true }]);

describe('getExerciseMemory', () => {
  it('keeps only the latest completed sets in order and finds the best weight across dates', () => {
    const logs = {
      '2026-12-27': day('2026-12-27', 'completed', bench, other),
      '2026-12-23': day('2026-12-23', 'completed', heavy),
      '2026-12-28': day('2026-12-28', 'completed', other),
      '2026-12-29': day('2026-12-29', 'completed', exercise('bench', [
        { weightKg: 120, reps: 1, completed: false },
      ])),
    };
    expect(getExerciseMemory(logs, 'bench')).toEqual({
      lastDate: '2026-12-27',
      lastSets: [{ weightKg: 52.5, reps: 5 }, { weightKg: 40, reps: 8 }],
      bestWeightKg: 80,
      lastTotalVolumeKg: 582.5,
    });
  });

  it('excludes the cutoff day and future days from both history and the personal best', () => {
    const logs = {
      '2026-12-29': day('2026-12-29', 'completed', bench),
      '2026-12-30': day('2026-12-30', 'completed', heavy),
      '2026-12-31': day('2026-12-31', 'completed', heavy),
    };
    expect(getExerciseMemory(logs, 'bench', '2026-12-30')).toMatchObject({
      lastDate: '2026-12-29',
      bestWeightKg: 52.5,
    });
    expect(getExerciseMemory(logs, 'bench', '2026-12-29')).toBeNull();
  });

  it('ignores unchecked days, rest days, empty exercises and unrelated sets', () => {
    const logs = {
      '2026-12-26': day('2026-12-26', 'planned', heavy),
      '2026-12-27': day('2026-12-27', 'rest', heavy),
      '2026-12-28': day('2026-12-28', 'completed', exercise('bench', []), other),
    };
    expect(getExerciseMemory(logs, 'bench')).toBeNull();
    expect(getExerciseMemory({}, 'bench')).toBeNull();
  });

  it('combines repeated blocks of the same exercise in workout order', () => {
    const second = { ...heavy, id: 'second_block' };
    const logs = { '2026-12-31': day('2026-12-31', 'completed', bench, other, second) };
    expect(getExerciseMemory(logs, 'bench')).toEqual({
      lastDate: '2026-12-31',
      lastSets: [{ weightKg: 52.5, reps: 5 }, { weightKg: 40, reps: 8 }, { weightKg: 80, reps: 3 }],
      bestWeightKg: 80,
      lastTotalVolumeKg: 822.5,
    });
  });

  it('preserves cardio durations without counting strength volume', () => {
    const logs = { '2026-12-31': day('2026-12-31', 'completed', bench, run) };
    expect(getExerciseMemory(logs, 'run')).toEqual({
      lastDate: '2026-12-31',
      lastSets: [{ durationSec: 180 }, { durationSec: 60 }],
      bestWeightKg: 0,
      lastTotalVolumeKg: 0,
    });
  });
});

describe('getTrailing7DaysActivity', () => {
  it('ends on the reference day and counts only checked-in sets across the new year', () => {
    const logs = {
      '2026-12-26': day('2026-12-26', 'completed', heavy),
      '2026-12-27': day('2026-12-27', 'completed', bench, run, other),
      '2026-12-28': day('2026-12-28', 'rest'),
      '2026-12-29': day('2026-12-29', 'planned', heavy),
      '2026-12-31': day('2026-12-31', 'completed'),
      '2027-01-02': day('2027-01-02', 'completed', run),
      '2027-01-03': day('2027-01-03', 'completed', heavy),
    };
    expect(getTrailing7DaysActivity(logs, '2027-01-02')).toEqual([
      { date: '2026-12-27', shortLabel: '日', status: 'completed', completedSets: 5, volumeKg: 802.5 },
      { date: '2026-12-28', shortLabel: '一', status: 'rest', completedSets: 0, volumeKg: 0 },
      { date: '2026-12-29', shortLabel: '二', status: 'none', completedSets: 0, volumeKg: 0 },
      { date: '2026-12-30', shortLabel: '三', status: 'none', completedSets: 0, volumeKg: 0 },
      { date: '2026-12-31', shortLabel: '四', status: 'completed', completedSets: 0, volumeKg: 0 },
      { date: '2027-01-01', shortLabel: '五', status: 'none', completedSets: 0, volumeKg: 0 },
      { date: '2027-01-02', shortLabel: '六', status: 'completed', completedSets: 2, volumeKg: 0 },
    ]);
  });

  it('fills a missing week including leap day', () => {
    const week = getTrailing7DaysActivity({}, '2024-03-02');
    expect(week.map((bucket) => bucket.date)).toEqual([
      '2024-02-25', '2024-02-26', '2024-02-27', '2024-02-28',
      '2024-02-29', '2024-03-01', '2024-03-02',
    ]);
    expect(week.every((bucket) => bucket.status === 'none')).toBe(true);
  });
});
