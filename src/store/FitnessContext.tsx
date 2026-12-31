import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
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
  applyAddExercisesToToday,
  buildDailyLogFromPlanDay,
  createId,
  resolveDailyWorkoutLog,
  type AddExercisesOptions,
} from '../domain/planResolver';
import {
  applyTodayCheckIn,
  applyToggleExerciseCompleted,
  applyWorkoutLogUpdate,
  buildWorkoutHistory,
  getTodayPracticedSummary,
  withUpdatedSets,
  type CheckInOptions,
} from '../domain/workoutHistory';
import { asyncStorageAdapter, type StorageAdapter } from '../storage/storageAdapter';
import type {
  AppDataState,
  CheckInCelebration,
  DailyWorkoutLog,
  Exercise,
  GamificationStats,
  PlanDay,
  UserProfile,
  WorkoutExerciseLog,
  WorkoutHistoryEntry,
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
  todayPracticed: WorkoutHistoryEntry;
  historyEntries: WorkoutHistoryEntry[];
  archivedHistoryEntries: WorkoutHistoryEntry[];
  dailyQuests: DailyQuestSummary;
  weeklyGoal: WeeklyGoalSummary;
  stats: GamificationStats;
  activePlan: WorkoutPlan | undefined;
  lastCelebration: CheckInCelebration | null;

  // Today execution
  toggleExerciseCompleted: (exerciseLogId: string) => void;
  toggleSetCompleted: (exerciseLogId: string, setId: string) => void;
  updateSetValue: (
    exerciseLogId: string,
    setId: string,
    patch: { weightKg?: number; reps?: number; durationSec?: number }
  ) => void;
  addSetToExercise: (exerciseLogId: string) => void;
  removeSetFromExercise: (exerciseLogId: string, setId: string) => void;
  addExercisesToToday: (exerciseIds: string[], options?: AddExercisesOptions) => void;
  addPracticedExercisesToToday: (exerciseIds: string[]) => void;
  removeExerciseFromToday: (exerciseLogId: string) => void;
  swapTodayWorkout: (planDay: PlanDay, sourcePlan?: WorkoutPlan) => void;
  setTodayRestDay: (isRest: boolean) => void;
  resetTodayToPlan: () => void;
  // Keep the no-argument overload for direct use as a Pressable handler.
  completeTodayCheckIn(): CheckInCelebration;
  completeTodayCheckIn(options?: CheckInOptions): CheckInCelebration;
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
  const [data, setRenderedData] = useState<AppDataState>(() => createInitialAppData());
  const dataRef = useRef(data);
  // Commands in the same React batch must see preceding edits before the next render.
  const setData = useCallback((update: React.SetStateAction<AppDataState>) => {
    const next = typeof update === 'function' ? update(dataRef.current) : update;
    dataRef.current = next;
    setRenderedData(next);
  }, []);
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
  }, [storage, setData]);

  useEffect(() => {
    const refreshDate = () => setTodayDate(getTodayDateString());
    const timer = setInterval(refreshDate, 60_000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshDate();
    });
    const webDocument = typeof document === 'undefined' ? undefined : document;
    webDocument?.addEventListener('visibilitychange', refreshDate);
    return () => {
      clearInterval(timer);
      subscription.remove();
      webDocument?.removeEventListener('visibilitychange', refreshDate);
    };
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

  const todayPracticed = useMemo(() => getTodayPracticedSummary(todayLog), [todayLog]);
  const historyEntries = useMemo(
    () => buildWorkoutHistory(data.logs, todayDate),
    [data.logs, todayDate]
  );
  const archivedHistoryEntries = useMemo(
    () => buildWorkoutHistory(data.logs, todayDate, { scope: 'archived' }),
    [data.logs, todayDate]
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

  const getTodayForEdit = useCallback(() => {
    const now = new Date();
    const date = getTodayDateString(now);
    if (date !== todayDate) setTodayDate(date);

    const state = dataRef.current;
    // Reuse the displayed IDs on the first edit of an unsaved plan snapshot.
    const current = state === data && date === todayDate
      ? todayLog
      : resolveDailyWorkoutLog({ ...state, date });
    return { state, current, nowIso: now.toISOString() };
  }, [data, todayDate, todayLog]);

  const mutateTodayLog = useCallback(
    (updater: (current: DailyWorkoutLog, state: AppDataState, nowIso: string) => DailyWorkoutLog) => {
      const { state, current, nowIso } = getTodayForEdit();
      const updated = updater(current, state, nowIso);
      if (updated !== current) setData(applyWorkoutLogUpdate(state, updated, nowIso).state);
    },
    [getTodayForEdit, setData]
  );

  const mutateExercise = useCallback(
    (
      exerciseLogId: string,
      updater: (exercise: WorkoutExerciseLog, nowIso: string, checkedIn: boolean) => WorkoutExerciseLog
    ) => {
      mutateTodayLog((current, _, nowIso) => {
        const index = current.exercises.findIndex((exercise) => exercise.id === exerciseLogId);
        if (index < 0) return current;
        const exercise = current.exercises[index];
        const updated = updater(exercise, nowIso, current.status === 'completed');
        if (updated === exercise) return current;
        const exercises = [...current.exercises];
        exercises[index] = updated;
        return { ...current, exercises };
      });
    },
    [mutateTodayLog]
  );

  const toggleExerciseCompleted = useCallback(
    (exerciseLogId: string) => {
      triggerLightImpact();
      mutateExercise(exerciseLogId, applyToggleExerciseCompleted);
    },
    [mutateExercise]
  );

  const toggleSetCompleted = useCallback(
    (exerciseLogId: string, setId: string) => {
      triggerLightImpact();
      mutateExercise(exerciseLogId, (exercise, nowIso) => {
        const sets = exercise.sets.map((set) =>
          set.id === setId ? { ...set, completed: !set.completed } : set
        );
        return withUpdatedSets(exercise, sets, nowIso);
      });
    },
    [mutateExercise]
  );

  const updateSetValue = useCallback(
    (
      exerciseLogId: string,
      setId: string,
      patch: { weightKg?: number; reps?: number; durationSec?: number }
    ) => {
      mutateExercise(exerciseLogId, (exercise) => ({
        ...exercise,
        sets: exercise.sets.map((set) => (set.id === setId ? { ...set, ...patch } : set)),
      }));
    },
    [mutateExercise]
  );

  const addSetToExercise = useCallback(
    (exerciseLogId: string) => {
      triggerLightImpact();
      mutateExercise(exerciseLogId, (exercise, nowIso, checkedIn) => {
        const last = exercise.sets[exercise.sets.length - 1];
        const completed = checkedIn && exercise.sets.length > 0 && exercise.sets.every((set) => set.completed);
        const values = exercise.metricType === 'duration'
          ? { durationSec: last?.durationSec ?? 60 }
          : { weightKg: last?.weightKg ?? 0, reps: last?.reps ?? 12 };
        const newSet = { id: createId('set'), ...values, completed };
        return withUpdatedSets(exercise, [...exercise.sets, newSet], nowIso);
      });
    },
    [mutateExercise]
  );

  const removeSetFromExercise = useCallback(
    (exerciseLogId: string, setId: string) => {
      triggerLightImpact();
      mutateExercise(exerciseLogId, (exercise, nowIso) => {
        if (exercise.sets.length <= 1) return exercise;
        const sets = exercise.sets.filter((set) => set.id !== setId);
        return withUpdatedSets(exercise, sets, nowIso);
      });
    },
    [mutateExercise]
  );

  const addExercisesToToday = useCallback(
    (exerciseIds: string[], options?: AddExercisesOptions) => {
      if (exerciseIds.length === 0) return;
      triggerLightImpact();
      mutateTodayLog((current, state, nowIso) =>
        applyAddExercisesToToday(current, state, exerciseIds, nowIso, options)
      );
    },
    [mutateTodayLog]
  );

  const addPracticedExercisesToToday = useCallback(
    (exerciseIds: string[]) => addExercisesToToday(exerciseIds, { markAsPracticed: true }),
    [addExercisesToToday]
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
      mutateTodayLog((current, state) => {
        const swapped = buildDailyLogFromPlanDay({
          date: current.date,
          plan: sourcePlan,
          planDay,
          exercisesLibrary: state.exercises,
          logs: state.logs,
          isCustomOverride: true,
        });
        return current.status === 'completed'
          ? { ...swapped, status: 'completed', checkedInAt: current.checkedInAt }
          : swapped;
      });
    },
    [mutateTodayLog]
  );

  const setTodayRestDay = useCallback(
    (isRest: boolean) => {
      const { state, current, nowIso } = getTodayForEdit();
      if (current.status === 'completed') return;
      triggerMediumImpact();
      const { date } = current;
      const logs = { ...state.logs };
      delete logs[date];

      // Switching back to training restores the plan unless it is also a rest day.
      if (isRest || resolveDailyWorkoutLog({ ...state, date, logs }).status === 'rest') {
        logs[date] = {
          date,
          title: isRest ? '今日休息恢复' : '今日自选训练',
          status: isRest ? 'rest' : 'planned',
          exercises: [],
          isCustomOverride: true,
          updatedAt: nowIso,
        };
      }
      setData({ ...state, logs });
    },
    [getTodayForEdit, setData]
  );

  const resetTodayToPlan = useCallback(() => {
    const { state, current } = getTodayForEdit();
    if (current.status === 'completed') return;
    triggerLightImpact();
    const logs = { ...state.logs };
    delete logs[current.date];
    setData({ ...state, logs });
  }, [getTodayForEdit, setData]);

  const completeTodayCheckIn = useCallback(
    (options?: CheckInOptions): CheckInCelebration => {
      const { state, current, nowIso } = getTodayForEdit();
      const result = applyTodayCheckIn(state, current, nowIso, options);
      setData(result.state);
      setLastCelebration(result.celebration);
      triggerSuccessNotification();
      return result.celebration;
    },
    [getTodayForEdit, setData]
  );

  const dismissCelebration = useCallback(() => {
    setLastCelebration(null);
  }, []);

  const setActivePlan = useCallback(
    (planId: string | null) => {
      triggerMediumImpact();
      const date = getTodayDateString();
      setData((prev) => {
        const nextLogs = { ...prev.logs };
        const existingToday = nextLogs[date];
        // Refresh today automatically if user hasn't checked in yet
        if (existingToday && existingToday.status !== 'completed') {
          delete nextLogs[date];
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
    [setData]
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
    [setData, todayDate]
  );

  const updatePlan = useCallback(
    (
      planId: string,
      patch: Omit<WorkoutPlan, 'id' | 'isPreset' | 'createdAt' | 'updatedAt'>
    ) => {
      triggerLightImpact();
      const now = new Date();
      const date = getTodayDateString(now);
      const nowIso = now.toISOString();
      setData((prev) => {
        const nextLogs = { ...prev.logs };
        const existingToday = nextLogs[date];
        if (
          prev.profile.activePlanId === planId &&
          existingToday &&
          existingToday.status !== 'completed' &&
          !existingToday.isCustomOverride
        ) {
          delete nextLogs[date];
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
    [setData]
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
  }, [setData]);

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
    [setData, todayDate]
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
    [setData]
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
  }, [setData]);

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
    [setData]
  );

  const exportBackupJson = useCallback(() => serializeBackup(dataRef.current), []);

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
    [setData, todayDate]
  );

  const value = useMemo<FitnessContextValue>(
    () => ({
      hydrated,
      data,
      todayDate,
      todayLog,
      todayPracticed,
      historyEntries,
      archivedHistoryEntries,
      dailyQuests,
      weeklyGoal,
      stats,
      activePlan,
      lastCelebration,
      toggleExerciseCompleted,
      toggleSetCompleted,
      updateSetValue,
      addSetToExercise,
      removeSetFromExercise,
      addExercisesToToday,
      addPracticedExercisesToToday,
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
      todayPracticed,
      historyEntries,
      archivedHistoryEntries,
      dailyQuests,
      weeklyGoal,
      stats,
      activePlan,
      lastCelebration,
      toggleExerciseCompleted,
      toggleSetCompleted,
      updateSetValue,
      addSetToExercise,
      removeSetFromExercise,
      addExercisesToToday,
      addPracticedExercisesToToday,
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
