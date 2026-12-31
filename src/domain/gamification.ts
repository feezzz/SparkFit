import type {
  AppDataState,
  BadgeDefinition,
  BadgeProgress,
  ExerciseCategory,
  GamificationStats,
} from '../types/fitness';
import { addDays, diffDays, getTodayDateString } from './dateUtils';

export const XP_PER_CHECKIN = 50;
export const XP_PER_COMPLETED_SET = 5;
export const XP_STREAK_UNIT = 10;
export const XP_STREAK_CAP_DAYS = 7;

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first_checkin',
    title: '迈出第一步',
    description: '完成人生中第 1 次燃力打卡',
    icon: 'rocket',
    color: '#FF6B2C',
    softColor: '#FFF0E8',
    target: 1,
    unit: '天',
  },
  {
    id: 'streak_3',
    title: '三日燃火',
    description: '连续打卡达到 3 天',
    icon: 'flame',
    color: '#EA580C',
    softColor: '#FFEDD5',
    target: 3,
    unit: '天连击',
  },
  {
    id: 'streak_7',
    title: '七日不辍',
    description: '连续打卡达到 7 天',
    icon: 'bolt',
    color: '#D97706',
    softColor: '#FEF3C7',
    target: 7,
    unit: '天连击',
  },
  {
    id: 'streak_21',
    title: '习惯成型',
    description: '连续打卡达到 21 天',
    icon: 'crown',
    color: '#7C3AED',
    softColor: '#EDE9FE',
    target: 21,
    unit: '天连击',
  },
  {
    id: 'total_5',
    title: '渐入佳境',
    description: '累计完成 5 天健身打卡',
    icon: 'star',
    color: '#2563EB',
    softColor: '#DBEAFE',
    target: 5,
    unit: '天',
  },
  {
    id: 'total_15',
    title: '半月坚持',
    description: '累计完成 15 天健身打卡',
    icon: 'medal',
    color: '#0D9488',
    softColor: '#CCFBF1',
    target: 15,
    unit: '天',
  },
  {
    id: 'total_30',
    title: '月度健将',
    description: '累计完成 30 天健身打卡',
    icon: 'trophy',
    color: '#EAB308',
    softColor: '#FEF9C3',
    target: 30,
    unit: '天',
  },
  {
    id: 'sets_50',
    title: '五十组达人',
    description: '打卡日累计完成 50 组训练',
    icon: 'dumbbell',
    color: '#EC4899',
    softColor: '#FCE7F3',
    target: 50,
    unit: '组',
  },
  {
    id: 'sets_200',
    title: '钢铁百炼',
    description: '打卡日累计完成 200 组训练',
    icon: 'shield',
    color: '#4F46E5',
    softColor: '#E0E7FF',
    target: 200,
    unit: '组',
  },
  {
    id: 'custom_creator',
    title: '训练设计师',
    description: '创建 1 个自定义动作或专属计划',
    icon: 'sparkles',
    color: '#059669',
    softColor: '#D1FAE5',
    target: 1,
    unit: '个',
  },
  {
    id: 'all_rounder',
    title: '全能玩家',
    description: '累计打卡覆盖 5 种不同部位/类型',
    icon: 'compass',
    color: '#0284C7',
    softColor: '#E0F2FE',
    target: 5,
    unit: '部位',
  },
  {
    id: 'volume_10k',
    title: '万吨举铁王',
    description: '力量训练累计容量达到 10,000 kg',
    icon: 'gem',
    color: '#DC2626',
    softColor: '#FEE2E2',
    target: 10000,
    unit: 'kg',
  },
];

export function xpRequiredForLevel(level: number): number {
  return 100 + Math.max(0, level - 1) * 60;
}

export function getLevelTitle(level: number): string {
  if (level <= 2) return '运动萌新';
  if (level <= 4) return '唤醒燃力';
  if (level <= 7) return '习惯养成者';
  if (level <= 11) return '铁馆常客';
  if (level <= 16) return '自律达人';
  if (level <= 24) return '钢铁意志';
  return '燃力传奇';
}

export function calculateLevelFromXp(totalXp: number): {
  level: number;
  levelTitle: string;
  xpIntoCurrentLevel: number;
  xpForNextLevel: number;
  levelProgress: number;
} {
  let remaining = Math.max(0, Math.floor(totalXp));
  let level = 1;

  while (remaining >= xpRequiredForLevel(level)) {
    remaining -= xpRequiredForLevel(level);
    level += 1;
  }

  const xpForNextLevel = xpRequiredForLevel(level);
  return {
    level,
    levelTitle: getLevelTitle(level),
    xpIntoCurrentLevel: remaining,
    xpForNextLevel,
    levelProgress: xpForNextLevel > 0 ? remaining / xpForNextLevel : 0,
  };
}

