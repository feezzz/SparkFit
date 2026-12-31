import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { COLORS } from '../theme/tokens';
import type { MuscleGroupId } from '../types/fitness';

interface MuscleAnatomySvgProps {
  primaryMuscles: MuscleGroupId[];
  secondaryMuscles: MuscleGroupId[];
  compact?: boolean;
}

const BASE_BODY = '#253348';
const BASE_STROKE = '#3B4E6B';
const PRIMARY_FILL = '#F97316';
const PRIMARY_STROKE = '#FDBA74';
const SECONDARY_FILL = '#38BDF8';
const SECONDARY_STROKE = '#BAE6FD';

export function MuscleAnatomySvg({
  primaryMuscles,
  secondaryMuscles,
  compact = false,
}: MuscleAnatomySvgProps) {
  const primarySet = new Set(primaryMuscles);
  const secondarySet = new Set(secondaryMuscles);
  const isCardioPrimary = primarySet.has('full_cardio');
  const isCardioSecondary = secondarySet.has('full_cardio');

  const fillFor = (id: MuscleGroupId): string => {
    if (primarySet.has(id)) return PRIMARY_FILL;
    if (secondarySet.has(id)) return SECONDARY_FILL;
    if (isCardioPrimary) return 'rgba(249, 115, 22, 0.34)';
    if (isCardioSecondary) return 'rgba(56, 189, 248, 0.28)';
    return BASE_BODY;
  };

  const strokeFor = (id: MuscleGroupId): string => {
    if (primarySet.has(id)) return PRIMARY_STROKE;
    if (secondarySet.has(id)) return SECONDARY_STROKE;
    return BASE_STROKE;
  };

  const svgHeight = compact ? 156 : 196;

  return (
    <View style={[styles.stage, compact && styles.stageCompact]}>
      <View style={styles.figuresRow}>
        {/* FRONT VIEW */}
        <View style={styles.figureCol}>
          <Svg width={compact ? 94 : 118} height={svgHeight} viewBox="0 0 120 210">
            {/* Head & Neck */}
            <Circle cx="60" cy="20" r="12" fill={BASE_BODY} stroke={BASE_STROKE} strokeWidth="1.5" />
            <Rect x="54" y="32" width="12" height="8" rx="3" fill={BASE_BODY} />

            {/* Side Delts */}
            <Ellipse cx="31" cy="50" rx="8" ry="10" fill={fillFor('side_delts')} stroke={strokeFor('side_delts')} strokeWidth="1.4" />
            <Ellipse cx="89" cy="50" rx="8" ry="10" fill={fillFor('side_delts')} stroke={strokeFor('side_delts')} strokeWidth="1.4" />

            {/* Front Delts */}
            <Ellipse cx="38" cy="48" rx="7" ry="7.5" fill={fillFor('front_delts')} stroke={strokeFor('front_delts')} strokeWidth="1.4" />
            <Ellipse cx="82" cy="48" rx="7" ry="7.5" fill={fillFor('front_delts')} stroke={strokeFor('front_delts')} strokeWidth="1.4" />

            {/* Chest (Pectorals) */}
            <Path
              d="M42 46 Q60 44 60 58 Q60 66 44 64 Q39 58 42 46 Z"
              fill={fillFor('chest')}
              stroke={strokeFor('chest')}
              strokeWidth="1.4"
            />
            <Path
              d="M78 46 Q60 44 60 58 Q60 66 76 64 Q81 58 78 46 Z"
              fill={fillFor('chest')}
              stroke={strokeFor('chest')}
              strokeWidth="1.4"
            />

            {/* Biceps */}
            <Rect x="23" y="59" width="11" height="24" rx="5.5" fill={fillFor('biceps')} stroke={strokeFor('biceps')} strokeWidth="1.3" />
            <Rect x="86" y="59" width="11" height="24" rx="5.5" fill={fillFor('biceps')} stroke={strokeFor('biceps')} strokeWidth="1.3" />

            {/* Forearms */}
            <Rect x="21" y="85" width="9.5" height="24" rx="4.5" fill={fillFor('forearms')} stroke={strokeFor('forearms')} strokeWidth="1.2" />
            <Rect x="89.5" y="85" width="9.5" height="24" rx="4.5" fill={fillFor('forearms')} stroke={strokeFor('forearms')} strokeWidth="1.2" />

            {/* Obliques */}
            <Path d="M40 66 L48 67 L47 97 L42 96 Z" fill={fillFor('obliques')} stroke={strokeFor('obliques')} strokeWidth="1.2" />
            <Path d="M80 66 L72 67 L73 97 L78 96 Z" fill={fillFor('obliques')} stroke={strokeFor('obliques')} strokeWidth="1.2" />

            {/* Abs (6-pack stylized blocks) */}
            <G fill={fillFor('abs')} stroke={strokeFor('abs')} strokeWidth="1.2">
              <Rect x="50" y="67" width="9" height="9" rx="2.5" />
              <Rect x="61" y="67" width="9" height="9" rx="2.5" />
              <Rect x="50" y="78" width="9" height="9" rx="2.5" />
              <Rect x="61" y="78" width="9" height="9" rx="2.5" />
              <Rect x="50" y="89" width="9" height="9" rx="2.5" />
              <Rect x="61" y="89" width="9" height="9" rx="2.5" />
            </G>

            {/* Pelvis */}
            <Path d="M42 100 L78 100 L74 114 L46 114 Z" fill={BASE_BODY} stroke={BASE_STROKE} strokeWidth="1.2" />

            {/* Quads */}
            <Path d="M44 114 L58 114 L56 155 L43 153 Z" fill={fillFor('quads')} stroke={strokeFor('quads')} strokeWidth="1.4" />
            <Path d="M62 114 L76 114 L77 153 L64 155 Z" fill={fillFor('quads')} stroke={strokeFor('quads')} strokeWidth="1.4" />

            {/* Calves (front lower leg) */}
            <Rect x="44" y="158" width="12" height="36" rx="6" fill={fillFor('calves')} stroke={strokeFor('calves')} strokeWidth="1.3" />
            <Rect x="64" y="158" width="12" height="36" rx="6" fill={fillFor('calves')} stroke={strokeFor('calves')} strokeWidth="1.3" />

            {/* Cardio Pulse Emblem */}
            {(isCardioPrimary || isCardioSecondary) && (
              <Circle
                cx="60"
                cy="55"
                r="7"
                fill={isCardioPrimary ? PRIMARY_FILL : SECONDARY_FILL}
                stroke={COLORS.white}
                strokeWidth="1.5"
              />
            )}
          </Svg>
          <Text style={styles.viewTag}>正面</Text>
        </View>

        {/* BACK VIEW */}
        <View style={styles.figureCol}>
          <Svg width={compact ? 94 : 118} height={svgHeight} viewBox="0 0 120 210">
            {/* Head & Neck */}
            <Circle cx="60" cy="20" r="12" fill={BASE_BODY} stroke={BASE_STROKE} strokeWidth="1.5" />
            <Rect x="54" y="32" width="12" height="8" rx="3" fill={BASE_BODY} />

            {/* Upper Back & Traps */}
            <Path
              d="M46 40 L60 36 L74 40 L79 58 L60 66 L41 58 Z"
              fill={fillFor('upper_back')}
              stroke={strokeFor('upper_back')}
              strokeWidth="1.4"
            />

            {/* Rear Delts */}
            <Ellipse cx="34" cy="49" rx="8" ry="8.5" fill={fillFor('rear_delts')} stroke={strokeFor('rear_delts')} strokeWidth="1.4" />
            <Ellipse cx="86" cy="49" rx="8" ry="8.5" fill={fillFor('rear_delts')} stroke={strokeFor('rear_delts')} strokeWidth="1.4" />

            {/* Lats (Wings) */}
            <Path
              d="M41 58 L56 66 L54 88 L43 84 Z"
              fill={fillFor('lats')}
              stroke={strokeFor('lats')}
              strokeWidth="1.4"
            />
            <Path
              d="M79 58 L64 66 L66 88 L77 84 Z"
              fill={fillFor('lats')}
              stroke={strokeFor('lats')}
              strokeWidth="1.4"
            />

            {/* Lower Back (Erector Spinae) */}
            <Rect x="52" y="72" width="16" height="24" rx="5" fill={fillFor('lower_back')} stroke={strokeFor('lower_back')} strokeWidth="1.3" />

            {/* Triceps */}
            <Rect x="23" y="59" width="11" height="24" rx="5.5" fill={fillFor('triceps')} stroke={strokeFor('triceps')} strokeWidth="1.3" />
            <Rect x="86" y="59" width="11" height="24" rx="5.5" fill={fillFor('triceps')} stroke={strokeFor('triceps')} strokeWidth="1.3" />

            {/* Forearms */}
            <Rect x="21" y="85" width="9.5" height="24" rx="4.5" fill={fillFor('forearms')} stroke={strokeFor('forearms')} strokeWidth="1.2" />
            <Rect x="89.5" y="85" width="9.5" height="24" rx="4.5" fill={fillFor('forearms')} stroke={strokeFor('forearms')} strokeWidth="1.2" />

            {/* Glutes */}
            <Ellipse cx="51" cy="109" rx="10" ry="11" fill={fillFor('glutes')} stroke={strokeFor('glutes')} strokeWidth="1.4" />
            <Ellipse cx="69" cy="109" rx="10" ry="11" fill={fillFor('glutes')} stroke={strokeFor('glutes')} strokeWidth="1.4" />

            {/* Hamstrings */}
            <Path d="M43 121 L58 121 L56 155 L44 155 Z" fill={fillFor('hamstrings')} stroke={strokeFor('hamstrings')} strokeWidth="1.4" />
            <Path d="M62 121 L77 121 L76 155 L64 155 Z" fill={fillFor('hamstrings')} stroke={strokeFor('hamstrings')} strokeWidth="1.4" />

            {/* Calves */}
            <Ellipse cx="50" cy="174" rx="7" ry="16" fill={fillFor('calves')} stroke={strokeFor('calves')} strokeWidth="1.4" />
            <Ellipse cx="70" cy="174" rx="7" ry="16" fill={fillFor('calves')} stroke={strokeFor('calves')} strokeWidth="1.4" />
          </Svg>
          <Text style={styles.viewTag}>背面</Text>
        </View>
      </View>

      {/* High-Contrast Legend */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: PRIMARY_FILL }]} />
          <Text style={styles.legendText}>主练肌群</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: SECONDARY_FILL }]} />
          <Text style={styles.legendText}>协同辅助</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    backgroundColor: COLORS.obsidian,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: COLORS.obsidianBorder,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  stageCompact: {
    paddingVertical: 10,
  },
  figuresRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%',
  },
  figureCol: {
    alignItems: 'center',
    gap: 4,
  },
  viewTag: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.obsidianLight,
    width: '100%',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#E2E8F0',
  },
});
