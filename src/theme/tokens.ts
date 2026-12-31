import type { ExerciseCategory } from '../types/fitness';

export const COLORS = {
  bg: '#F7F6F2',
  card: '#FFFFFF',
  cardSoft: '#FCFBF8',
  border: '#E8E4DA',
  borderStrong: '#D8D2C5',

  primary: '#FF6B2C',
  primaryDark: '#D94E14',
  primarySoft: '#FFF0E8',
  primaryBorder: '#FFD2BD',

  success: '#22C55E',
  successDark: '#16A34A',
  successSoft: '#DCFCE7',
  successBorder: '#BBF7D0',

  gold: '#F59E0B',
  goldDark: '#D97706',
  goldSoft: '#FEF3C7',
  goldBorder: '#FDE68A',

  blue: '#3B82F6',
  blueSoft: '#DBEAFE',
  purple: '#8B5CF6',
  purpleSoft: '#EDE9FE',

  danger: '#EF4444',
  dangerSoft: '#FEE2E2',

  ink: '#1E293B',
  inkSecondary: '#526075',
  inkMuted: '#94A3B8',
  white: '#FFFFFF',
} as const;

export interface CategoryMeta {
  key: ExerciseCategory;
  label: string;
  shortLabel: string;
  color: string;
  softBg: string;
  border: string;
  emoji: string;
}

export const CATEGORY_LIST: CategoryMeta[] = [
  {
    key: 'chest',
    label: '胸部',
    shortLabel: '胸',
    color: '#EF4444',
    softBg: '#FEE2E2',
    border: '#FECACA',
    emoji: '🔥',
  },
  {
    key: 'back',
    label: '背部',
    shortLabel: '背',
    color: '#2563EB',
    softBg: '#DBEAFE',
    border: '#BFDBFE',
    emoji: '🪽',
  },
  {
    key: 'legs',
    label: '臀腿',
    shortLabel: '腿',
    color: '#7C3AED',
    softBg: '#EDE9FE',
    border: '#DDD6FE',
    emoji: '⚡',
  },
  {
    key: 'shoulders',
    label: '肩部',
    shortLabel: '肩',
    color: '#D97706',
    softBg: '#FEF3C7',
    border: '#FDE68A',
    emoji: '🛡️',
  },
  {
    key: 'arms',
    label: '手臂',
    shortLabel: '臂',
    color: '#DB2777',
    softBg: '#FCE7F3',
    border: '#FBCFE8',
    emoji: '💪',
  },
  {
    key: 'core',
    label: '核心',
    shortLabel: '核心',
    color: '#0D9488',
    softBg: '#CCFBF1',
    border: '#99F6E4',
    emoji: '🎯',
  },
  {
    key: 'cardio',
    label: '有氧',
    shortLabel: '有氧',
    color: '#EA580C',
    softBg: '#FFEDD5',
    border: '#FED7AA',
    emoji: '🏃',
  },
  {
    key: 'stretch',
    label: '拉伸',
    shortLabel: '拉伸',
    color: '#059669',
    softBg: '#D1FAE5',
    border: '#A7F3D0',
    emoji: '🌿',
  },
];

export const CATEGORY_MAP: Record<ExerciseCategory, CategoryMeta> = CATEGORY_LIST.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<ExerciseCategory, CategoryMeta>
);

export const AVATAR_PRESETS = [
  { id: 'flame', label: '燃力小火', bg: '#FFF0E8', accent: '#FF6B2C', emoji: '🔥' },
  { id: 'bolt', label: '闪电侠', bg: '#FEF3C7', accent: '#D97706', emoji: '⚡' },
  { id: 'muscle', label: '铁馆猛士', bg: '#DBEAFE', accent: '#2563EB', emoji: '💪' },
  { id: 'sprout', label: '元气新芽', bg: '#DCFCE7', accent: '#16A34A', emoji: '🌱' },
  { id: 'star', label: '自律之星', bg: '#EDE9FE', accent: '#7C3AED', emoji: '🌟' },
  { id: 'cat', label: '健身喵', bg: '#FCE7F3', accent: '#DB2777', emoji: '🐱' },
] as const;

export const WEEKDAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'] as const;

export const SHADOW_CARD = {
  backgroundColor: COLORS.card,
  borderRadius: 20,
  borderWidth: 1.5,
  borderColor: COLORS.border,
  borderBottomWidth: 3.5,
  borderBottomColor: COLORS.borderStrong,
} as const;