export function calculateStreaks(
  completedDatesAscending: string[],
  referenceToday: string = getTodayDateString()
): { currentStreak: number; longestStreak: number } {
  if (completedDatesAscending.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const uniqueSorted = Array.from(new Set(completedDatesAscending)).sort();
  const dateSet = new Set(uniqueSorted);

  // Longest streak across all history
  let longest = 1;
  let running = 1;
  for (let i = 1; i < uniqueSorted.length; i++) {
    if (diffDays(uniqueSorted[i - 1], uniqueSorted[i]) === 1) {
      running += 1;
      if (running > longest) longest = running;
    } else {
      running = 1;
    }
  }

  // Current active streak (either includes today, or yesterday if today not yet checked in)
  let anchor: string | null = null;
  if (dateSet.has(referenceToday)) {
    anchor = referenceToday;
  } else {
    const yesterday = addDays(referenceToday, -1);
    if (dateSet.has(yesterday)) {
      anchor = yesterday;
    }
  }

  let current = 0;
  if (anchor) {
    let cursor = anchor;
    while (dateSet.has(cursor)) {
      current += 1;
      cursor = addDays(cursor, -1);
    }
  }

  return { currentStreak: current, longestStreak: longest };
}

export function computeGamificationStats(
  state: Pick<AppDataState, 'logs' | 'exercises' | 'plans' | 'unlockedBadges'>,
  referenceToday: string = getTodayDateString()
): GamificationStats {
  const completedLogs = Object.values(state.logs)
    .filter((log) => log.status === 'completed')
    .sort((a, b) => a.date.localeCompare(b.date));

  const completedDates = completedLogs.map((l) => l.date);
  const { currentStreak, longestStreak } = calculateStreaks(completedDates, referenceToday);

  let totalXp = 0;
  let totalCompletedSets = 0;
  let totalStrengthVolumeKg = 0;
  let totalDurationSec = 0;
  const trainedCategories = new Set<ExerciseCategory>();

  let runningStreak = 0;
  let prevDate: string | null = null;

  for (const log of completedLogs) {
    if (prevDate && diffDays(prevDate, log.date) === 1) {
      runningStreak += 1;
    } else {
      runningStreak = 1;
    }
    prevDate = log.date;

    let dayCompletedSets = 0;
    for (const ex of log.exercises) {
      let exHasDoneSet = false;
      for (const s of ex.sets) {
        if (s.completed) {
          dayCompletedSets += 1;
          exHasDoneSet = true;
          if (ex.metricType === 'duration') {
            totalDurationSec += Math.max(0, s.durationSec ?? 0);
          } else {
            totalStrengthVolumeKg += Math.max(0, s.weightKg ?? 0) * Math.max(0, s.reps ?? 0);
          }
        }
      }
      if (exHasDoneSet || log.exercises.length > 0) {
        trainedCategories.add(ex.category);
      }
    }

    totalCompletedSets += dayCompletedSets;
    const streakBonus = Math.min(runningStreak, XP_STREAK_CAP_DAYS) * XP_STREAK_UNIT;
    totalXp += XP_PER_CHECKIN + dayCompletedSets * XP_PER_COMPLETED_SET + streakBonus;
  }

  const customCreatedCount =
    state.exercises.filter((e) => !e.isPreset).length +
    state.plans.filter((p) => !p.isPreset).length;

  const metricByBadgeId: Record<string, number> = {
    first_checkin: completedLogs.length,
    streak_3: longestStreak,
    streak_7: longestStreak,
    streak_21: longestStreak,
    total_5: completedLogs.length,
    total_15: completedLogs.length,
    total_30: completedLogs.length,
    sets_50: totalCompletedSets,
    sets_200: totalCompletedSets,
    custom_creator: customCreatedCount,
    all_rounder: trainedCategories.size,
    volume_10k: Math.round(totalStrengthVolumeKg),
  };

  const badges: BadgeProgress[] = BADGE_DEFINITIONS.map((definition) => {
    const current = metricByBadgeId[definition.id] ?? 0;
    const unlockedAt = state.unlockedBadges[definition.id];
    const unlocked = Boolean(unlockedAt) || current >= definition.target;
    return {
      definition,
      current,
      unlocked,
      unlockedAt,
    };
  });

  const levelInfo = calculateLevelFromXp(totalXp);

  return {
    totalXp,
    ...levelInfo,
    totalCheckInDays: completedLogs.length,
    currentStreak,
    longestStreak,
    totalCompletedSets,
    totalStrengthVolumeKg: Math.round(totalStrengthVolumeKg),
    totalDurationSec,
    distinctCategoriesTrained: trainedCategories.size,
    badges,
  };
}

/**
 * Reconciles `unlockedBadges` map by stamping newly earned badges with `nowIso`.
 * Returns the updated map plus the list of freshly unlocked BadgeDefinitions.
 */
export function reconcileUnlockedBadges(
  state: Pick<AppDataState, 'logs' | 'exercises' | 'plans' | 'unlockedBadges'>,
  nowIso: string = new Date().toISOString(),
  referenceToday: string = getTodayDateString()
): {
  unlockedBadges: Record<string, string>;
  newlyUnlocked: BadgeDefinition[];
  stats: GamificationStats;
} {
  const stats = computeGamificationStats(state, referenceToday);
  const nextUnlocked = { ...state.unlockedBadges };
  const newlyUnlocked: BadgeDefinition[] = [];

  for (const badge of stats.badges) {
    if (badge.unlocked && !nextUnlocked[badge.definition.id]) {
      nextUnlocked[badge.definition.id] = nowIso;
      newlyUnlocked.push(badge.definition);
    }
  }

  return {
    unlockedBadges: nextUnlocked,
    newlyUnlocked,
    stats: {
      ...stats,
      badges: stats.badges.map((b) => ({
        ...b,
        unlockedAt: nextUnlocked[b.definition.id],
      })),
    },
  };
}
