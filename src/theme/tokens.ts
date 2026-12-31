import { Platform, type TextStyle, type ViewStyle } from 'react-native';
import type { ExerciseCategory } from '../types/fitness';

export const COLORS = {
  // Warm editorial canvas & desktop studio backdrop
  studioBg: '#E6E2D8',
  bg: '#F4F2EC',
  card: '#FFFFFF',
  cardSoft: '#FAF9F5',
  surfaceMuted: '#EFECE4',
  border: '#E7E3D8',
  borderStrong: '#D5CFC1',

  // Primary Flame / Sunset Tangerine
  primary: '#FF6224',
  primaryLight: '#FF8647',
  primaryDark: '#D8430A',
  primarySoft: '#FFF0E7',
  primaryBorder: '#FFD0B5',

  // Completion Emerald
  success: '#16B364',
  successLight: '#34D399',
  successDark: '#0E8A4B',
  successSoft: '#E3FCEF',
  successBorder: '#A7F3D0',

  // Trophy Gold
  gold: '#F59E0B',
  goldLight: '#FBBF24',
  goldDark: '#B45309',
  goldSoft: '#FEF6DC',
  goldBorder: '#FDE68A',

  // Athletic Deep Slate (high-contrast hero accents)
  slateDark: '#161E2E',
  slateMid: '#253147',
  slateSoft: '#EEF2F6',

  blue: '#2563EB',
  blueSoft: '#E8F0FE',
  blueBorder: '#BFDBFE',
  purple: '#7C3AED',
  purpleSoft: '#F1ECFE',
  purpleBorder: '#DDD6FE',

  danger: '#E11D48',
  dangerSoft: '#FFE4E8',

  ink: '#151D2C',
  inkSecondary: '#516076',
  inkMuted: '#8B98AB',
  white: '#FFFFFF',
} as const;

export const FONT_FAMILY = Platform.select({
  web: '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  default: undefined,
});

export const TABULAR_NUMS: TextStyle = {
  fontVariant: ['tabular-nums'],
};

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
    color: '#E11D48',
    softBg: '#FFE4EA',
    border: '#FECDD3',
    emoji: '🔥',
  },
  {
    key: 'back',
    label: '背部',
    shortLabel: '背',
    color: '#2563EB',
    softBg: '#E4EEFF',
    border: '#BFDBFE',
    emoji: '🪽',
  },
  {
    key: 'legs',
    label: '臀腿',
    shortLabel: '腿',
    color: '#7C3AED',
    softBg: '#EFE9FF',
    border: '#DDD6FE',
    emoji: '⚡',
  },
  {
    key: 'shoulders',
    label: '肩部',
    shortLabel: '肩',
    color: '#D97706',
    softBg: '#FEF3D6',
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
    softBg: '#D8FAF4',
    border: '#99F6E4',
    emoji: '🎯',
  },
  {
    key: 'cardio',
    label: '有氧',
    shortLabel: '有氧',
    color: '#EA580C',
    softBg: '#FFEDE0',
    border: '#FED7AA',
    emoji: '🏃',
  },
  {
    key: 'stretch',
    label: '拉伸',
    shortLabel: '拉伸',
    color: '#059669',
    softBg: '#DAF8EC',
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
  { id: 'flame', label: '燃力小火', bg: '#FFF0E7', accent: '#FF6224', emoji: '🔥' },
  { id: 'bolt', label: '闪电侠', bg: '#FEF3C7', accent: '#D97706', emoji: '⚡' },
  { id: 'muscle', label: '铁馆猛士', bg: '#DBEAFE', accent: '#2563EB', emoji: '💪' },
  { id: 'sprout', label: '元气新芽', bg: '#DCFCE7', accent: '#16A34A', emoji: '🌱' },
  { id: 'star', label: '自律之星', bg: '#EDE9FE', accent: '#7C3AED', emoji: '🌟' },
  { id: 'cat', label: '健身喵', bg: '#FCE7F3', accent: '#DB2777', emoji: '🐱' },
] as const;

export const WEEKDAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'] as const;
export const WEEKDAY_SHORT = ['一', '二', '三', '四', '五', '六', '日'] as const;

export const SHADOW_CARD: ViewStyle = {
  backgroundColor: COLORS.card,
  borderRadius: 22,
  borderWidth: 1,
  borderColor: COLORS.border,
  borderBottomWidth: 3,
  borderBottomColor: COLORS.borderStrong,
  ...(Platform.OS === 'web'
    ? ({
        boxShadow: '0 6px 18px rgba(21, 29, 44, 0.05)',
      } as ViewStyle)
    : {
        shadowColor: '#151D2C',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 2,
      }),
};

export const ELEVATED_HERO_SHADOW: ViewStyle =
  Platform.OS === 'web'
    ? ({
        boxShadow: '0 14px 28px rgba(255, 98, 36, 0.22)',
      } as ViewStyle)
    : {
        shadowColor: '#FF6224',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.24,
        shadowRadius: 16,
        elevation: 6,
      };

export const SLATE_HERO_SHADOW: ViewStyle =
  Platform.OS === 'web'
    ? ({
        boxShadow: '0 14px 28px rgba(22, 30, 46, 0.20)',
      } as ViewStyle)
    : {
        shadowColor: '#161E2E',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.22,
        shadowRadius: 14,
        elevation: 5,
      };
