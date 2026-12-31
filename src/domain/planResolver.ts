import type {
  AppDataState,
  DailyWorkoutLog,
  Exercise,
  PlanDay,
  PlanExerciseItem,
  UserProfile,
  WorkoutExerciseLog,
  WorkoutPlan,
  WorkoutSetLog,
} from '../types/fitness';
import { getWeekdayIndexMon0 } from './dateUtils';
import { getExerciseMemory, type ExerciseMemorySnapshot } from './workoutMemory';

let idCounter = 0;
export function createId(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export function createExerciseLogFromExercise(
  exercise: Exercise,
  overrides?: Partial<PlanExerciseItem>,
  memory?: ExerciseMemorySnapshot | null,
  options?: { markCompleted?: boolean; loggedAt?: string }
): WorkoutExerciseLog {
  const completed = options?.markCompleted === true;
  const setCount = Math.max(1, overrides?.targetSets ?? exercise.defaultSets ?? 3);
  const lastSets = memory?.lastSets;
  const sets: WorkoutSetLog[] = Array.from({ length: setCount }, (_, index) => {
    const previous = lastSets?.length ? lastSets[Math.min(index, lastSets.length - 1)] : undefined;
    if (exercise.metricType === 'duration') {
      return {
        id: createId('set'),
        durationSec:
          previous?.durationSec ?? overrides?.targetDurationSec ?? exercise.defaultDurationSec ?? 60,
        completed,
      };
    }
    return {
      id: createId('set'),
      weightKg: previous?.weightKg ?? overrides?.targetWeightKg ?? exercise.defaultWeightKg ?? 0,
      reps: previous?.reps ?? overrides?.targetReps ?? exercise.defaultReps ?? 12,
      completed,
    };
  });

  return {
    id: createId('wex'),
    exerciseId: exercise.id,
    exerciseName: exercise.name,
    category: exercise.category,
    metricType: exercise.metricType,
    sets,
    ...(completed && { loggedAt: options.loggedAt }),
  };
}

export interface AddExercisesOptions {
  markAsPracticed?: boolean;
}

export function applyAddExercisesToToday(
  current: DailyWorkoutLog,
  state: Pick<AppDataState, 'exercises' | 'logs'>,
  exerciseIds: string[],
  nowIso: string,
  options?: AddExercisesOptions
): DailyWorkoutLog {
  const markCompleted = options?.markAsPracticed ?? current.status === 'completed';
  const byId = new Map(state.exercises.map((exercise) => [exercise.id, exercise]));
  const appended: WorkoutExerciseLog[] = [];
  for (const id of exerciseIds) {
    const exercise = byId.get(id);
    if (!exercise) continue;
    const memory = getExerciseMemory(state.logs, id, current.date);
    appended.push(createExerciseLogFromExercise(exercise, undefined, memory, {
      markCompleted,
      loggedAt: nowIso,
    }));
  }
  if (!appended.length) return current;

  const wasRest = current.status === 'rest';
  return {
    ...current,
    status: wasRest ? 'planned' : current.status,
    title: wasRest || !current.exercises.length ? '今日自选训练' : current.title,
    exercises: [...current.exercises, ...appended],
    isCustomOverride: true,
    updatedAt: nowIso,
  };
}

export function resolvePlanDayForDate(
  plan: WorkoutPlan | undefined,
  dateStr: string,
  cycleDayIndex: number
): PlanDay | undefined {
  if (!plan || plan.days.length === 0) return undefined;

  if (plan.mode === 'weekly') {
    const weekday = getWeekdayIndexMon0(dateStr);
    return (
      plan.days.find((d) => d.dayIndex === weekday) ??
      plan.days[weekday % plan.days.length]
    );
  }

  const normalized = ((cycleDayIndex % plan.days.length) + plan.days.length) % plan.days.length;
  return plan.days.find((d) => d.dayIndex === normalized) ?? plan.days[normalized];
}

export function buildDailyLogFromPlanDay(params: {
  date: string;
  plan?: WorkoutPlan;
  planDay?: PlanDay;
  exercisesLibrary: Exercise[];
  logs?: Record<string, DailyWorkoutLog>;
  isCustomOverride?: boolean;
}): DailyWorkoutLog {
  const { date, plan, planDay, exercisesLibrary, logs, isCustomOverride = false } = params;
  const exerciseById = new Map(exercisesLibrary.map((e) => [e.id, e]));

  if (!planDay) {
    return {
      date,
      title: '自由选择今日训练',
      status: 'planned',
      exercises: [],
      isCustomOverride,
    };
  }

  if (planDay.isRestDay) {
    return {
      date,
      planId: plan?.id,
      planDayId: planDay.id,
      title: planDay.title || '休息恢复日',
      status: 'rest',
      exercises: [],
      isCustomOverride,
    };
  }

  const exerciseLogs: WorkoutExerciseLog[] = [];
  for (const item of planDay.exercises) {
    const ex = exerciseById.get(item.exerciseId);
    if (!ex) continue;
    const memory = logs ? getExerciseMemory(logs, ex.id, date) : null;
    exerciseLogs.push(createExerciseLogFromExercise(ex, item, memory));
  }

  return {
    date,
    planId: plan?.id,
    planDayId: planDay.id,
    title: planDay.title || '今日训练',
    status: 'planned',
    exercises: exerciseLogs,
    isCustomOverride,
  };
}

/**
 * Resolves the effective workout log for a target date:
 * 1. If a saved log exists for that date, returns it.
 * 2. Otherwise generates a fresh DailyWorkoutLog from the user's active plan.
 */
export function resolveDailyWorkoutLog(params: {
  date: string;
  logs: Record<string, DailyWorkoutLog>;
  plans: WorkoutPlan[];
  exercises: Exercise[];
  profile: UserProfile;
}): DailyWorkoutLog {
  const { date, logs, plans, exercises, profile } = params;
  if (logs[date]) {
    return logs[date];
  }

  const activePlan = plans.find((p) => p.id === profile.activePlanId);
  const planDay = resolvePlanDayForDate(activePlan, date, profile.activeCycleDayIndex);

  return buildDailyLogFromPlanDay({
    date,
    plan: activePlan,
    planDay,
    exercisesLibrary: exercises,
    logs,
    isCustomOverride: false,
  });
}

export function summarizeLogProgress(log: DailyWorkoutLog): {
  totalSets: number;
  completedSets: number;
  totalVolumeKg: number;
  totalDurationSec: number;
  progressRatio: number;
} {
  let totalSets = 0;
  let completedSets = 0;
  let totalVolumeKg = 0;
  let totalDurationSec = 0;

  for (const ex of log.exercises) {
    for (const s of ex.sets) {
      totalSets += 1;
      if (s.completed === true) {
        completedSets += 1;
        if (ex.metricType === 'duration') {
          totalDurationSec += Math.max(0, s.durationSec ?? 0);
        } else {
          const w = Math.max(0, s.weightKg ?? 0);
          const r = Math.max(0, s.reps ?? 0);
          totalVolumeKg += w * r;
        }
      }
    }
  }

  return {
    totalSets,
    completedSets,
    totalVolumeKg,
    totalDurationSec,
    progressRatio: totalSets > 0 ? completedSets / totalSets : 0,
  };
}
