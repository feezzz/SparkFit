import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { PRESET_EXERCISES } from '../data/presetExercises';
import { PRESET_PLANS } from '../data/presetPlans';
import { parseAndValidateBackup, serializeBackup } from '../domain/backup';
import {
  computeDailyQuests,
  computeWeeklyGoalSummary,
  type DailyQuestSummary,
  type WeeklyGoalSummary,
} from '../domain/dailyQuests';
import { getTodayDateString } from '../domain/dateUtils';
import { computeGamificationStats, reconcileUnlockedBadges } from '../domain/gamification';
import {
  buildDailyLogFromPlanDay,
  createExerciseLogFromExercise,
  createId,
  resolveDailyWorkoutLog,
  summarizeLogProgress,
} from '../domain/planResolver';
import { getExerciseMemory } from '../domain/workoutMemory';
import { asyncStorageAdapter, type StorageAdapter } from '../storage/storageAdapter';
import type {
  AppDataState,
  CheckInCelebration,
  DailyWorkoutLog,
  Exercise,
  GamificationStats,
  PlanDay,
  UserProfile,
  WorkoutPlan,
} from '../types/fitness';
import { triggerLightImpact, triggerMediumImpact, triggerSuccessNotification } from '../utils/haptics';

export function createInitialAppData(nowIso: string = new Date().toISOString()): AppDataState {
  return {
    schemaVersion: 1,
    profile: {
      nickname: '燃力健儿',
      avatarId: 'flame',
      activePlanId: PRESET_PLANS[0]?.id ?? null,
      activeCycleDayIndex: 0,
      createdAt: nowIso,
    },
    exercises: PRESET_EXERCISES.map((e) => ({ ...e })),
    plans: PRESET_PLANS.map((p) => ({
      ...p,
      days: p.days.map((d) => ({
        ...d,
        exercises: d.exercises.map((item) => ({ ...item })),
      })),
    })),
    logs: {},
    unlockedBadges: {},
  };
}

export interface FitnessContextValue {
  hydrated: boolean;
  data: AppDataState;
  todayDate: string;
  todayLog: DailyWorkoutLog;
  dailyQuests: DailyQuestSummary;
  weeklyGoal: WeeklyGoalSummary;
  stats: GamificationStats;
  activePlan: WorkoutPlan | undefined;
  lastCelebration: CheckInCelebration | null;

  // Today execution
  toggleSetCompleted: (exerciseLogId: string, setId: string) => void;
  updateSetValue: (
    exerciseLogId: string,
    setId: string,
    patch: { weightKg?: number; reps?: number; durationSec?: number }
  ) => void;
  addSetToExercise: (exerciseLogId: string) => void;
  removeSetFromExercise: (exerciseLogId: string, setId: string) => void;
  addExercisesToToday: (exerciseIds: string[]) => void;
  removeExerciseFromToday: (exerciseLogId: string) => void;
  swapTodayWorkout: (planDay: PlanDay, sourcePlan?: WorkoutPlan) => void;
  setTodayRestDay: (isRest: boolean) => void;
  resetTodayToPlan: () => void;
  completeTodayCheckIn: () => CheckInCelebration;
  dismissCelebration: () => void;

  // Plans
  setActivePlan: (planId: string | null) => void;
  createPlan: (input: Omit<WorkoutPlan, 'id' | 'isPreset' | 'createdAt' | 'updatedAt'>) => WorkoutPlan;
  updatePlan: (
    planId: string,
    patch: Omit<WorkoutPlan, 'id' | 'isPreset' | 'createdAt' | 'updatedAt'>
  ) => void;
  duplicatePlan: (planId: string) => WorkoutPlan | null;
  deletePlan: (planId: string) => void;

  // Exercises
  createExercise: (input: Omit<Exercise, 'id' | 'isPreset' | 'createdAt'>) => Exercise;
  updateExercise: (
    exerciseId: string,
    patch: Partial<Omit<Exercise, 'id' | 'isPreset' | 'createdAt'>>
  ) => void;
  deleteExercise: (exerciseId: string) => void;

