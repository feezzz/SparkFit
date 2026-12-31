import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { PRESET_EXERCISES } from '../data/presetExercises';
import { PRESET_PLANS } from '../data/presetPlans';
import { parseAndValidateBackup, serializeBackup } from '../domain/backup';
import { computeBodyWeightSummary, deleteBodyWeightEntry, upsertBodyWeightEntry } from '../domain/bodyWeight';
import {
  computeDailyQuests,
  computeWeeklyGoalSummary,
  type DailyQuestSummary,
  type WeeklyGoalSummary,
} from '../domain/dailyQuests';
import { getTodayDateString } from '../domain/dateUtils';
import { getRecentFrequentExercises, toggleFavoriteExerciseId } from '../domain/exerciseDiscovery';
import { computeGamificationStats, reconcileUnlockedBadges } from '../domain/gamification';
import {
  applyAddPhotoToLog,
  applyRemovePhotoFromLog,
  applyTogglePhotoWatermark,
  collectPhotoIdsFromLogs,
  listPhotoGalleryItems,
} from '../domain/photoDiary';
import {
  applyAddExercisesToToday,
  buildDailyLogFromPlanDay,
  createId,
  resolveDailyWorkoutLog,
  type AddExercisesOptions,
} from '../domain/planResolver';
import {
  applyClearHistoryLogs,
  applyDeleteHistoryDate,
  applyRemoveHistoryExercise,
  applyTodayCheckIn,
  applyToggleExerciseCompleted,
  applyUndoTodayCheckIn,
  applyWorkoutLogUpdate,
  buildWorkoutHistory,
  getTodayPracticedSummary,
  withUpdatedSets,
  type CheckInOptions,
} from '../domain/workoutHistory';
import { defaultPhotoStorageAdapter, type PhotoStorageAdapter } from '../storage/photoStorageAdapter';
import { asyncStorageAdapter, type StorageAdapter } from '../storage/storageAdapter';
import type {
  AppDataState,
  BodyWeightEntry,
  BodyWeightSummary,
  CheckInCelebration,
  CheckInPhotoMeta,
  DailyWorkoutLog,
  Exercise,
  GamificationStats,
  PhotoGalleryItem,
  PlanDay,
  UndoCheckInMode,
  UndoStateSnapshot,
  UserProfile,
  WorkoutExerciseLog,
  WorkoutHistoryEntry,
  WorkoutPlan,
} from '../types/fitness';
import { triggerLightImpact, triggerMediumImpact, triggerSuccessNotification } from '../utils/haptics';

const UNDO_WINDOW_MS = 5_000;

// Replacing a plan can discard its generated log, but photos belong to the date.
function preserveDayPhotos(next: AppDataState, previous?: DailyWorkoutLog): AppDataState {
  if (!previous?.photos?.length) return next;
  const { date, photos } = previous;
  const log = resolveDailyWorkoutLog({ ...next, date });
  return { ...next, logs: { ...next.logs, [date]: { ...log, photos } } };
}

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
    favoriteExerciseIds: [],
    bodyWeights: [],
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
  favoriteExerciseIds: string[];
  recentExercises: Exercise[];
  bodyWeights: BodyWeightEntry[];
  bodyWeightSummary: BodyWeightSummary;
  undoSnapshot: UndoStateSnapshot | null;

  // Check-in photos
  photoUriMap: Record<string, string>;
  photoGallery: PhotoGalleryItem[];
  addPhotoToToday: (input: {
    uri: string;
    width?: number;
    height?: number;
    showWatermark?: boolean;
    caption?: string;
  }) => Promise<{ ok: true; photo: CheckInPhotoMeta } | { ok: false; error: string }>;
  removePhotoFromDate: (date: string, photoId: string) => Promise<void>;
  togglePhotoWatermark: (date: string, photoId: string) => void;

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
  undoTodayCheckIn: (mode: UndoCheckInMode) => void;

  // History & undo
  deleteHistoryLog: (date: string) => void;
  removeExerciseFromHistoryLog: (date: string, exerciseLogId: string) => void;
  restoreLastUndo: () => void;
  dismissUndo: () => void;
  clearAllHistoryLogs: (options?: { includeBodyWeights?: boolean }) => void;
  resetAllData: () => void;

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
  toggleFavoriteExercise: (exerciseId: string) => void;

  // Body weight
  upsertBodyWeight: (input: { date?: string; weightKg: number; note?: string }) => void;
  deleteBodyWeight: (idOrDate: string) => void;

  // Profile & Backup
  updateProfile: (patch: Partial<Pick<UserProfile, 'nickname' | 'avatarId'>>) => void;
  exportBackupJson: () => string;
  importBackupJson: (rawJson: string) => { ok: true } | { ok: false; error: string };
}

