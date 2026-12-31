import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export type SparkyMood = 'ready' | 'working' | 'celebrate' | 'rest';

interface SparkyMascotProps {
  mood: SparkyMood;
  size?: number;
  onVibrantBg?: boolean;
  animated?: boolean;
}

/**
 * Sparky (燃燃) — original playful vector flame buddy with subtle alive floating motion.
 */
export function SparkyMascot({
  mood,
  size = 78,
  onVibrantBg = false,
  animated = true,
}: SparkyMascotProps) {
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!animated) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: mood === 'celebrate' ? 650 : 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: mood === 'celebrate' ? 650 : 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [animated, floatAnim, mood]);

  const isRest = mood === 'rest';
  const isCelebrate = mood === 'celebrate';
  const isWorking = mood === 'working';

  const auraFill = onVibrantBg
    ? 'rgba(255,255,255,0.22)'
    : isRest
      ? '#E8EDF3'
      : isCelebrate
        ? '#FFF1C2'
        : '#FFE9DC';

  const headbandColor = isCelebrate ? '#16B364' : isRest ? '#64748B' : '#2563EB';
  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, isCelebrate ? -5 : -3],
  });

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ transform: [{ translateY }] }}>
        <Svg width={size} height={size} viewBox="0 0 120 120">
          <Defs>
            <LinearGradient id="sparkyBody" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={isRest ? '#CBD5E1' : '#FF8A3D'} />
              <Stop offset="100%" stopColor={isRest ? '#94A3B8' : '#FF4D1A'} />
            </LinearGradient>
            <LinearGradient id="sparkyBelly" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={isRest ? '#E2E8F0' : '#FFE066'} />
              <Stop offset="100%" stopColor={isRest ? '#CBD5E1' : '#FFB703'} />
            </LinearGradient>
          </Defs>

          {/* Luminous backdrop halo */}
          <Circle cx="60" cy="62" r="50" fill={auraFill} />
          {onVibrantBg && (
            <Circle
              cx="60"
              cy="62"
              r="49"
              fill="none"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="2"
            />
          )}

          {/* Celebratory sparkles */}
          {isCelebrate && (
            <G>
              <Path
                d="M19 26 L22 19 L25 26 L32 29 L25 32 L22 39 L19 32 L12 29 Z"
                fill="#FFE066"
              />
              <Path
                d="M97 22 L99 17 L101 22 L106 24 L101 26 L99 31 L97 26 L92 24 Z"
                fill="#FFFFFF"
              />
              <Circle cx="102" cy="48" r="3.5" fill="#FDE68A" />
              <Circle cx="16" cy="54" r="3" fill="#A7F3D0" />
            </G>
          )}

          {/* Sweat drop when working out */}
          {isWorking && (
            <Path
              d="M96 32 C96 32 103 41 103 46 C103 50 100 53 96 53 C92 53 89 50 89 46 C89 41 96 32 96 32 Z"
              fill="#38BDF8"
            />
          )}

          {/* Cozy Zzz when resting */}
          {isRest && (
            <G stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
              <Path d="M88 28 L97 28 L88 37 L97 37" />
              <Path d="M98 16 L104 16 L98 22 L104 22" />
            </G>
          )}

          {/* Ground shadow */}
          <Ellipse cx="60" cy="103" rx="25" ry="4.5" fill="#0F172A" opacity={0.14} />

          {/* Flame silhouette */}
          <Path
            d="M60 15 C73 27 92 46 92 70 C92 89 78 100 60 100 C42 100 28 89 28 70 C28 50 42 36 47 25 C49 31 53 33 55 28 C57 23 58 19 60 15 Z"
            fill="url(#sparkyBody)"
          />

          {/* Warm sunlit inner belly */}
          <Path
            d="M60 39 C69 49 80 60 80 74 C80 87 71 95 60 95 C49 95 40 87 40 74 C40 60 51 49 60 39 Z"
            fill="url(#sparkyBelly)"
          />

          {/* Sporty headband */}
          <Path d="M34 55 Q60 47 86 55 L88 63 Q60 55 32 63 Z" fill={headbandColor} />
          <Rect x="54" y="51" width="12" height="4.5" rx="2.2" fill="#FFFFFF" opacity={0.9} />

          {/* Eyes */}
          {isRest ? (
            <G stroke="#151D2C" strokeWidth="3" strokeLinecap="round" fill="none">
              <Path d="M44 71 Q49 75 54 71" />
              <Path d="M66 71 Q71 75 76 71" />
            </G>
          ) : isCelebrate ? (
            <G stroke="#151D2C" strokeWidth="3.2" strokeLinecap="round" fill="none">
              <Path d="M44 72 Q49 65 54 72" />
              <Path d="M66 72 Q71 65 76 72" />
            </G>
          ) : (
            <G>
              <Circle cx="49" cy="70" r="4.6" fill="#151D2C" />
              <Circle cx="71" cy="70" r="4.6" fill="#151D2C" />
              <Circle cx="50.6" cy="68.3" r="1.6" fill="#FFFFFF" />
              <Circle cx="72.6" cy="68.3" r="1.6" fill="#FFFFFF" />
            </G>
          )}

          {/* Rosy cheeks */}
          <Ellipse cx="40.5" cy="77" rx="4.6" ry="2.7" fill="#FB7185" opacity={isRest ? 0.25 : 0.72} />
          <Ellipse cx="79.5" cy="77" rx="4.6" ry="2.7" fill="#FB7185" opacity={isRest ? 0.25 : 0.72} />

          {/* Mouth */}
          {isRest ? (
            <Circle cx="60" cy="80" r="3" fill="#475569" />
          ) : isCelebrate ? (
            <Path
              d="M51 77 Q60 89 69 77 Z"
              fill="#E11D48"
              stroke="#151D2C"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          ) : (
            <Path
              d="M52 78 Q60 85 68 78"
              stroke="#151D2C"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
          )}

          {/* Mini dumbbell when working or celebrating */}
          {(isWorking || isCelebrate) && (
            <G transform={isCelebrate ? 'translate(8, -14) rotate(-14 60 60)' : 'translate(0, 0)'}>
              <Line x1="16" y1="76" x2="34" y2="70" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
              <Rect x="11" y="69" width="6" height="14" rx="2.5" fill="#151D2C" transform="rotate(-18 14 76)" />
              <Rect x="31" y="63" width="6" height="14" rx="2.5" fill="#151D2C" transform="rotate(-18 34 70)" />
            </G>
          )}
        </Svg>
      </Animated.View>
    </View>
  );
}
