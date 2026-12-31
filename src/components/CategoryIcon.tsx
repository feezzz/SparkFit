import React, { useId } from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { ExerciseCategory } from '../types/fitness';

export type WorkoutBadgeKind = ExerciseCategory | 'fullbody' | 'custom';

export interface CategoryIconProps {
  kind: WorkoutBadgeKind;
  size?: number;
}

const BADGE_PALETTES: Record<
  WorkoutBadgeKind,
  { top: string; bottom: string; lip: string; accent: string }
> = {
  chest: { top: '#FF6B6B', bottom: '#E63946', lip: '#B81D2B', accent: '#FFE066' },
  back: { top: '#38BDF8', bottom: '#1CB0F6', lip: '#127CB5', accent: '#E0F7FF' },
  legs: { top: '#C084FC', bottom: '#9333EA', lip: '#6B21A8', accent: '#FDE68A' },
  shoulders: { top: '#FFB347', bottom: '#FF8C00', lip: '#C96600', accent: '#FFF3C4' },
  arms: { top: '#FB7185', bottom: '#EC4899', lip: '#BE185D', accent: '#FFE4F0' },
  core: { top: '#2DD4BF', bottom: '#0D9488', lip: '#0F6B63', accent: '#CCFBF1' },
  cardio: { top: '#FF8A4C', bottom: '#FF541E', lip: '#C8370B', accent: '#FFE066' },
  stretch: { top: '#7CE826', bottom: '#58CC02', lip: '#3F9400', accent: '#ECFCCB' },
  fullbody: { top: '#60A5FA', bottom: '#2563EB', lip: '#1D4ED8', accent: '#FFE066' },
  custom: { top: '#D98BFF', bottom: '#A560E8', lip: '#7B3AC2', accent: '#FFE066' },
};

