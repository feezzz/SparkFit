import type { DailyWorkoutLog } from '../types/fitness';
import { addDays, getWeekdayIndexMon0 } from './dateUtils';
import { summarizeLogProgress } from './planResolver';

export type DailyQuestIcon = 'sets' | 'exercise' | 'checkin';

export interface DailyQuestItem {
  id: string;
  icon: DailyQuestIcon;
  title: string;
  current: number;
  target: number;
  xpReward: number;
  completed: boolean;
}

export interface DailyQuestSummary {
  quests: DailyQuestItem[];
  completedCount: number;
  totalCount: number;
  earnedXp: number;
  totalPossibleXp: number;
}

export interface WeekDayStatus {
  date: string;
  shortLabel: string;
  isToday: boolean;
  status: 'completed' | 'rest' | 'none';
}

export interface WeeklyGoalSummary {
  completedDays: number;
  targetDays: number;
  weekDays: WeekDayStatus[];
}

export function computeDailyQuests(todayLog: DailyWorkoutLog): DailyQuestSummary {
  const { completedSets } = summarizeLogProgress(todayLog);
  const finishedExercise = todayLog.exercises.some(
    (ex) => ex.sets.length > 0 && ex.sets.every((set) => set.completed === true)
  );
  const progress: Omit<DailyQuestItem, 'completed'>[] = [
    {
      id: 'q_sets_3',
      icon: 'sets',
      title: '完成 3 组',
      current: Math.min(3, completedSets),
      target: 3,
      xpReward: 15,
    },
    {
      id: 'q_exercise_1',
      icon: 'exercise',
      title: '攻克 1 动作',
      current: finishedExercise ? 1 : 0,
      target: 1,
      xpReward: 20,
    },
    {
      id: 'q_checkin',
      icon: 'checkin',
      title: '每日打卡',
      current: todayLog.status === 'completed' ? 1 : 0,
      target: 1,
      xpReward: 25,
    },
  ];
  const quests = progress.map((quest) => ({ ...quest, completed: quest.current >= quest.target }));
  const completed = quests.filter((quest) => quest.completed);
  return {
    quests,
    completedCount: completed.length,
    totalCount: quests.length,
    earnedXp: completed.reduce((sum, quest) => sum + quest.xpReward, 0),
    totalPossibleXp: quests.reduce((sum, quest) => sum + quest.xpReward, 0),
  };
}

const WEEKDAY_SHORT = ['一', '二', '三', '四', '五', '六', '日'];

export function computeWeeklyGoalSummary(
  logs: Record<string, DailyWorkoutLog>,
  referenceToday: string,
  targetDays = 3
): WeeklyGoalSummary {
  const monday = addDays(referenceToday, -getWeekdayIndexMon0(referenceToday));
  const weekDays = WEEKDAY_SHORT.map((shortLabel, index): WeekDayStatus => {
    const date = addDays(monday, index);
    const status = logs[date]?.status;
    return {
      date,
      shortLabel,
      isToday: date === referenceToday,
      status: status === 'completed' || status === 'rest' ? status : 'none',
    };
  });
  return {
    completedDays: weekDays.filter((day) => day.status === 'completed').length,
    targetDays: Math.max(1, targetDays),
    weekDays,
  };
}
