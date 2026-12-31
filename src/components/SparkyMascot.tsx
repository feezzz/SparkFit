import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

export type SparkyMood = 'ready' | 'working' | 'celebrate' | 'rest';

interface SparkyMascotProps {
  mood: SparkyMood;
  size?: number;
}

/**
 * Sparky (燃燃) — original playful vector flame buddy with sporty headband.
 */
export function SparkyMascot({ mood, size = 76 }: SparkyMascotProps) {
  const isRest = mood === 'rest';
  const isCelebrate = mood === 'celebrate';
  const isWorking = mood === 'working';

  const outerFlame = isRest ? '#94A3B8' : isCelebrate ? '#FF6B2C' : '#FF7A38';
  const innerFlame = isRest ? '#CBD5E1' : '#FFD166';
  const headbandColor = isCelebrate ? '#22C55E' : isRest ? '#64748B' : '#2563EB';

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 120 120">
        {/* Soft background aura */}
        <Circle
          cx="60"
          cy="64"
          r="46"
          fill={isRest ? '#EEF2F6' : isCelebrate ? '#FFF3C4' : '#FFF0E8'}
        />

        {/* Celebratory sparkles */}
        {isCelebrate && (
          <G>
            <Path
              d="M20 26 L23 19 L26 26 L33 29 L26 32 L23 39 L20 32 L13 29 Z"
              fill="#F59E0B"
            />
            <Path
              d="M96 22 L98 17 L100 22 L105 24 L100 26 L98 31 L96 26 L91 24 Z"
              fill="#22C55E"
            />
            <Circle cx="102" cy="48" r="3.5" fill="#FF6B2C" />
            <Circle cx="16" cy="54" r="3" fill="#3B82F6" />
          </G>
        )}

        {/* Sweat drop when working out */}
        {isWorking && (
          <Path
            d="M96 34 C96 34 103 43 103 47 C103 51 100 54 96 54 C92 54 89 51 89 47 C89 43 96 34 96 34 Z"
            fill="#38BDF8"
          />
        )}

        {/* Cozy Zzz when resting */}
        {isRest && (
          <G stroke="#64748B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <Path d="M88 28 L97 28 L88 37 L97 37" />
            <Path d="M98 16 L104 16 L98 22 L104 22" />
          </G>
        )}

        {/* Ground shadow */}
        <Ellipse cx="60" cy="103" rx="26" ry="5" fill="#0F172A" opacity={0.1} />

        {/* Flame body */}
        <Path
          d="M60 16 C72 28 92 46 92 70 C92 89 78 100 60 100 C42 100 28 89 28 70 C28 50 42 36 47 26 C49 32 53 33 55 29 C57 24 58 20 60 16 Z"
          fill={outerFlame}
        />

        {/* Inner warm belly */}
        <Path
          d="M60 40 C69 50 80 60 80 74 C80 87 71 95 60 95 C49 95 40 87 40 74 C40 60 51 50 60 40 Z"
          fill={innerFlame}
        />

        {/* Sporty headband */}
        <Path
          d="M34 55 Q60 47 86 55 L88 63 Q60 55 32 63 Z"
          fill={headbandColor}
        />
        <Rect x="54" y="51" width="12" height="5" rx="2.5" fill="#FFFFFF" opacity={0.85} />

        {/* Eyes */}
        {isRest ? (
          <G stroke="#1E293B" strokeWidth="3" strokeLinecap="round" fill="none">
            <Path d="M44 71 Q49 75 54 71" />
            <Path d="M66 71 Q71 75 76 71" />
          </G>
        ) : isCelebrate ? (
          <G stroke="#1E293B" strokeWidth="3.2" strokeLinecap="round" fill="none">
            <Path d="M44 72 Q49 66 54 72" />
            <Path d="M66 72 Q71 66 76 72" />
          </G>
        ) : (
          <G>
            <Circle cx="49" cy="70" r="4.5" fill="#1E293B" />
            <Circle cx="71" cy="70" r="4.5" fill="#1E293B" />
            <Circle cx="50.5" cy="68.5" r="1.5" fill="#FFFFFF" />
            <Circle cx="72.5" cy="68.5" r="1.5" fill="#FFFFFF" />
          </G>
        )}

        {/* Cheeks */}
        <Ellipse cx="41" cy="77" rx="4.5" ry="2.6" fill="#FB7185" opacity={isRest ? 0.25 : 0.65} />
        <Ellipse cx="79" cy="77" rx="4.5" ry="2.6" fill="#FB7185" opacity={isRest ? 0.25 : 0.65} />

        {/* Mouth */}
        {isRest ? (
          <Circle cx="60" cy="80" r="3" fill="#475569" />
        ) : isCelebrate ? (
          <Path
            d="M51 77 Q60 89 69 77 Z"
            fill="#DC2626"
            stroke="#1E293B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        ) : isWorking ? (
          <Path
            d="M53 80 Q60 85 67 80"
            stroke="#1E293B"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
        ) : (
          <Path
            d="M52 78 Q60 85 68 78"
            stroke="#1E293B"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {/* Mini dumbbell held up when working or celebrating */}
        {(isWorking || isCelebrate) && (
          <G transform={isCelebrate ? 'translate(8, -14) rotate(-14 60 60)' : 'translate(0, 0)'}>
            <Line x1="16" y1="76" x2="34" y2="70" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
            <Rect x="11" y="69" width="6" height="14" rx="2.5" fill="#1E293B" transform="rotate(-18 14 76)" />
            <Rect x="31" y="63" width="6" height="14" rx="2.5" fill="#1E293B" transform="rotate(-18 34 70)" />
          </G>
        )}
      </Svg>
    </View>
  );
}