const FitnessContext = createContext<FitnessContextValue | null>(null);

export interface FitnessProviderProps {
  children: React.ReactNode;
  storage?: StorageAdapter;
  photoStorage?: PhotoStorageAdapter;
}

export function FitnessProvider({
  children,
  storage = asyncStorageAdapter,
  photoStorage = defaultPhotoStorageAdapter,
}: FitnessProviderProps) {
  const [data, setRenderedData] = useState<AppDataState>(() => createInitialAppData());
  const dataRef = useRef(data);
  const [hydrated, setHydrated] = useState(false);
  const [todayDate, setTodayDate] = useState<string>(() => getTodayDateString());
  const [lastCelebration, setLastCelebration] = useState<CheckInCelebration | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<UndoStateSnapshot | null>(null);
  const undoRef = useRef<UndoStateSnapshot | null>(null);
  const skipFirstPersistRef = useRef(true);
  const [photoUriMap, setPhotoUriMap] = useState<Record<string, string>>({});
  const unavailablePhotos = useRef(new Set<string>());
  const photoGeneration = useRef(0);
  const pendingPhotoClear = useRef<Promise<void> | null>(null);

  const dismissUndo = useCallback(() => {
    undoRef.current = null;
    setUndoSnapshot(null);
  }, []);

  // Commands in one React batch must see both the latest data and its undo snapshot.
  const setData = useCallback((update: React.SetStateAction<AppDataState>, undoLabel?: string) => {
    const prev = dataRef.current;
    const next = typeof update === 'function' ? update(prev) : update;
    if (next === prev) return;

    if (undoLabel) {
      const snapshot: UndoStateSnapshot = {
        label: undoLabel,
        capturedAt: new Date().toISOString(),
        data: JSON.parse(JSON.stringify(prev)),
      };
      undoRef.current = snapshot;
      setUndoSnapshot(snapshot);
      setLastCelebration(null);
    } else if (undoRef.current) {
      // Restoring a full snapshot after another edit would discard that edit.
      dismissUndo();
    }
    dataRef.current = next;
    setRenderedData(next);
  }, [dismissUndo]);

  useEffect(() => {
    if (!undoSnapshot) return;
    const expiresAt = Date.parse(undoSnapshot.capturedAt) + UNDO_WINDOW_MS;
    const timer = setTimeout(() => {
      if (undoRef.current === undoSnapshot) dismissUndo();
    }, Math.max(0, expiresAt - Date.now()));
    return () => clearTimeout(timer);
  }, [undoSnapshot, dismissUndo]);

  const restoreLastUndo = useCallback(() => {
    const snapshot = undoRef.current;
    if (!snapshot) return;
    // The timer may have been suspended while the app was in the background.
    if (Date.now() - Date.parse(snapshot.capturedAt) >= UNDO_WINDOW_MS) {
      dismissUndo();
      return;
    }
    setData(snapshot.data);
  }, [dismissUndo, setData]);

  useEffect(() => {
    let active = true;
    storage.load().then((loaded) => {
      if (!active) return;
      if (loaded) {
        setData({ favoriteExerciseIds: [], bodyWeights: [], ...loaded });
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

  const photoGallery = useMemo(() => listPhotoGalleryItems(data.logs), [data.logs]);

  useEffect(() => {
    if (!hydrated) return;
    const ids = new Set(collectPhotoIdsFromLogs(data.logs));
    // Keep deleted days immediately restorable for the duration of the undo toast.
    if (undoSnapshot) {
      for (const id of collectPhotoIdsFromLogs(undoSnapshot.data.logs)) ids.add(id);
    }
    if (Object.keys(photoUriMap).some((id) => !ids.has(id))) {
      setPhotoUriMap(Object.fromEntries(Object.entries(photoUriMap).filter(([id]) => ids.has(id))));
      return;
    }
    // A backup can reference files from another device. Retry on import, not on every set edit.
    const missing = [...ids].filter((id) =>
      typeof photoUriMap[id] !== 'string' && !unavailablePhotos.current.has(id)
    );
    if (!missing.length) return;

    let active = true;
    photoStorage.loadPhotos(missing).then((uris) => {
      if (!active) return;
      for (const id of missing) {
        if (typeof uris[id] !== 'string') unavailablePhotos.current.add(id);
      }
      if (Object.keys(uris).length) setPhotoUriMap((prev) => ({ ...prev, ...uris }));
    }).catch((error) => console.warn('[SparkFit] Failed to load photos:', error));
    return () => { active = false; };
  }, [hydrated, data.logs, undoSnapshot, photoStorage, photoUriMap]);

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

  const recentExercises = useMemo(
    () => getRecentFrequentExercises(data.logs, data.exercises, 8),
    [data.logs, data.exercises]
  );
  const bodyWeightSummary = useMemo(() => computeBodyWeightSummary(data.bodyWeights), [data.bodyWeights]);
  const bodyWeights = useMemo(() => [...bodyWeightSummary.trend].reverse(), [bodyWeightSummary]);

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

  const addPhotoToToday = useCallback<FitnessContextValue['addPhotoToToday']>(async (input) => {
    if (!hydrated || !input.uri) return { ok: false, error: '暂时无法保存照片，请重试。' };
    const { state, current, nowIso } = getTodayForEdit();
    const generation = photoGeneration.current;
    let result = applyAddPhotoToLog(state, current, input, nowIso);
    if (!result.ok) return result;
    const { id } = result.photo;
    try {
      if (pendingPhotoClear.current) await pendingPhotoClear.current;
      const uri = await photoStorage.savePhoto(id, input.uri);
      if (generation !== photoGeneration.current) {
        await photoStorage.deletePhoto(id);
        return { ok: false, error: '打卡记录已更改，请重新添加照片。' };
      }
      // Another edit or save may have finished while the file was being written.
      if (dataRef.current !== state) {
        const latest = dataRef.current;
        const log = resolveDailyWorkoutLog({ ...latest, date: current.date });
        result = applyAddPhotoToLog(latest, log, { ...input, id }, nowIso);
        if (!result.ok) {
          await photoStorage.deletePhoto(id);
          return result;
        }
      }
      setPhotoUriMap((prev) => ({ ...prev, [id]: uri }));
      setData(result.state);
      return { ok: true, photo: result.photo };
    } catch (error) {
      console.warn('[SparkFit] Failed to save photo:', error);
      return { ok: false, error: '照片保存失败，请检查本地存储空间后重试。' };
    }
  }, [getTodayForEdit, hydrated, photoStorage, setData]);

  const removePhotoFromDate = useCallback(async (date: string, photoId: string) => {
    const prev = dataRef.current;
    const next = applyRemovePhotoFromLog(prev, date, photoId, new Date().toISOString());
    if (next === prev) return;
    setData(next);
    setPhotoUriMap((map) => {
      const updated = { ...map };
      delete updated[photoId];
      return updated;
    });
    try {
      await photoStorage.deletePhoto(photoId);
    } catch (error) {
      console.warn('[SparkFit] Failed to delete photo:', error);
    }
  }, [photoStorage, setData]);

  const togglePhotoWatermark = useCallback((date: string, photoId: string) => {
    setData((prev) => applyTogglePhotoWatermark(prev, date, photoId, new Date().toISOString()));
  }, [setData]);

  const clearPhotos = useCallback(() => {
    photoGeneration.current += 1;
    unavailablePhotos.current.clear();
    setPhotoUriMap({});
    pendingPhotoClear.current = photoStorage.clearAllPhotos().catch((error) => {
      console.warn('[SparkFit] Failed to clear photos:', error);
    });
  }, [photoStorage]);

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
      const { state, current, nowIso } = getTodayForEdit();
      // An untouched plan exists only on screen. Snapshot the state before saving that day.
      const base = state.logs[current.date]
        ? state
        : { ...state, logs: { ...state.logs, [current.date]: current } };
      const next = applyRemoveHistoryExercise(base, current.date, exerciseLogId, nowIso);
      if (next === base) return;
      triggerLightImpact();
      setData(next, '已移除今日动作');
    },
    [getTodayForEdit, setData]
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
        if (current.photos) swapped.photos = current.photos;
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
      setData(preserveDayPhotos({ ...state, logs }, current));
    },
    [getTodayForEdit, setData]
  );

  const resetTodayToPlan = useCallback(() => {
    const { state, current } = getTodayForEdit();
    if (current.status === 'completed') return;
    triggerLightImpact();
    const logs = { ...state.logs };
    delete logs[current.date];
    setData(preserveDayPhotos({ ...state, logs }, current));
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

  const undoTodayCheckIn = useCallback((mode: UndoCheckInMode) => {
    const { state, current, nowIso } = getTodayForEdit();
    if (mode === 'clear_all') photoGeneration.current += 1;
    setData(
      applyUndoTodayCheckIn(state, current.date, mode, nowIso),
      mode === 'clear_all' ? '已清空今日记录' : '已撤销今日打卡'
    );
  }, [getTodayForEdit, setData]);

  const deleteHistoryLog = useCallback((date: string) => {
    if (date === getTodayDateString()) photoGeneration.current += 1;
    setData((prev) => applyDeleteHistoryDate(prev, date, new Date().toISOString()), '已删除当日记录');
  }, [setData]);

  const removeExerciseFromHistoryLog = useCallback((date: string, exerciseLogId: string) => {
    setData(
      (prev) => applyRemoveHistoryExercise(prev, date, exerciseLogId, new Date().toISOString()),
      '已移除历史动作'
    );
  }, [setData]);

  const clearAllHistoryLogs = useCallback((options?: { includeBodyWeights?: boolean }) => {
    clearPhotos();
    setData((prev) => applyClearHistoryLogs(prev, new Date().toISOString(), options));
    setLastCelebration(null);
  }, [clearPhotos, setData]);

  const resetAllData = useCallback(() => {
    clearPhotos();
    setData(createInitialAppData());
    setLastCelebration(null);
  }, [clearPhotos, setData]);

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
        return preserveDayPhotos({
          ...prev,
          profile: {
            ...prev.profile,
            activePlanId: planId,
            activeCycleDayIndex: 0,
          },
          logs: nextLogs,
        }, existingToday);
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
        return preserveDayPhotos({
          ...prev,
          plans: prev.plans.map((p) =>
            p.id !== planId ? p : { ...p, ...patch, updatedAt: nowIso }
          ),
          logs: nextLogs,
        }, existingToday);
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
        favoriteExerciseIds: (prev.favoriteExerciseIds ?? []).filter((id) => id !== exerciseId),
      };
    });
  }, [setData]);

  const toggleFavoriteExercise = useCallback((exerciseId: string) => {
    setData((prev) => ({
      ...prev,
      favoriteExerciseIds: toggleFavoriteExerciseId(prev.favoriteExerciseIds, exerciseId),
    }));
  }, [setData]);

  const upsertBodyWeight = useCallback<FitnessContextValue['upsertBodyWeight']>((input) => {
    const now = new Date();
    const date = input.date ?? getTodayDateString(now);
    setData((prev) => ({
      ...prev,
      bodyWeights: upsertBodyWeightEntry(prev.bodyWeights, { ...input, date }, now.toISOString()),
    }));
  }, [setData]);

  const deleteBodyWeight = useCallback((idOrDate: string) => {
    setData((prev) => ({
      ...prev,
      bodyWeights: deleteBodyWeightEntry(prev.bodyWeights, idOrDate),
    }));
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
      photoGeneration.current += 1;
      unavailablePhotos.current.clear();
      setData({
        ...result.data,
        unlockedBadges: reconciled.unlockedBadges,
      });
      setLastCelebration(null);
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
      favoriteExerciseIds: data.favoriteExerciseIds ?? [],
      recentExercises,
      bodyWeights,
      bodyWeightSummary,
      undoSnapshot,
      photoUriMap,
      photoGallery,
      addPhotoToToday,
      removePhotoFromDate,
      togglePhotoWatermark,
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
      undoTodayCheckIn,
      deleteHistoryLog,
      removeExerciseFromHistoryLog,
      restoreLastUndo,
      dismissUndo,
      clearAllHistoryLogs,
      resetAllData,
      setActivePlan,
      createPlan,
      updatePlan,
      duplicatePlan,
      deletePlan,
      createExercise,
      updateExercise,
      deleteExercise,
      toggleFavoriteExercise,
      upsertBodyWeight,
      deleteBodyWeight,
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
      recentExercises,
      bodyWeights,
      bodyWeightSummary,
      undoSnapshot,
      photoUriMap,
      photoGallery,
      addPhotoToToday,
      removePhotoFromDate,
      togglePhotoWatermark,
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
      undoTodayCheckIn,
      deleteHistoryLog,
      removeExerciseFromHistoryLog,
      restoreLastUndo,
      dismissUndo,
      clearAllHistoryLogs,
      resetAllData,
      setActivePlan,
      createPlan,
      updatePlan,
      duplicatePlan,
      deletePlan,
      createExercise,
      updateExercise,
      deleteExercise,
      toggleFavoriteExercise,
      upsertBodyWeight,
      deleteBodyWeight,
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
