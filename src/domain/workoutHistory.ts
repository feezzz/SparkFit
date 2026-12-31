import type {
  AppDataState,
  CheckInCelebration,
  DailyWorkoutLog,
  PracticedExerciseSummary,
  WorkoutExerciseLog,
  WorkoutHistoryEntry,
  WorkoutHistoryFilter,
  WorkoutHistoryMonthGroup,
  WorkoutSetLog,
} from '../types/fitness';
import { computeGamificationStats, reconcileUnlockedBadges } from './gamification';
import { summarizeLogProgress } from './planResolver';

export function extractPracticedExercises(log: DailyWorkoutLog): PracticedExerciseSummary[] {
  const practiced: PracticedExerciseSummary[] = [];
  for (const exercise of log.exercises) {
    let completedSets = 0;
    let totalVolumeKg = 0;
    let maxWeightKg = 0;
    let totalReps = 0;
    let totalDurationSec = 0;

    for (const set of exercise.sets) {
      if (set.completed !== true) continue;
      completedSets += 1;
      if (exercise.metricType === 'duration') {
        totalDurationSec += Math.max(0, set.durationSec ?? 0);
      } else {
        const weight = Math.max(0, set.weightKg ?? 0);
        const reps = Math.max(0, set.reps ?? 0);
        totalVolumeKg += weight * reps;
        maxWeightKg = Math.max(maxWeightKg, weight);
        totalReps += reps;
      }
    }

    if (completedSets === 0) continue;
    practiced.push({
      exerciseLogId: exercise.id,
      exerciseId: exercise.exerciseId,
      exerciseName: exercise.exerciseName,
      category: exercise.category,
      metricType: exercise.metricType,
      completedSets,
      totalSets: exercise.sets.length,
      totalVolumeKg,
      maxWeightKg,
      totalReps,
      totalDurationSec,
      loggedAt: exercise.loggedAt,
      sets: exercise.sets,
    });
  }
  return practiced;
}

export function buildWorkoutHistoryEntry(
  log: DailyWorkoutLog,
  referenceToday: string
): WorkoutHistoryEntry {
  const practicedExercises = extractPracticedExercises(log);
  const { completedSets, totalSets, totalVolumeKg, totalDurationSec } = summarizeLogProgress(log);
  return {
    date: log.date,
    title: log.title,
    status: log.status,
    checkedInAt: log.checkedInAt,
    updatedAt: log.updatedAt,
    isArchived: log.date < referenceToday,
    isToday: log.date === referenceToday,
    practicedExercises,
    totalExerciseCount: log.exercises.length,
    practicedExerciseCount: practicedExercises.length,
    completedSets,
    totalSets,
    totalVolumeKg,
    totalDurationSec,
    categories: [...new Set(practicedExercises.map((exercise) => exercise.category))],
  };
}

export function getTodayPracticedSummary(todayLog: DailyWorkoutLog): WorkoutHistoryEntry {
  return buildWorkoutHistoryEntry(todayLog, todayLog.date);
}

function newestFirst(a: WorkoutHistoryEntry, b: WorkoutHistoryEntry): number {
  return b.date.localeCompare(a.date);
}

export function buildWorkoutHistory(
  logs: Record<string, DailyWorkoutLog>,
  referenceToday: string,
  filter: WorkoutHistoryFilter = {}
): WorkoutHistoryEntry[] {
  const query = filter.query?.trim().toLowerCase();
  const entries: WorkoutHistoryEntry[] = [];
  for (const log of Object.values(logs)) {
    if (filter.scope === 'archived' && log.date >= referenceToday) continue;
    if (filter.monthPrefix && !log.date.startsWith(filter.monthPrefix)) continue;

    const entry = buildWorkoutHistoryEntry(log, referenceToday);
    if (entry.status !== 'completed' && (entry.date > referenceToday || !entry.practicedExerciseCount)) {
      continue;
    }
    if (filter.category && filter.category !== 'all' && !entry.categories.includes(filter.category)) {
      continue;
    }
    if (
      query &&
      !entry.title.toLowerCase().includes(query) &&
      !entry.date.includes(query) &&
      !entry.practicedExercises.some((ex) => ex.exerciseName.toLowerCase().includes(query))
    ) {
      continue;
    }
    entries.push(entry);
  }
  return entries.sort(newestFirst);
}