function CategoryGlyph({ kind, accent }: { kind: WorkoutBadgeKind; accent: string }) {
  switch (kind) {
    case 'chest':
      // Chunky barbell bench icon
      return (
        <G>
          <Rect x="22" y="45" width="56" height="9" rx="4.5" fill="#FFFFFF" />
          <Rect x="26" y="33" width="11" height="33" rx="4.5" fill="#FFFFFF" />
          <Rect x="63" y="33" width="11" height="33" rx="4.5" fill="#FFFFFF" />
          <Rect x="17" y="38" width="7" height="23" rx="3.5" fill={accent} />
          <Rect x="76" y="38" width="7" height="23" rx="3.5" fill={accent} />
        </G>
      );
    case 'back':
      // Pull-up bar + dynamic winged V-taper
      return (
        <G>
          <Rect x="22" y="28" width="56" height="7" rx="3.5" fill={accent} />
          <Path
            d="M27 42 Q50 37 73 42 L61 72 Q50 76 39 72 Z"
            fill="#FFFFFF"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <Path
            d="M50 45 V67 M39 51 L50 58 L61 51"
            stroke="#127CB5"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </G>
      );
    case 'legs':
      // Dynamic power bolt
      return (
        <G>
          <Path
            d="M56 22 L29 53 H48 L42 78 L72 44 H53 L61 22 Z"
            fill="#FFFFFF"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <Circle cx="69" cy="67" r="5" fill={accent} />
        </G>
      );
    case 'shoulders':
      // Broad athletic shield
      return (
        <G>
          <Path
            d="M50 23 L74 33 V49 C74 64 64 74 50 79 C36 74 26 64 26 49 V33 Z"
            fill="#FFFFFF"
          />
          <Path
            d="M50 32 L65 39 V49 C65 59 58 66 50 70 C42 66 35 59 35 49 V39 Z"
            fill={accent}
          />
          <Path
            d="M42 50 L48 56 L59 44"
            stroke="#C96600"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </G>
      );
    case 'arms':
      // Angled twin-plate dumbbell
      return (
        <G transform="rotate(-32 50 50)">
          <Rect x="21" y="45" width="58" height="10" rx="5" fill="#FFFFFF" />
          <Rect x="25" y="34" width="11" height="32" rx="4.5" fill="#FFFFFF" />
          <Rect x="64" y="34" width="11" height="32" rx="4.5" fill="#FFFFFF" />
          <Rect x="18" y="39" width="6" height="22" rx="3" fill={accent} />
          <Rect x="76" y="39" width="6" height="22" rx="3" fill={accent} />
        </G>
      );
    case 'core':
      // Target core rings + center spark
      return (
        <G>
          <Circle cx="50" cy="50" r="24" fill="none" stroke="#FFFFFF" strokeWidth="6" />
          <Circle cx="50" cy="50" r="13" fill="none" stroke={accent} strokeWidth="5" />
          <Circle cx="50" cy="50" r="5.5" fill="#FFFFFF" />
        </G>
      );
    case 'cardio':
      // Blazing heart-beat flame
      return (
        <G>
          <Path
            d="M51 22 C63 32 73 43 73 57 C73 70 63 79 50 79 C37 79 27 70 27 57 C27 46 35 37 40 31 C41 36 45 37 47 33 C49 29 50 26 51 22 Z"
            fill="#FFFFFF"
          />
          <Path
            d="M50 45 C56 51 61 56 61 63 C61 69 56 73 50 73 C44 73 39 69 39 63 C39 56 44 51 50 45 Z"
            fill={accent}
          />
        </G>
      );
    case 'stretch':
      // Fresh balance leaf
      return (
        <G>
          <Path
            d="M72 26 C44 26 27 43 27 71 C55 71 72 54 72 26 Z"
            fill="#FFFFFF"
          />
          <Path
            d="M32 68 Q48 52 65 34"
            stroke="#3F9400"
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
          />
          <Circle cx="34" cy="34" r="5" fill={accent} />
        </G>
      );
    case 'fullbody':
      // Joyful jumping star buddy
      return (
        <G>
          <Circle cx="50" cy="29" r="8.5" fill={accent} />
          <Path
            d="M27 44 L50 42 L73 44 M50 42 V58 L35 76 M50 58 L65 76"
            stroke="#FFFFFF"
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </G>
      );
    case 'custom':
    default:
      // Sparkle star trio
      return (
        <G>
          <Path
            d="M46 22 C49 40 52 43 70 46 C52 49 49 52 46 70 C43 52 40 49 22 46 C40 43 43 40 46 22 Z"
            fill="#FFFFFF"
          />
          <Path
            d="M71 54 C72 62 74 64 82 65 C74 66 72 68 71 76 C70 68 68 66 60 65 C68 64 70 62 71 54 Z"
            fill={accent}
          />
          <Circle cx="28" cy="29" r="4" fill={accent} />
        </G>
      );
  }
}

export function CategoryIcon({ kind, size = 46 }: CategoryIconProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const gradId = `cat_grad_${kind}_${uid}`;
  const p = BADGE_PALETTES[kind] ?? BADGE_PALETTES.core;

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id={gradId} x1="20%" y1="0%" x2="80%" y2="100%">
          <Stop offset="0%" stopColor={p.top} />
          <Stop offset="100%" stopColor={p.bottom} />
        </LinearGradient>
      </Defs>

      {/* Chunky 3D Duolingo bottom lip */}
      <Rect x="4" y="10" width="92" height="86" rx="26" fill={p.lip} />
      {/* Main candy tile face */}
      <Rect x="4" y="4" width="92" height="85" rx="26" fill={`url(#${gradId})`} />
      {/* Soft top specular sheen */}
      <Path
        d="M24 11 H76 Q87 11 89 22 Q50 31 11 22 Q13 11 24 11 Z"
        fill="#FFFFFF"
        opacity={0.22}
      />

      <CategoryGlyph kind={kind} accent={p.accent} />
    </Svg>
  );
}
