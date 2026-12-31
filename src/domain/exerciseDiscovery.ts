import type { DailyWorkoutLog, Exercise } from '../types/fitness';

export function toggleFavoriteExerciseId(
  favoriteIds: string[] | undefined,
  exerciseId: string
): string[] {
  const ids = new Set(favoriteIds);
  return ids.delete(exerciseId) ? [...ids] : [exerciseId, ...ids];
}

export function getRecentFrequentExercises(
  logs: Record<string, DailyWorkoutLog>,
  exercises: Exercise[],
  limit = 8
): Exercise[] {
  const practice = new Map<string, { practicedDays: number; lastPracticedDate: string }>();
  for (const log of Object.values(logs)) {
    const counted = new Set<string>();
    for (const { exerciseId, sets } of log.exercises) {
      if (counted.has(exerciseId) || !sets.some((set) => set.completed)) continue;
      counted.add(exerciseId);
      const previous = practice.get(exerciseId);
      practice.set(exerciseId, {
        practicedDays: (previous?.practicedDays ?? 0) + 1,
        lastPracticedDate: previous && previous.lastPracticedDate > log.date
          ? previous.lastPracticedDate
          : log.date,
      });
    }
  }

  // Start in library order to exclude deleted exercises and break exact ties consistently.
  return exercises
    .flatMap((exercise) => {
      const stats = practice.get(exercise.id);
      return stats ? [{ exercise, ...stats }] : [];
    })
    .sort((a, b) =>
      b.practicedDays - a.practicedDays || b.lastPracticedDate.localeCompare(a.lastPracticedDate)
    )
    .slice(0, Math.max(0, limit))
    .map(({ exercise }) => exercise);
}
