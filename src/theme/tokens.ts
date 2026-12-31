import { Platform, type TextStyle, type ViewStyle } from 'react-native';
import type { ExerciseCategory } from '../types/fitness';

/**
 * Duolingo-inspired Tactile Toy-Card Design System:
 * Pure crisp canvas, bold 2px outlines, chunky 4px 3D bottom lips, high-energy candy-athletic hues.
 */
export const COLORS = {
  studioBg: '#EEF2F5',
  bg: '#F7F8FA',
  card: '#FFFFFF',
  cardSoft: '#F7F8FA',
  surfaceMuted: '#EFEFEF',
  border: '#E5E5E5',
  borderStrong: '#CECECE',

  // Duo Feather Green — primary check-in & victory
  duoGreen: '#58CC02',
  duoGreenDark: '#46A302',
  duoGreenSoft: '#E9FBD5',
  duoGreenBorder: '#A5E86A',

  // Duo Blaze Orange — flame streak & energy
  primary: '#FF9600',
  primaryLight: '#FFB133',
  primaryDark: '#D97B00',
  primarySoft: '#FFF3DC',
  primaryBorder: '#FFD485',

  // Semantic aliases
  success: '#58CC02',
  successLight: '#78E026',
  successDark: '#46A302',
  successSoft: '#E9FBD5',
  successBorder: '#A5E86A',

  // Duo Sun Gold — XP & crowns
  gold: '#FFC800',
  goldLight: '#FFD93B',
  goldDark: '#CC9900',
  goldSoft: '#FFF8D6',
  goldBorder: '#FFE27A',

  // Duo Macaw Blue — plans & actions
  blue: '#1CB0F6',
  blueDark: '#1899D6',
  blueSoft: '#E3F6FF',
  blueBorder: '#9CE0FF',

  // Duo Beetle Purple — quests & custom items
  purple: '#CE82FF',
  purpleDark: '#A560E8',
  purpleSoft: '#F6EBFF',
  purpleBorder: '#E2BCFF',

  // Athletic Slate
  slateDark: '#2B3445',
  slateMid: '#3E4B63',
  slateSoft: '#EEF2F6',

  // Duo Cardinal Red
  danger: '#FF4B4B',
  dangerDark: '#DC2626',
  dangerSoft: '#FFE8E8',

  ink: '#3C3C3C',
  inkStrong: '#24292F',
  inkSecondary: '#777777',
  inkMuted: '#AFAFAF',
  white: '#FFFFFF',
} as const;

export const FONT_FAMILY = Platform.select({
  web: '"Nunito", "M PLUS Rounded 1c", "Noto Sans SC", "PingFang SC", "HarmonyOS Sans SC", -apple-system, BlinkMacSystemFont, sans-serif',
  default: 'Nunito_700Bold',
});

export const FONT_DISPLAY = Platform.select({
  web: '"Fredoka", "M PLUS Rounded 1c", "Noto Sans SC", "PingFang SC", sans-serif',
  default: 'Fredoka_700Bold',
});

export const TABULAR_NUMS: TextStyle = {
  fontVariant: ['tabular-nums'],
  fontFamily: FONT_DISPLAY,
};

export interface CategoryMeta {
  key: ExerciseCategory;
  label: string;
  shortLabel: string;
  color: string;
  darkColor: string;
  softBg: string;
  border: string;
  emoji: string;
}

export const CATEGORY_LIST: CategoryMeta[] = [
  {
    key: 'chest',
    label: '胸部',
    shortLabel: '胸',
    color: '#FF4B4B',
    darkColor: '#D93232',
    softBg: '#FFE8E8',
    border: '#FFC2C2',
    emoji: '🔥',
  },
  {
    key: 'back',
    label: '背部',
    shortLabel: '背',
    color: '#1CB0F6',
    darkColor: '#168DC7',
    softBg: '#E3F6FF',
    border: '#A6E2FF',
    emoji: '🪽',
  },
  {
    key: 'legs',
    label: '臀腿',
    shortLabel: '腿',
    color: '#A560E8',
    darkColor: '#8241C4',
    softBg: '#F4E9FF',
    border: '#DFC2FF',
    emoji: '⚡',
  },
  {
    key: 'shoulders',
    label: '肩部',
    shortLabel: '肩',
    color: '#FF9600',
    darkColor: '#D97B00',
    softBg: '#FFF3DC',
    border: '#FFD485',
    emoji: '🛡️',
  },
  {
    key: 'arms',
    label: '手臂',
    shortLabel: '臂',
    color: '#F43F8A',
    darkColor: '#CC276B',
    softBg: '#FFE8F2',
    border: '#FFC2DC',
    emoji: '💪',
  },
  {
    key: 'core',
    label: '核心',
    shortLabel: '核心',
    color: '#00CD9C',
    darkColor: '#00A37C',
    softBg: '#DFFBF3',
    border: '#99F0DA',
    emoji: '🎯',
  },
  {
    key: 'cardio',
    label: '有氧',
    shortLabel: '有氧',
    color: '#FF7033',
    darkColor: '#D9531A',
    softBg: '#FFEDE5',
    border: '#FFCBB5',
    emoji: '🏃',
  },
  {
    key: 'stretch',
    label: '拉伸',
    shortLabel: '拉伸',
    color: '#58CC02',
    darkColor: '#46A302',
    softBg: '#E9FBD5',
    border: '#B8EC8A',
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
  { id: 'flame', label: '燃燃', bg: '#FFF3DC', accent: '#FF9600', emoji: '🔥' },
  { id: 'bolt', label: '闪电', bg: '#FFF8D6', accent: '#FFC800', emoji: '⚡' },
  { id: 'muscle', label: '铁馆', bg: '#E3F6FF', accent: '#1CB0F6', emoji: '💪' },
  { id: 'sprout', label: '元气', bg: '#E9FBD5', accent: '#58CC02', emoji: '🌱' },
  { id: 'star', label: '自律', bg: '#F6EBFF', accent: '#A560E8', emoji: '🌟' },
  { id: 'cat', label: '健喵', bg: '#FFE8F2', accent: '#F43F8A', emoji: '🐱' },
] as const;

export const WEEKDAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'] as const;
export const WEEKDAY_SHORT = ['一', '二', '三', '四', '五', '六', '日'] as const;

/** Signature Duolingo chunky white tactile card (2px outline + 4px 3D bottom lip) */
export const DUO_CARD: ViewStyle = {
  backgroundColor: COLORS.card,
  borderRadius: 20,
  borderWidth: 2,
  borderColor: COLORS.border,
  borderBottomWidth: 4,
  borderBottomColor: COLORS.border,
};

/** Backward-compatible alias */
export const SHADOW_CARD: ViewStyle = DUO_CARD;

export const ELEVATED_HERO_SHADOW: ViewStyle =
  Platform.OS === 'web'
    ? ({
        boxShadow: '0 8px 20px rgba(88, 204, 2, 0.18)',
      } as ViewStyle)
    : {
        shadowColor: '#58CC02',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.18,
        shadowRadius: 12,
        elevation: 4,
      };

export const SLATE_HERO_SHADOW: ViewStyle =
  Platform.OS === 'web'
    ? ({
        boxShadow: '0 8px 20px rgba(28, 176, 246, 0.2)',
      } as ViewStyle)
    : {
        shadowColor: '#1CB0F6',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.18,
        shadowRadius: 12,
        elevation: 4,
      };
