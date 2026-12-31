import type { DailyWorkoutLog } from '../types/fitness';
import { addDays, getWeekdayIndexMon0 } from './dateUtils';
import { summarizeLogProgress } from './planResolver';

export interface ExerciseMemorySnapshot {
  lastDate: string;
  lastSets: Array<{ weightKg?: number; reps?: number; durationSec?: number }>;
  bestWeightKg: number;
  lastTotalVolumeKg: number;
}

export function getExerciseMemory(
  logs: Record<string, DailyWorkoutLog>,
  exerciseId: string,
  beforeDate?: string
): ExerciseMemorySnapshot | null {
  let latest: DailyWorkoutLog | undefined;
  let bestWeightKg = 0;

  for (const log of Object.values(logs)) {
    if (log.status !== 'completed' || (beforeDate !== undefined && log.date >= beforeDate)) {
      continue;
    }

    for (const exercise of log.exercises) {
      if (exercise.exerciseId !== exerciseId) continue;
      for (const set of exercise.sets) {
        if (!set.completed) continue;
        if (!latest || log.date > latest.date) latest = log;
        if (exercise.metricType === 'strength') {
          bestWeightKg = Math.max(bestWeightKg, set.weightKg ?? 0);
        }
      }
    }
  }

  if (!latest) return null;

  // A plan can include the same exercise more than once. Keep all blocks in workout order.
  const exercises = latest.exercises.filter((exercise) => exercise.exerciseId === exerciseId);
  const lastSets = exercises.flatMap((exercise) =>
    exercise.sets
      .filter((set) => set.completed)
      .map((set) =>
        exercise.metricType === 'duration'
          ? { durationSec: set.durationSec }
          : { weightKg: set.weightKg, reps: set.reps }
      )
  );

  return {
    lastDate: latest.date,
    lastSets,
    bestWeightKg,
    lastTotalVolumeKg: summarizeLogProgress({ ...latest, exercises }).totalVolumeKg,
  };
}

export interface WeeklyDayBucket {
  date: string;
  shortLabel: string;
  status: 'completed' | 'rest' | 'none';
  completedSets: number;
  volumeKg: number;
}

const WEEKDAY_SHORT = ['一', '二', '三', '四', '五', '六', '日'];

export function getTrailing7DaysActivity(
  logs: Record<string, DailyWorkoutLog>,
  referenceToday: string
): WeeklyDayBucket[] {
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(referenceToday, index - 6);
    const shortLabel = WEEKDAY_SHORT[getWeekdayIndexMon0(date)];
    const log = logs[date];
    if (log?.status !== 'completed') {
      const status = log?.status === 'rest' ? 'rest' : 'none';
      return { date, shortLabel, status, completedSets: 0, volumeKg: 0 };
    }

    const { completedSets, totalVolumeKg } = summarizeLogProgress(log);
    return { date, shortLabel, status: log.status, completedSets, volumeKg: totalVolumeKg };
  });
}