  // Profile & Backup
  updateProfile: (patch: Partial<Pick<UserProfile, 'nickname' | 'avatarId'>>) => void;
  exportBackupJson: () => string;
  importBackupJson: (rawJson: string) => { ok: true } | { ok: false; error: string };
}

const FitnessContext = createContext<FitnessContextValue | null>(null);

export interface FitnessProviderProps {
  children: React.ReactNode;
  storage?: StorageAdapter;
}

export function FitnessProvider({
  children,
  storage = asyncStorageAdapter,
}: FitnessProviderProps) {
  const [data, setData] = useState<AppDataState>(() => createInitialAppData());
  const [hydrated, setHydrated] = useState(false);
  const [todayDate, setTodayDate] = useState<string>(() => getTodayDateString());
  const [lastCelebration, setLastCelebration] = useState<CheckInCelebration | null>(null);
  const skipFirstPersistRef = useRef(true);

  useEffect(() => {
    let active = true;
    storage.load().then((loaded) => {
      if (!active) return;
      if (loaded) {
        setData(loaded);
      }
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, [storage]);

  // Refresh todayDate periodically in case app stays open past midnight
  useEffect(() => {
    const timer = setInterval(() => {
      const current = getTodayDateString();
      setTodayDate((prev) => (prev === current ? prev : current));
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (skipFirstPersistRef.current) {
      skipFirstPersistRef.current = false;
      return;
    }
    storage.save(data);
  }, [data, hydrated, storage]);

  const activePlan = useMemo(
    () => data.plans.find((p) => p.id === data.profile.activePlanId),
    [data.plans, data.profile.activePlanId]
  );

  const todayLog = useMemo(
    () =>
      resolveDailyWorkoutLog({
        date: todayDate,
        logs: data.logs,
        plans: data.plans,
        exercises: data.exercises,
        profile: data.profile,
      }),
    [todayDate, data.logs, data.plans, data.exercises, data.profile]
  );

  const dailyQuests = useMemo(() => computeDailyQuests(todayLog), [todayLog]);
  const weeklyGoal = useMemo(() => {
    const activePlanTargetDays = activePlan?.days.filter((day) => !day.isRestDay).length || 3;
    return computeWeeklyGoalSummary(data.logs, todayDate, activePlanTargetDays);
  }, [data.logs, todayDate, activePlan]);

  const stats = useMemo(
    () => computeGamificationStats(data, todayDate),
    [data, todayDate]
  );

  const mutateTodayLog = useCallback(
    (updater: (current: DailyWorkoutLog, state: AppDataState) => DailyWorkoutLog) => {
      setData((prev) => {
        // Keep the displayed set IDs on the first edit of an unsaved plan snapshot.
        const current = prev === data
          ? todayLog
          : resolveDailyWorkoutLog({
              date: todayDate,
              logs: prev.logs,
              plans: prev.plans,
              exercises: prev.exercises,
              profile: prev.profile,
            });
        const updated = updater(current, prev);
        const nextState: AppDataState = {
          ...prev,
          logs: {
            ...prev.logs,
            [todayDate]: updated,
          },
        };
        const reconciled = reconcileUnlockedBadges(nextState, new Date().toISOString(), todayDate);
        return {
          ...nextState,
          unlockedBadges: reconciled.unlockedBadges,
        };
      });
    },
    [data, todayDate, todayLog]
  );

  const toggleSetCompleted = useCallback(
    (exerciseLogId: string, setId: string) => {
      triggerLightImpact();
      mutateTodayLog((current) => ({
        ...current,
        exercises: current.exercises.map((ex) =>
          ex.id !== exerciseLogId
            ? ex
            : {
                ...ex,
                sets: ex.sets.map((s) =>
                  s.id !== setId ? s : { ...s, completed: !s.completed }
                ),
              }
        ),
      }));
    },
    [mutateTodayLog]
  );

  const updateSetValue = useCallback(
    (
      exerciseLogId: string,
      setId: string,
      patch: { weightKg?: number; reps?: number; durationSec?: number }
    ) => {
      mutateTodayLog((current) => ({
        ...current,
        exercises: current.exercises.map((ex) =>
          ex.id !== exerciseLogId
            ? ex
            : {
                ...ex,
                sets: ex.sets.map((s) => (s.id !== setId ? s : { ...s, ...patch })),
              }
        ),
      }));
    },
    [mutateTodayLog]
  );

  const addSetToExercise = useCallback(
    (exerciseLogId: string) => {
      triggerLightImpact();
      mutateTodayLog((current) => ({
        ...current,
        exercises: current.exercises.map((ex) => {
          if (ex.id !== exerciseLogId) return ex;
          const last = ex.sets[ex.sets.length - 1];
          const newSet =
            ex.metricType === 'duration'
              ? {
                  id: createId('set'),
                  durationSec: last?.durationSec ?? 60,
                  completed: false,
                }
              : {
                  id: createId('set'),
                  weightKg: last?.weightKg ?? 0,
                  reps: last?.reps ?? 12,
                  completed: false,
                };
          return { ...ex, sets: [...ex.sets, newSet] };
        }),
      }));
    },
    [mutateTodayLog]
  );

  const removeSetFromExercise = useCallback(
    (exerciseLogId: string, setId: string) => {
      triggerLightImpact();
      mutateTodayLog((current) => ({
        ...current,
        exercises: current.exercises.map((ex) => {
          if (ex.id !== exerciseLogId || ex.sets.length <= 1) return ex;
          return { ...ex, sets: ex.sets.filter((s) => s.id !== setId) };
        }),
      }));
    },
    [mutateTodayLog]
  );

  const addExercisesToToday = useCallback(
    (exerciseIds: string[]) => {
      if (exerciseIds.length === 0) return;
      triggerLightImpact();
      mutateTodayLog((current, state) => {
        const byId = new Map(state.exercises.map((e) => [e.id, e]));
        const appended = exerciseIds
          .map((id) => byId.get(id))
          .filter((e): e is Exercise => Boolean(e))
          .map((e) => {
            const memory = getExerciseMemory(state.logs, e.id, current.date);
            return createExerciseLogFromExercise(e, undefined, memory);
          });

        const wasRest = current.status === 'rest';
        return {
          ...current,
          status: wasRest ? 'planned' : current.status,
          title: wasRest || current.exercises.length === 0 ? '今日自选训练' : current.title,
          exercises: [...current.exercises, ...appended],
          isCustomOverride: true,
        };
      });
    },
    [mutateTodayLog]
  );

  const removeExerciseFromToday = useCallback(
    (exerciseLogId: string) => {
      triggerLightImpact();
      mutateTodayLog((current) => ({
        ...current,
        exercises: current.exercises.filter((ex) => ex.id !== exerciseLogId),
        isCustomOverride: true,
      }));
    },
    [mutateTodayLog]
  );

  const swapTodayWorkout = useCallback(
    (planDay: PlanDay, sourcePlan?: WorkoutPlan) => {
      triggerMediumImpact();
      setData((prev) => {
        const swapped = buildDailyLogFromPlanDay({
          date: todayDate,
          plan: sourcePlan,
          planDay,
          exercisesLibrary: prev.exercises,
          logs: prev.logs,
          isCustomOverride: true,
        });
        return {
          ...prev,
          logs: {
            ...prev.logs,
            [todayDate]: swapped,
          },
        };
      });
    },
    [todayDate]
  );

  const setTodayRestDay = useCallback(
    (isRest: boolean) => {
      triggerMediumImpact();
      setData((prev) => {
        if (isRest) {
          const restLog: DailyWorkoutLog = {
            date: todayDate,
            title: '今日休息恢复',
            status: 'rest',
            exercises: [],
            isCustomOverride: true,
          };
          return {
            ...prev,
            logs: {
              ...prev.logs,
              [todayDate]: restLog,
            },
          };
        }

        // Switching back from rest day -> remove override if active plan has a workout, or open empty custom workout
        const nextLogs = { ...prev.logs };
        delete nextLogs[todayDate];
        const resolved = resolveDailyWorkoutLog({
          date: todayDate,
          logs: nextLogs,
          plans: prev.plans,
          exercises: prev.exercises,
          profile: prev.profile,
        });

        if (resolved.status === 'rest') {
          nextLogs[todayDate] = {
            date: todayDate,
            title: '今日自选训练',
            status: 'planned',
            exercises: [],
            isCustomOverride: true,
          };
        }

        return {
          ...prev,
          logs: nextLogs,
        };
      });
    },
    [todayDate]
  );

  const resetTodayToPlan = useCallback(() => {
    triggerLightImpact();
    setData((prev) => {
      const nextLogs = { ...prev.logs };
      delete nextLogs[todayDate];
      return {
        ...prev,
        logs: nextLogs,
      };
    });
  }, [todayDate]);

  const completeTodayCheckIn = useCallback((): CheckInCelebration => {
    triggerSuccessNotification();
    const nowIso = new Date().toISOString();
    let celebrationResult: CheckInCelebration | null = null;

    setData((prev) => {
      const beforeStats = computeGamificationStats(prev, todayDate);
      const current = resolveDailyWorkoutLog({
        date: todayDate,
        logs: prev.logs,
        plans: prev.plans,
        exercises: prev.exercises,
        profile: prev.profile,
      });

      const wasAlreadyCompleted = current.status === 'completed';
      const summaryBefore = summarizeLogProgress(current);

      // Minimalist one-tap check-in: if user hasn't individually ticked sets yet, mark all sets completed!
      const autoCompleteAllSets =
        summaryBefore.completedSets === 0 && summaryBefore.totalSets > 0;

      const updatedExercises = autoCompleteAllSets
        ? current.exercises.map((ex) => ({
            ...ex,
            sets: ex.sets.map((s) => ({ ...s, completed: true })),
          }))
        : current.exercises;

      const completedLog: DailyWorkoutLog = {
        ...current,
        title: current.status === 'rest' ? '临时加练打卡' : current.title,
        status: 'completed',
        exercises: updatedExercises,
        checkedInAt: current.checkedInAt ?? nowIso,
      };

      const active = prev.plans.find((p) => p.id === prev.profile.activePlanId);
      const shouldAdvanceCycle =
        !wasAlreadyCompleted &&
        active?.mode === 'cycle' &&
        active.days.length > 0 &&
        !completedLog.isCustomOverride;

      const nextProfile: UserProfile = shouldAdvanceCycle
        ? {
            ...prev.profile,
            activeCycleDayIndex: (prev.profile.activeCycleDayIndex + 1) % active!.days.length,
          }
        : prev.profile;

      const candidateState: AppDataState = {
        ...prev,
        profile: nextProfile,
        logs: {
          ...prev.logs,
          [todayDate]: completedLog,
        },
      };

      const reconciled = reconcileUnlockedBadges(candidateState, nowIso, todayDate);
      const afterSummary = summarizeLogProgress(completedLog);

      celebrationResult = {
        date: todayDate,
        workoutTitle: completedLog.title,
        completedSets: afterSummary.completedSets,
        totalSets: afterSummary.totalSets,
        xpGained: Math.max(0, reconciled.stats.totalXp - beforeStats.totalXp),
        newTotalXp: reconciled.stats.totalXp,
        previousLevel: beforeStats.level,
        newLevel: reconciled.stats.level,
        leveledUp: reconciled.stats.level > beforeStats.level,
        newLevelTitle: reconciled.stats.levelTitle,
        currentStreak: reconciled.stats.currentStreak,
        newlyUnlockedBadges: reconciled.newlyUnlocked,
      };

      return {
        ...candidateState,
        unlockedBadges: reconciled.unlockedBadges,
      };
    });

    // React invokes updater synchronously or before next paint; compute fallback deterministically if needed
    if (celebrationResult) {
      setLastCelebration(celebrationResult);
      return celebrationResult;
    }

    const fallback: CheckInCelebration = {
      date: todayDate,
      workoutTitle: todayLog.title,
      completedSets: summarizeLogProgress(todayLog).totalSets,
      totalSets: summarizeLogProgress(todayLog).totalSets,
      xpGained: 60,
      newTotalXp: stats.totalXp + 60,
      previousLevel: stats.level,
      newLevel: stats.level,
      leveledUp: false,
      newLevelTitle: stats.levelTitle,
      currentStreak: Math.max(1, stats.currentStreak),
      newlyUnlockedBadges: [],
    };
    setLastCelebration(fallback);
    return fallback;
  }, [todayDate, todayLog, stats]);

  const dismissCelebration = useCallback(() => {
    setLastCelebration(null);
  }, []);

  const setActivePlan = useCallback(
    (planId: string | null) => {
      triggerMediumImpact();
      setData((prev) => {
        const nextLogs = { ...prev.logs };
        const existingToday = nextLogs[todayDate];
        // Refresh today automatically if user hasn't checked in yet
        if (existingToday && existingToday.status !== 'completed') {
          delete nextLogs[todayDate];
        }
        return {
          ...prev,
          profile: {
            ...prev.profile,
            activePlanId: planId,
            activeCycleDayIndex: 0,
          },
          logs: nextLogs,
        };
      });
    },
    [todayDate]
  );

  const createPlan = useCallback(
    (input: Omit<WorkoutPlan, 'id' | 'isPreset' | 'createdAt' | 'updatedAt'>): WorkoutPlan => {
      triggerSuccessNotification();
      const nowIso = new Date().toISOString();
      const created: WorkoutPlan = {
        ...input,
        id: createId('plan'),
        isPreset: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setData((prev) => {
        const next: AppDataState = {
          ...prev,
          plans: [created, ...prev.plans],
        };
        const reconciled = reconcileUnlockedBadges(next, nowIso, todayDate);
        return { ...next, unlockedBadges: reconciled.unlockedBadges };
      });
      return created;
    },
    [todayDate]
  );

  const updatePlan = useCallback(
    (
      planId: string,
      patch: Omit<WorkoutPlan, 'id' | 'isPreset' | 'createdAt' | 'updatedAt'>
    ) => {
      triggerLightImpact();
      const nowIso = new Date().toISOString();
      setData((prev) => {
        const nextLogs = { ...prev.logs };
        const existingToday = nextLogs[todayDate];
        if (
          prev.profile.activePlanId === planId &&
          existingToday &&
          existingToday.status !== 'completed' &&
          !existingToday.isCustomOverride
        ) {
          delete nextLogs[todayDate];
        }
        return {
          ...prev,
          plans: prev.plans.map((p) =>
            p.id !== planId ? p : { ...p, ...patch, updatedAt: nowIso }
          ),
          logs: nextLogs,
        };
      });
    },
    [todayDate]
  );

  const duplicatePlan = useCallback(
    (planId: string): WorkoutPlan | null => {
      const target = data.plans.find((p) => p.id === planId);
      if (!target) return null;
      return createPlan({
        name: `${target.name}（我的版本）`,
        description: target.description,
        mode: target.mode,
        days: target.days.map((d) => ({
          ...d,
          id: createId('day'),
          exercises: d.exercises.map((item) => ({ ...item })),
        })),
      });
    },
    [data.plans, createPlan]
  );

  const deletePlan = useCallback((planId: string) => {
    triggerMediumImpact();
    setData((prev) => {
      const target = prev.plans.find((p) => p.id === planId);
      if (!target || target.isPreset) return prev;
      const nextPlans = prev.plans.filter((p) => p.id !== planId);
      const nextActiveId =
        prev.profile.activePlanId === planId ? (nextPlans[0]?.id ?? null) : prev.profile.activePlanId;
      return {
        ...prev,
        profile: {
          ...prev.profile,
          activePlanId: nextActiveId,
        },
        plans: nextPlans,
      };
    });
  }, []);

  const createExercise = useCallback(
    (input: Omit<Exercise, 'id' | 'isPreset' | 'createdAt'>): Exercise => {
      triggerSuccessNotification();
      const nowIso = new Date().toISOString();
      const created: Exercise = {
        ...input,
        id: createId('ex'),
        isPreset: false,
        createdAt: nowIso,
      };
      setData((prev) => {
        const next: AppDataState = {
          ...prev,
          exercises: [created, ...prev.exercises],
        };
        const reconciled = reconcileUnlockedBadges(next, nowIso, todayDate);
        return { ...next, unlockedBadges: reconciled.unlockedBadges };
      });
      return created;
    },
    [todayDate]
  );

  const updateExercise = useCallback(
    (
      exerciseId: string,
      patch: Partial<Omit<Exercise, 'id' | 'isPreset' | 'createdAt'>>
    ) => {
      triggerLightImpact();
      setData((prev) => ({
        ...prev,
        exercises: prev.exercises.map((ex) =>
          ex.id !== exerciseId ? ex : { ...ex, ...patch }
        ),
      }));
    },
    []
  );

  const deleteExercise = useCallback((exerciseId: string) => {
    triggerMediumImpact();
    setData((prev) => {
      const target = prev.exercises.find((e) => e.id === exerciseId);
      if (!target || target.isPreset) return prev;
      return {
        ...prev,
        exercises: prev.exercises.filter((e) => e.id !== exerciseId),
      };
    });
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<Pick<UserProfile, 'nickname' | 'avatarId'>>) => {
      setData((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          ...patch,
        },
      }));
    },
    []
  );

  const exportBackupJson = useCallback(() => serializeBackup(data), [data]);

  const importBackupJson = useCallback(
    (rawJson: string): { ok: true } | { ok: false; error: string } => {
      const result = parseAndValidateBackup(rawJson);
      if (!result.ok) {
        return { ok: false, error: result.error };
      }
      const reconciled = reconcileUnlockedBadges(result.data, new Date().toISOString(), todayDate);
      setData({
        ...result.data,
        unlockedBadges: reconciled.unlockedBadges,
      });
      triggerSuccessNotification();
      return { ok: true };
    },
    [todayDate]
  );

  const value = useMemo<FitnessContextValue>(
    () => ({
      hydrated,
      data,
      todayDate,
      todayLog,
      dailyQuests,
      weeklyGoal,
      stats,
      activePlan,
      lastCelebration,
      toggleSetCompleted,
      updateSetValue,
      addSetToExercise,
      removeSetFromExercise,
      addExercisesToToday,
      removeExerciseFromToday,
      swapTodayWorkout,
      setTodayRestDay,
      resetTodayToPlan,
      completeTodayCheckIn,
      dismissCelebration,
      setActivePlan,
      createPlan,
      updatePlan,
      duplicatePlan,
      deletePlan,
      createExercise,
      updateExercise,
      deleteExercise,
      updateProfile,
      exportBackupJson,
      importBackupJson,
    }),
    [
      hydrated,
      data,
      todayDate,
      todayLog,
      dailyQuests,
      weeklyGoal,
      stats,
      activePlan,
      lastCelebration,
      toggleSetCompleted,
      updateSetValue,
      addSetToExercise,
      removeSetFromExercise,
      addExercisesToToday,
      removeExerciseFromToday,
      swapTodayWorkout,
      setTodayRestDay,
      resetTodayToPlan,
      completeTodayCheckIn,
      dismissCelebration,
      setActivePlan,
      createPlan,
      updatePlan,
      duplicatePlan,
      deletePlan,
      createExercise,
      updateExercise,
      deleteExercise,
      updateProfile,
      exportBackupJson,
      importBackupJson,
    ]
  );

  return <FitnessContext.Provider value={value}>{children}</FitnessContext.Provider>;
}

export function useFitness(): FitnessContextValue {
  const ctx = useContext(FitnessContext);
  if (!ctx) {
    throw new Error('useFitness must be used inside FitnessProvider');
  }
  return ctx;
}
