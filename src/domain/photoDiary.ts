import type { AppDataState, CheckInPhotoMeta, DailyWorkoutLog, PhotoGalleryItem } from '../types/fitness';
import { diffDays } from './dateUtils';
import { createId } from './planResolver';
import { applyWorkoutLogUpdate, buildWorkoutHistoryEntry } from './workoutHistory';

export const MAX_PHOTOS_PER_DAY = 3;

export function applyAddPhotoToLog(
  prev: AppDataState,
  current: DailyWorkoutLog,
  input: Partial<Omit<CheckInPhotoMeta, 'date' | 'createdAt'>>,
  nowIso: string
): { ok: true; state: AppDataState; photo: CheckInPhotoMeta } | { ok: false; error: string } {
  const photos = current.photos ?? [];
  if (photos.length >= MAX_PHOTOS_PER_DAY) {
    return { ok: false, error: `每天最多保存 ${MAX_PHOTOS_PER_DAY} 张打卡照片` };
  }

  // Only metadata belongs in the log and its JSON backups.
  const photo: CheckInPhotoMeta = {
    id: input.id ?? createId('photo'),
    date: current.date,
    createdAt: nowIso,
    width: input.width,
    height: input.height,
    showWatermark: input.showWatermark ?? true,
    caption: input.caption,
  };
  const { state } = applyWorkoutLogUpdate(prev, { ...current, photos: [...photos, photo] }, nowIso);
  return { ok: true, state, photo };
}

function editPhoto(
  prev: AppDataState,
  date: string,
  photoId: string,
  nowIso: string,
  update: (photo: CheckInPhotoMeta) => CheckInPhotoMeta | null
): AppDataState {
  const log = prev.logs[date];
  if (!log?.photos) return prev;
  const index = log.photos.findIndex((photo) => photo.id === photoId);
  if (index < 0) return prev;

  const photos = [...log.photos];
  const updated = update(photos[index]);
  if (updated) photos[index] = updated;
  else photos.splice(index, 1);
  return {
    ...prev,
    logs: { ...prev.logs, [date]: { ...log, photos, updatedAt: nowIso } },
  };
}

export function applyRemovePhotoFromLog(
  prev: AppDataState, date: string, photoId: string, nowIso: string
): AppDataState {
  return editPhoto(prev, date, photoId, nowIso, () => null);
}

export function applyTogglePhotoWatermark(
  prev: AppDataState, date: string, photoId: string, nowIso: string
): AppDataState {
  return editPhoto(prev, date, photoId, nowIso, (photo) => ({
    ...photo, showWatermark: !photo.showWatermark,
  }));
}

export function collectPhotoIdsFromLogs(logs: Record<string, DailyWorkoutLog>): string[] {
  return Object.values(logs).flatMap((log) => log.photos?.map((photo) => photo.id) ?? []);
}

export function listPhotoGalleryItems(logs: Record<string, DailyWorkoutLog>): PhotoGalleryItem[] {
  const items: PhotoGalleryItem[] = [];
  let previousCompleted: string | undefined;
  let streak = 0;
  for (const date of Object.keys(logs).sort()) {
    const log = logs[date];
    if (log.status === 'completed') {
      streak = previousCompleted && diffDays(previousCompleted, date) === 1 ? streak + 1 : 1;
      previousCompleted = date;
    }
    if (!log.photos?.length) continue;
    const { practicedExerciseCount, completedSets } = buildWorkoutHistoryEntry(log, date);
    for (const photo of log.photos) {
      items.push({
        photo,
        date,
        workoutTitle: log.title,
        practicedCount: practicedExerciseCount,
        completedSets,
        streakAtDate: log.status === 'completed' ? streak : 0,
      });
    }
  }
  return items.sort((a, b) =>
    b.date.localeCompare(a.date) || Date.parse(b.photo.createdAt) - Date.parse(a.photo.createdAt)
  );
}
