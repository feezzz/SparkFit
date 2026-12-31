import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

export type GradientPreset = 'sunset' | 'emerald' | 'slate' | 'gold';

const PALETTES: Record<
  GradientPreset,
  { start: string; mid: string; end: string; orb1: string; orb2: string }
> = {
  sunset: {
    start: '#FF541E',
    mid: '#FF7630',
    end: '#FFA23E',
    orb1: '#FFE082',
    orb2: '#FFFFFF',
  },
  emerald: {
    start: '#0E9F5A',
    mid: '#16B364',
    end: '#34D399',
    orb1: '#A7F3D0',
    orb2: '#FFFFFF',
  },
  slate: {
    start: '#141B2B',
    mid: '#1F2A40',
    end: '#30405E',
    orb1: '#FF7A38',
    orb2: '#60A5FA',
  },
  gold: {
    start: '#E67E00',
    mid: '#F59E0B',
    end: '#FBBF24',
    orb1: '#FEF08A',
    orb2: '#FFFFFF',
  },
};

interface GradientSurfaceProps {
  preset: GradientPreset;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Pure SVG gradient surface with subtle atmospheric glow orbs — crisp on iOS, Android & Web.
 */
export function GradientSurface({
  preset,
  borderRadius = 24,
  style,
  children,
}: GradientSurfaceProps) {
  const palette = PALETTES[preset];
  const gradId = `spark_grad_${preset}`;

  return (
    <View style={[styles.container, { borderRadius }, style]}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 400 220" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={palette.start} />
              <Stop offset="55%" stopColor={palette.mid} />
              <Stop offset="100%" stopColor={palette.end} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="400" height="220" fill={`url(#${gradId})`} />
          <Circle cx="365" cy="24" r="95" fill={palette.orb1} opacity={0.18} />
          <Circle cx="45" cy="215" r="80" fill={palette.orb2} opacity={0.12} />
          <Circle cx="280" cy="195" r="46" fill={palette.orb2} opacity={0.08} />
        </Svg>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
  },
});
