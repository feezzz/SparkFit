export type ExerciseCategory =
  | 'chest'
  | 'back'
  | 'legs'
  | 'shoulders'
  | 'arms'
  | 'core'
  | 'cardio'
  | 'stretch';

export type ExerciseMetricType = 'strength' | 'duration';

export interface Exercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  metricType: ExerciseMetricType;
  defaultSets: number;
  defaultReps?: number;
  defaultWeightKg?: number;
  defaultDurationSec?: number;
  equipment?: string;
  tips?: string;
  isPreset: boolean;
  createdAt: string;
}

export interface PlanExerciseItem {
  exerciseId: string;
  targetSets: number;
  targetReps?: number;
  targetWeightKg?: number;
  targetDurationSec?: number;
}

export interface PlanDay {
  id: string;
  /** 0-6 for weekly (0 = Mon ... 6 = Sun), or 0..N-1 for cycle mode */
  dayIndex: number;
  title: string;
  isRestDay: boolean;
  exercises: PlanExerciseItem[];
}

export type WorkoutPlanMode = 'weekly' | 'cycle';

export interface WorkoutPlan {
  id: string;
  name: string;
  description: string;
  mode: WorkoutPlanMode;
  isPreset: boolean;
  days: PlanDay[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkoutSetLog {
  id: string;
  weightKg?: number;
  reps?: number;
  durationSec?: number;
  completed: boolean;
}

export interface WorkoutExerciseLog {
  id: string;
  exerciseId: string;
  exerciseName: string;
  category: ExerciseCategory;
  metricType: ExerciseMetricType;
  sets: WorkoutSetLog[];
  loggedAt?: string;
  note?: string;
}

export type DailyLogStatus = 'planned' | 'completed' | 'rest';

export interface DailyWorkoutLog {
  /** Local date string YYYY-MM-DD */
  date: string;
  planId?: string;
  planDayId?: string;
  title: string;
  status: DailyLogStatus;
  exercises: WorkoutExerciseLog[];
  checkedInAt?: string;
  updatedAt?: string;
  isCustomOverride: boolean;
}

export interface PracticedExerciseSummary {
  exerciseLogId: string;
  exerciseId: string;
  exerciseName: string;
  category: ExerciseCategory;
  metricType: ExerciseMetricType;
  completedSets: number;
  totalSets: number;
  totalVolumeKg: number;
  maxWeightKg: number;
  totalReps: number;
  totalDurationSec: number;
  loggedAt?: string;
  sets: WorkoutSetLog[];
}

export interface WorkoutHistoryEntry {
  date: string;
  title: string;
  status: DailyLogStatus;
  checkedInAt?: string;
  updatedAt?: string;
  isArchived: boolean;
  isToday: boolean;
  practicedExercises: PracticedExerciseSummary[];
  totalExerciseCount: number;
  practicedExerciseCount: number;
  completedSets: number;
  totalSets: number;
  totalVolumeKg: number;
  totalDurationSec: number;
  categories: ExerciseCategory[];
}

export interface WorkoutHistoryFilter {
  scope?: 'all' | 'archived';
  category?: ExerciseCategory | 'all';
  query?: string;
  monthPrefix?: string;
}

export interface WorkoutHistoryMonthGroup {
  monthKey: string; // YYYY-MM
  year: number;
  month: number;
  checkInCount: number;
  totalPracticedExercises: number;
  totalCompletedSets: number;
  entries: WorkoutHistoryEntry[];
}

export interface UserProfile {
  nickname: string;
  avatarId: string;
  activePlanId: string | null;
  /** Tracks current position in a cycle-mode plan (0-based) */
  activeCycleDayIndex: number;
  createdAt: string;
}

export interface AppDataState {
  schemaVersion: 1;
  profile: UserProfile;
  exercises: Exercise[];
  plans: WorkoutPlan[];
  logs: Record<string, DailyWorkoutLog>;
  /** badgeId -> unlockedAt ISO string */
  unlockedBadges: Record<string, string>;
}

export interface BackupEnvelope {
  appName: 'SparkFit';
  schemaVersion: 1;
  exportedAt: string;
  data: AppDataState;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  softColor: string;
  target: number;
  unit: string;
}

export interface BadgeProgress {
  definition: BadgeDefinition;
  current: number;
  unlocked: boolean;
  unlockedAt?: string;
}

export interface GamificationStats {
  totalXp: number;
  level: number;
  levelTitle: string;
  xpIntoCurrentLevel: number;
  xpForNextLevel: number;
  levelProgress: number;
  totalCheckInDays: number;
  currentStreak: number;
  longestStreak: number;
  totalCompletedSets: number;
  totalStrengthVolumeKg: number;
  totalDurationSec: number;
  distinctCategoriesTrained: number;
  badges: BadgeProgress[];
}

export interface CheckInCelebration {
  date: string;
  workoutTitle: string;
  practicedExerciseCount: number;
  practicedExerciseNames: string[];
  completedSets: number;
  totalSets: number;
  xpGained: number;
  newTotalXp: number;
  previousLevel: number;
  newLevel: number;
  leveledUp: boolean;
  newLevelTitle: string;
  currentStreak: number;
  newlyUnlockedBadges: BadgeDefinition[];
}
