import type {
  AppDataState,
  BackupEnvelope,
  DailyWorkoutLog,
  Exercise,
  ExerciseCategory,
  WorkoutPlan,
} from '../types/fitness';

const VALID_CATEGORIES = new Set<ExerciseCategory>([
  'chest',
  'back',
  'legs',
  'shoulders',
  'arms',
  'core',
  'cardio',
  'stretch',
]);

export function serializeBackup(
  data: AppDataState,
  exportedAt: string = new Date().toISOString()
): string {
  const envelope: BackupEnvelope = {
    appName: 'SparkFit',
    schemaVersion: 1,
    exportedAt,
    data,
  };
  return JSON.stringify(envelope, null, 2);
}

export type ParseBackupResult =
  | { ok: true; data: AppDataState; exportedAt?: string }
  | { ok: false; error: string };

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function validateExercise(item: unknown): item is Exercise {
  if (!isPlainObject(item)) return false;
  return (
    typeof item.id === 'string' &&
    item.id.length > 0 &&
    typeof item.name === 'string' &&
    item.name.trim().length > 0 &&
    typeof item.category === 'string' &&
    VALID_CATEGORIES.has(item.category as ExerciseCategory) &&
    (item.metricType === 'strength' || item.metricType === 'duration') &&
    typeof item.defaultSets === 'number' &&
    item.defaultSets >= 1
  );
}

function validatePlan(item: unknown): item is WorkoutPlan {
  if (!isPlainObject(item)) return false;
  if (
    typeof item.id !== 'string' ||
    item.id.length === 0 ||
    typeof item.name !== 'string' ||
    item.name.trim().length === 0 ||
    (item.mode !== 'weekly' && item.mode !== 'cycle') ||
    !Array.isArray(item.days)
  ) {
    return false;
  }

  return item.days.every(
    (d) =>
      isPlainObject(d) &&
      typeof d.id === 'string' &&
      typeof d.dayIndex === 'number' &&
      typeof d.title === 'string' &&
      typeof d.isRestDay === 'boolean' &&
      Array.isArray(d.exercises)
  );
}

function validateLog(dateKey: string, item: unknown): item is DailyWorkoutLog {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return false;
  if (!isPlainObject(item)) return false;
  if (
    item.date !== dateKey ||
    typeof item.title !== 'string' ||
    (item.updatedAt !== undefined && typeof item.updatedAt !== 'string') ||
    (item.status !== 'planned' && item.status !== 'completed' && item.status !== 'rest') ||
    !Array.isArray(item.exercises)
  ) {
    return false;
  }
  return item.exercises.every(
    (ex) =>
      isPlainObject(ex) &&
      typeof ex.id === 'string' &&
      typeof ex.exerciseId === 'string' &&
      typeof ex.exerciseName === 'string' &&
      (ex.loggedAt === undefined || typeof ex.loggedAt === 'string') &&
      (ex.note === undefined || typeof ex.note === 'string') &&
      typeof ex.category === 'string' &&
      VALID_CATEGORIES.has(ex.category as ExerciseCategory) &&
      (ex.metricType === 'strength' || ex.metricType === 'duration') &&
      Array.isArray(ex.sets)
  );
}

export function parseAndValidateBackup(rawJson: string): ParseBackupResult {
  if (!rawJson || !rawJson.trim()) {
    return { ok: false, error: '备份内容为空，请选择有效的 JSON 备份文件。' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'JSON 格式解析失败，请检查文件是否完整未损坏。' };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, error: '备份文件结构无效（根节点应为对象）。' };
  }

  // Accept either full BackupEnvelope or raw AppDataState
  let payload: unknown = parsed;
  let exportedAt: string | undefined;

  if ('appName' in parsed || 'data' in parsed) {
    if (parsed.appName !== 'SparkFit') {
      return { ok: false, error: '该文件不是「燃力打卡 SparkFit」导出的备份文件。' };
    }
    if (parsed.schemaVersion !== 1) {
      return { ok: false, error: `不支持的备份版本（v${String(parsed.schemaVersion)}）。` };
    }
    payload = parsed.data;
    exportedAt = typeof parsed.exportedAt === 'string' ? parsed.exportedAt : undefined;
  }

  if (!isPlainObject(payload)) {
    return { ok: false, error: '备份数据主体缺失。' };
  }

  if (payload.schemaVersion !== 1) {
    return { ok: false, error: '数据版本号不兼容。' };
  }

  if (
    !isPlainObject(payload.profile) ||
    typeof payload.profile.nickname !== 'string' ||
    typeof payload.profile.avatarId !== 'string' ||
    typeof payload.profile.activeCycleDayIndex !== 'number'
  ) {
    return { ok: false, error: '个人资料字段不完整或格式错误。' };
  }

  if (!Array.isArray(payload.exercises) || !payload.exercises.every(validateExercise)) {
    return { ok: false, error: '动作库数据包含不合法条目，导入已中止以保护现有数据。' };
  }

  if (!Array.isArray(payload.plans) || !payload.plans.every(validatePlan)) {
    return { ok: false, error: '健身计划数据包含不合法条目，导入已中止以保护现有数据。' };
  }

  if (!isPlainObject(payload.logs)) {
    return { ok: false, error: '打卡记录字段格式无效。' };
  }

  for (const [dateKey, logValue] of Object.entries(payload.logs)) {
    if (!validateLog(dateKey, logValue)) {
      return { ok: false, error: `日期 ${dateKey} 的打卡记录结构不合法。` };
    }
  }

  const unlockedBadges: Record<string, string> = {};
  if (isPlainObject(payload.unlockedBadges)) {
    for (const [k, v] of Object.entries(payload.unlockedBadges)) {
      if (typeof v === 'string') {
        unlockedBadges[k] = v;
      }
    }
  }

  const validated: AppDataState = {
    schemaVersion: 1,
    profile: {
      nickname: payload.profile.nickname.trim() || '燃力健儿',
      avatarId: payload.profile.avatarId,
      activePlanId:
        typeof payload.profile.activePlanId === 'string' ? payload.profile.activePlanId : null,
      activeCycleDayIndex: Math.max(0, Math.floor(payload.profile.activeCycleDayIndex)),
      createdAt:
        typeof payload.profile.createdAt === 'string'
          ? payload.profile.createdAt
          : new Date().toISOString(),
    },
    exercises: payload.exercises,
    plans: payload.plans,
    logs: payload.logs as Record<string, DailyWorkoutLog>,
    unlockedBadges,
  };

  return { ok: true, data: validated, exportedAt };
}