export function groupWorkoutHistoryByMonth(entries: WorkoutHistoryEntry[]): WorkoutHistoryMonthGroup[] {
  const groups: WorkoutHistoryMonthGroup[] = [];
  for (const entry of [...entries].sort(newestFirst)) {
    const monthKey = entry.date.slice(0, 7);
    let group = groups[groups.length - 1];
    if (group?.monthKey !== monthKey) {
      const [year, month] = monthKey.split('-').map(Number);
      group = {
        monthKey,
        year,
        month,
        checkInCount: 0,
        totalPracticedExercises: 0,
        totalCompletedSets: 0,
        entries: [],
      };
      groups.push(group);
    }
    if (entry.status === 'completed') group.checkInCount += 1;
    group.totalPracticedExercises += entry.practicedExerciseCount;
    group.totalCompletedSets += entry.completedSets;
    group.entries.push(entry);
  }
  return groups;
}

function setExerciseCompleted(
  exercise: WorkoutExerciseLog,
  completed: boolean,
  nowIso: string
): WorkoutExerciseLog {
  return {
    ...exercise,
    loggedAt: completed ? nowIso : undefined,
    sets: exercise.sets.map((set) => ({ ...set, completed })),
  };
}

export function applyToggleExerciseCompleted(
  exercise: WorkoutExerciseLog,
  nowIso: string
): WorkoutExerciseLog {
  const allDone = exercise.sets.every((set) => set.completed === true);
  return setExerciseCompleted(exercise, !allDone, nowIso);
}

export function withUpdatedSets(
  exercise: WorkoutExerciseLog,
  sets: WorkoutSetLog[],
  nowIso: string
): WorkoutExerciseLog {
  const practiced = sets.some((set) => set.completed === true);
  return {
    ...exercise,
    sets,
    loggedAt: practiced ? exercise.loggedAt ?? nowIso : undefined,
  };
}

export function applyWorkoutLogUpdate(prev: AppDataState, log: DailyWorkoutLog, nowIso: string) {
  const logs = { ...prev.logs, [log.date]: { ...log, updatedAt: nowIso } };
  const next = { ...prev, logs };
  const { unlockedBadges, stats, newlyUnlocked } = reconcileUnlockedBadges(next, nowIso, log.date);
  return { state: { ...next, unlockedBadges }, stats, newlyUnlocked };
}

export interface CheckInOptions {
  autoCompleteSets?: boolean;
}

export function applyTodayCheckIn(
  prev: AppDataState,
  current: DailyWorkoutLog,
  nowIso: string,
  options?: CheckInOptions
): { state: AppDataState; celebration: CheckInCelebration } {
  const { date } = current;
  const beforeStats = computeGamificationStats(prev, date);
  const before = summarizeLogProgress(current);
  let exercises = current.exercises;
  if (current.status === 'rest') {
    exercises = [];
  } else if (options?.autoCompleteSets === true && before.completedSets === 0 && before.totalSets > 0) {
    exercises = exercises.map((exercise) => setExerciseCompleted(exercise, true, nowIso));
  }
  const completedLog: DailyWorkoutLog = {
    ...current,
    title: current.status === 'rest' ? '今日打卡训练' : current.title,
    status: 'completed',
    exercises,
    checkedInAt: current.checkedInAt ?? nowIso,
  };

  const active = prev.plans.find((plan) => plan.id === prev.profile.activePlanId);
  let profile = prev.profile;
  if (
    current.status !== 'completed' &&
    !current.isCustomOverride &&
    active?.mode === 'cycle' &&
    active.days.length > 0
  ) {
    profile = {
      ...profile,
      activeCycleDayIndex: (profile.activeCycleDayIndex + 1) % active.days.length,
    };
  }

  const { state, stats, newlyUnlocked } = applyWorkoutLogUpdate({ ...prev, profile }, completedLog, nowIso);
  const summary = getTodayPracticedSummary(completedLog);
  return {
    state,
    celebration: {
      date,
      workoutTitle: summary.title,
      practicedExerciseCount: summary.practicedExerciseCount,
      practicedExerciseNames: summary.practicedExercises.map((exercise) => exercise.exerciseName),
      completedSets: summary.completedSets,
      totalSets: summary.totalSets,
      xpGained: Math.max(0, stats.totalXp - beforeStats.totalXp),
      newTotalXp: stats.totalXp,
      previousLevel: beforeStats.level,
      newLevel: stats.level,
      leveledUp: stats.level > beforeStats.level,
      newLevelTitle: stats.levelTitle,
      currentStreak: stats.currentStreak,
      newlyUnlockedBadges: newlyUnlocked,
    },
  };
}
