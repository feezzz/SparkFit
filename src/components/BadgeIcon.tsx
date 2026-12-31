import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import type { BadgeDefinition } from '../types/fitness';

interface BadgeIconProps {
  badge: BadgeDefinition;
  unlocked: boolean;
  size?: number;
}

const ICON_MAP: Record<string, keyof typeof Ionicons.glyphMap> = {
  rocket: 'rocket',
  flame: 'flame',
  bolt: 'flash',
  crown: 'ribbon',
  star: 'star',
  medal: 'medal',
  trophy: 'trophy',
  dumbbell: 'barbell',
  shield: 'shield-checkmark',
  sparkles: 'sparkles',
  compass: 'compass',
  gem: 'diamond',
};

export function BadgeIcon({ badge, unlocked, size = 54 }: BadgeIconProps) {
  const fill = unlocked ? badge.softColor : '#F1F5F9';
  const stroke = unlocked ? badge.color : '#CBD5E1';
  const iconColor = unlocked ? badge.color : '#94A3B8';
  const iconName = ICON_MAP[badge.icon] ?? 'trophy';

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 64 64" style={StyleSheet.absoluteFill}>
        <Polygon
          points="32,4 56,18 56,46 32,60 8,46 8,18"
          fill={fill}
          stroke={stroke}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </Svg>
      <Ionicons name={iconName} size={Math.round(size * 0.42)} color={iconColor} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
