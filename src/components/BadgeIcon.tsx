import React, { useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { BadgeDefinition } from '../types/fitness';

interface BadgeIconProps {
  badge: BadgeDefinition;
  unlocked: boolean;
  size?: number;
}

const DEPTH_COLORS: Record<string, string> = {
  rocket: '#A62D19',
  flame: '#A61626',
  bolt: '#963C0A',
  crown: '#402096',
  star: '#183794',
  medal: '#07535A',
  trophy: '#A54A08',
  dumbbell: '#971758',
  shield: '#2E207C',
  sparkles: '#065348',
  compass: '#14447E',
  gem: '#8B1336',
};

const HEX = 'M44 6 Q50 2.5 56 6 L85 22 Q91 25.5 91 32 V66 Q91 73 85 76 L56 92 Q50 95.5 44 92 L15 76 Q9 73 9 66 V32 Q9 25.5 15 22 Z';
const STAR = 'M50 24 L57 39 L74 41 L61.5 53 L65 70 L50 62 L35 70 L38.5 53 L26 41 L43 39 Z';

interface EmblemProps {
  icon: string;
  metal: string;
  shade: string;
  accent: string;
  light: string;
}

function Emblem({ icon, metal, shade, accent, light }: EmblemProps) {
  const bevel = { fill: metal, stroke: shade, strokeWidth: 2, strokeLinejoin: 'round' as const };
  switch (icon) {
    case 'rocket':
      return (
        <G transform="rotate(36 50 49)">
          <Path d="M45 60 Q38 68 50 79 Q62 68 55 60Z" fill={accent} />
          <Path d="M47 63 Q46 68 50 72 Q54 68 53 63Z" fill={light} />
          <Path d="M41 44 Q30 49 32 65 L43 59 H57 L68 65 Q70 49 59 44Z" {...bevel} />
          <Path d="M50 20 Q33 33 41 61 H59 Q67 33 50 20Z" {...bevel} />
          <Path d="M43 33 Q46 26 50 23 Q54 26 57 33Z" fill={accent} />
          <Circle cx="50" cy="44" r="6.3" fill={shade} />
          <Circle cx="48.5" cy="42.5" r="2.3" fill={light} />
          <Path d="M43 57 H57" stroke={shade} strokeWidth="3" strokeLinecap="round" />
        </G>
      );
    case 'flame':
      return (
        <G>
          <Path d="M47 22 C61 30 57 40 62 43 Q66 40 65 35 C82 54 66 74 50 74 C30 74 22 54 37 38 Q36 46 41 48 C38 37 51 35 47 22Z" {...bevel} />
          <Path d="M50 42 C53 51 64 56 59 65 Q51 76 41 65 Q35 58 45 51 L45 57 Q51 52 50 42Z" fill={shade} />
          <Path d="M50 55 Q62 67 50 70 Q42 68 50 55Z" fill={accent} />
        </G>
      );
    case 'bolt':
      return (
        <G>
          <Path d="M55 22 L28 53 H46 L40 77 L73 41 H54 L63 22Z" {...bevel} />
          <Path d="M35 50 L57 26 L47 46 H63 L45 69 L51 50Z" fill={accent} />
          <Path d="M29 35 L38 39 M63 61 L71 65" stroke={light} strokeWidth="3.5" strokeLinecap="round" />
        </G>
      );
    case 'crown':
      return (
        <G>
          <Path d="M25 35 L40 46 L50 29 L60 46 L75 35 L68 62 H32Z" {...bevel} />
          <Rect x="31" y="62" width="38" height="7" rx="3.5" {...bevel} />
          <Circle cx="25" cy="35" r="4" fill={accent} />
          <Circle cx="50" cy="28" r="4.5" fill={accent} />
          <Circle cx="75" cy="35" r="4" fill={accent} />
          <Path d="M50 42 L56 50 L50 58 L44 50Z" fill={shade} />
          <Path d="M50 45 V55 L46 50Z" fill={accent} />
        </G>
      );
    case 'star':
      return (
        <G>
          <Path d={STAR} {...bevel} strokeWidth="4" />
          <Path d={STAR} fill={metal} stroke={light} strokeWidth="1.5" strokeLinejoin="round" />
          <Path d="M50 26 V49 L57 39Z M50 49 L72 42 L61 53Z M50 49 L64 69 L50 61Z M50 49 L36 69 L39 53Z M50 49 L28 42 L43 39Z" fill={accent} />
          <Circle cx="50" cy="49" r="4" fill={light} />
        </G>
      );
    case 'medal':
      return (
        <G>
          <Path d="M29 28 H44 L58 49 H43Z M71 28 H56 L42 49 H57Z" {...bevel} />
          <Path d="M36 30 L47 46 M64 30 L53 46" stroke={accent} strokeWidth="4" />
          <Circle cx="50" cy="56" r="18.5" {...bevel} />
          <Circle cx="50" cy="56" r="13" fill={shade} />
          <Path d={STAR} transform="translate(26 33) scale(.48)" fill={accent} />
        </G>
      );
    case 'dumbbell':
      return (
        <G transform="rotate(-32 50 49)">
          <Rect x="19" y="44" width="62" height="10" rx="4" {...bevel} />
          <Rect x="23" y="37" width="8" height="24" rx="4" {...bevel} />
          <Rect x="69" y="37" width="8" height="24" rx="4" {...bevel} />
          <Rect x="30" y="31" width="11" height="36" rx="4" {...bevel} />
          <Rect x="59" y="31" width="11" height="36" rx="4" {...bevel} />
          <Path d="M35 38 V50 M64 38 V50" stroke={light} strokeWidth="4" strokeLinecap="round" />
        </G>
      );
    case 'shield':
      return (
        <G>
          <Path d="M50 24 Q59 31 72 32 V46 Q72 64 50 75 Q28 64 28 46 V32 Q41 31 50 24Z" {...bevel} />
          <Path d="M50 32 Q59 37 65 37 V46 Q65 59 50 67 Q35 59 35 46 V37Z" fill={shade} />
          <Path d="M50 32 V67 Q35 59 35 46 V37Z" fill={light} opacity=".2" />
          <Path d="M41 48 L48 55 L60 42" fill="none" stroke={light} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </G>
      );
    case 'sparkles':
      return (
        <G>
          <Path d="M44 25 C47 43 50 46 65 50 C50 54 47 57 44 74 C41 57 38 54 24 50 C38 46 41 43 44 25Z" {...bevel} />
          <Path d="M44 40 L50 50 L44 60 L38 50Z" fill={accent} />
          <Path d="M65 24 Q66 34 76 35 Q66 36 65 46 Q64 36 54 35 Q64 34 65 24Z" fill={accent} />
          <Path d="M65 55 Q66 62 73 63 Q66 64 65 71 Q64 64 57 63 Q64 62 65 55Z" fill={light} />
          <Circle cx="30" cy="35" r="3" fill={light} />
        </G>
      );
    case 'compass':
      return (
        <G>
          <Circle cx="50" cy="49" r="24" {...bevel} />
          <Circle cx="50" cy="49" r="18.5" fill={shade} />
          <Path d="M50 30 V35 M50 63 V68 M31 49 H36 M64 49 H69" stroke={light} strokeWidth="3" />
          <Path d="M65 34 L56 55 L35 64 L44 43Z" fill={light} />
          <Path d="M65 34 L56 55 L44 43Z" fill={accent} />
          <Circle cx="50" cy="49" r="3.5" fill={shade} />
        </G>
      );
    case 'gem':
      return (
        <G>
          <Path d="M34 31 H66 L76 44 L50 73 L24 44Z" {...bevel} />
          <Path d="M25 44 H40 L50 71Z M60 44 H75 L50 71Z M40 44 L50 32 L60 44Z" fill={accent} />
          <Path d="M26 44 H74 M34 32 L40 44 L50 32 L60 44 L66 32 M40 44 L50 71 L60 44" fill="none" stroke={shade} strokeWidth="2" strokeLinejoin="round" />
        </G>
      );
    case 'trophy':
    default:
      return (
        <G>
          <Path d="M35 34 H25 Q25 51 41 52 M65 34 H75 Q75 51 59 52" fill="none" stroke={accent} strokeWidth="5" strokeLinejoin="round" />
          <Path d="M46 54 H54 Q53 66 63 66 V71 H37 V66 Q47 66 46 54Z" {...bevel} />
          <Path d="M33 28 H67 Q67 59 50 59 Q33 59 33 28Z" {...bevel} />
          <Path d={STAR} transform="translate(31 25) scale(.38)" fill={shade} />
          <Rect x="31" y="26" width="38" height="5" rx="2.5" fill={light} />
        </G>
      );
  }
}

export function BadgeIcon({ badge, unlocked, size = 54 }: BadgeIconProps) {
  const instance = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = `badge_${badge.id}_${unlocked ? 'on' : 'off'}_${instance}`;
  const color = unlocked ? badge.color : '#D1DAE4';
  const soft = unlocked ? badge.softColor : '#F2F6FA';
  const shade = unlocked ? DEPTH_COLORS[badge.icon] ?? '#754526' : '#94A3B6';
  const accent = unlocked ? '#FFB735' : '#C0CCDA';
  const light = unlocked ? '#FFFFFF' : '#F5F8FB';

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id={`${id}_glow`} cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="55%" stopColor={color} stopOpacity=".38" />
          <Stop offset="100%" stopColor={color} stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id={`${id}_rim`} x1="20%" y1="0%" x2="80%" y2="100%">
          <Stop offset="0%" stopColor={soft} />
          <Stop offset="20%" stopColor={color} />
          <Stop offset="37%" stopColor={light} />
          <Stop offset="50%" stopColor={soft} />
          <Stop offset="72%" stopColor={color} />
          <Stop offset="91%" stopColor={soft} />
          <Stop offset="100%" stopColor={color} />
        </LinearGradient>
        <LinearGradient id={`${id}_face`} x1="30%" y1="0%" x2="65%" y2="100%">
          <Stop offset="0%" stopColor={unlocked ? color : soft} />
          <Stop offset="53%" stopColor={color} />
          <Stop offset="100%" stopColor={unlocked ? shade : '#BAC7D6'} />
        </LinearGradient>
        <LinearGradient id={`${id}_metal`} x1="0%" y1="0%" x2="25%" y2="100%">
          <Stop offset="0%" stopColor={light} />
          <Stop offset="55%" stopColor={unlocked ? '#FFF7D9' : '#E9EEF4'} />
          <Stop offset="100%" stopColor={unlocked ? '#FFCE62' : '#DAE2EC'} />
        </LinearGradient>
      </Defs>

      <Ellipse cx="50" cy="54" rx="50" ry="46" fill={`url(#${id}_glow)`} />
      <Path d={HEX} transform="translate(0 3)" fill={shade} stroke={shade} strokeWidth="3" />
      <Path d={HEX} fill={`url(#${id}_rim)`} stroke={color} strokeWidth="2" />
      <Path d={HEX} transform="translate(5 4.9) scale(.9)" fill={shade} stroke={light} strokeWidth="1.8" />
      <Path d={HEX} transform="translate(7 6.86) scale(.86)" fill={`url(#${id}_face)`} />
      <Path d="M16 46 V35 Q16 29 22 26 L45 13 Q50 10 55 13 L78 26 Q84 29 84 35 V39 Q49 29 16 46Z" fill={light} opacity=".23" />
      <Path d="M21 25 L45 12 Q50 9 55 12 L64 17" stroke={light} strokeWidth="2.5" strokeLinecap="round" fill="none" opacity=".85" />
      <Path d="M20 68 L48 84 Q50 85 52 84 L80 68 Q49 80 20 68Z" fill={soft} opacity=".25" />
      <Emblem icon={badge.icon} metal={`url(#${id}_metal)`} shade={shade} accent={accent} light={light} />
      {unlocked && (
        <Path d="M80 15 Q81 24 90 25 Q81 26 80 35 Q79 26 70 25 Q79 24 80 15Z" fill={light} />
      )}
    </Svg>
  );
}
