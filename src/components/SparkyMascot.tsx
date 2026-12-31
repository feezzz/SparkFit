import React, { useEffect, useId, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export type SparkyMood = 'ready' | 'working' | 'celebrate' | 'rest';

interface SparkyMascotProps {
  mood: SparkyMood;
  size?: number;
  onVibrantBg?: boolean;
  animated?: boolean;
}

const INK = '#29203C';
const OUTLINE = '#B33421';
const FLAME = 'M17 70 C17 49 29 43 28 25 Q28 21 32 23 Q38 26 40 32 C49 22 51 14 48 7 Q47 3 52 4 C68 7 76 17 79 28 Q84 25 85 19 Q86 15 89 19 C96 27 94 38 98 46 Q104 58 103 72 C102 96 85 108 60 108 C34 108 17 95 17 70Z';

function BrightEye({ x }: { x: number }) {
  const pupil = x < 60 ? x + 2 : x - 2;
  return (
    <G>
      <Ellipse cx={x} cy="65" rx="14.5" ry="15.5" fill="#E55421" />
      <Ellipse cx={x} cy="63" rx="14.5" ry="15.5" fill="#FFFFFF" />
      <Ellipse cx={pupil} cy="64" rx="10" ry="12" fill={INK} />
      <Ellipse cx={pupil} cy="71" rx="5.5" ry="3" fill="#53467C" />
      <Circle cx={pupil - 3} cy="59.5" r="4" fill="#FFFFFF" />
      <Circle cx={pupil + 4} cy="68" r="2" fill="#FFFFFF" />
    </G>
  );
}

function Face({ mood }: { mood: SparkyMood }) {
  const resting = mood === 'rest';
  const cheering = mood === 'celebrate';
  return (
    <G>
      {resting || cheering ? (
        <Path
          d={resting ? 'M32 64 Q41 74 50 64 M70 64 Q79 74 88 64' : 'M32 68 Q41 51 50 68 M70 68 Q79 51 88 68'}
          fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round"
        />
      ) : (
        <G>
          <BrightEye x={44} />
          <BrightEye x={76} />
        </G>
      )}
      <Ellipse cx="32" cy="78" rx="7" ry="4.5" fill="#FF6980" />
      <Ellipse cx="88" cy="78" rx="7" ry="4.5" fill="#FF6980" />
      <Path d="M29 78 L31 76 M85 78 L87 76" stroke="#FFC1AD" strokeWidth="2.5" strokeLinecap="round" />
      {mood === 'working' && (
        <G>
          <Path d="M32 52 L49 57 M71 57 L88 52" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <Path d="M49 80 Q60 82 71 79 Q71 90 60 90 Q50 90 49 80Z" fill="#FFFFFF" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <Path d="M60 82 V86" stroke="#C3D7E8" strokeWidth="2" />
        </G>
      )}
      {mood === 'ready' && (
        <Path d="M51 81 Q60 92 69 81" stroke={INK} strokeWidth="4" strokeLinecap="round" fill="none" />
      )}
      {cheering && (
        <G>
          <Path d="M46 75 Q60 78 74 75 C73 99 47 99 46 75Z" fill={INK} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <Path d="M51 86 Q60 79 69 86 Q60 97 51 86Z" fill="#FF7188" />
        </G>
      )}
      {resting && <Ellipse cx="60" cy="80" rx="4" ry="5" fill={INK} />}
    </G>
  );
}

function Headband({ id, celebrate }: { id: string; celebrate: boolean }) {
  const edge = celebrate ? '#057158' : '#164C9D';
  const color = celebrate ? '#09C782' : '#138EFF';
  const light = celebrate ? '#61F5AE' : '#58D9FF';
  return (
    <G>
      <Defs>
        <LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={light} />
          <Stop offset="55%" stopColor={color} />
          <Stop offset="100%" stopColor={celebrate ? '#00A56D' : '#1962E6'} />
        </LinearGradient>
      </Defs>
      <G stroke={edge} strokeWidth="2.8" strokeLinejoin="round">
        <Path d="M94 45 Q103 27 117 33 Q115 47 94 47Z" fill={light} />
        <Path d="M96 44 Q111 41 117 53 Q103 59 96 44Z" fill={color} />
        <Circle cx="96" cy="45" r="6" fill={color} />
        <Path d="M22 43 Q23 38 28 37 Q60 29 94 37 Q98 38 99 43 L100 49 Q100 54 95 52 Q60 43 25 52 Q19 54 20 49Z" fill={`url(#${id})`} />
      </G>
      <Path d="M28 41 Q40 38 49 38" stroke="#FFFFFF" strokeWidth="3" opacity={0.65} strokeLinecap="round" />
      <Path d="M56 45 L61 36 H66 L61 45Z M64 45 L69 36.5 L74 37 L69 45.5Z" fill="#FFFFFF" />
    </G>
  );
}

function Arms({ mood }: { mood: SparkyMood }) {
  const arm = { fill: '#FF9027', stroke: OUTLINE, strokeWidth: 3, strokeLinejoin: 'round' as const };
  if (mood === 'celebrate') {
    return (
      <G>
        <Path d="M20 83 Q7 79 3 66 C0 54 13 51 17 60 L25 73 M100 83 Q113 79 117 66 C120 54 107 51 103 60 L95 73" {...arm} />
        <Path d="M7 63 Q7 60 10 60 M110 60 Q113 60 113 63" stroke="#FFE48F" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      </G>
    );
  }
  if (mood === 'rest') {
    return (
      <G>
        <Path d="M20 83 Q27 92 39 88 C54 83 55 101 41 102 Q26 103 20 91 M100 83 Q93 92 81 88 C66 83 65 101 79 102 Q94 103 100 91" {...arm} />
        <Path d="M39 92 L43 92 M77 92 L81 92" stroke="#FFE495" strokeWidth="3.5" strokeLinecap="round" />
      </G>
    );
  }
  return (
    <G>
      {mood === 'working' ? (
        <G>
          <Path d="M22 85 Q6 79 11 59 L22 57 Q21 67 25 70" {...arm} />
          <G transform="rotate(-16 17 54)">
            <Rect x="4" y="51" width="26" height="6" rx="3" fill="#283756" />
            <Rect x="3" y="44" width="8" height="20" rx="3.5" fill="#248AFF" stroke="#162D51" strokeWidth="2.5" />
            <Rect x="23" y="44" width="8" height="20" rx="3.5" fill="#248AFF" stroke="#162D51" strokeWidth="2.5" />
            <Path d="M7 48 V52 M27 48 V52" stroke="#94EDFF" strokeWidth="3" strokeLinecap="round" />
            <Rect x="11" y="51" width="12" height="13" rx="5.5" {...arm} />
          </G>
          <Path d="M97 54 Q98 51 101 54 C105 59 111 64 109 70 C106 80 91 77 92 67 Q92 63 97 54Z" fill="#42CBFF" stroke="#1163C5" strokeWidth="2.5" />
          <Path d="M96 67 Q96 65 98 62" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" fill="none" />
        </G>
      ) : (
        <G>
          <Path d="M17 69 Q3 77 12 90 Q17 97 26 93 C36 89 27 75 19 81" {...arm} />
          <Path d="M18 85 Q20 83 23 84" fill="none" stroke="#FFE595" strokeWidth="3" strokeLinecap="round" />
        </G>
      )}
      <Path d="M103 69 Q117 77 108 90 Q103 97 94 93 C84 89 93 75 101 81" {...arm} />
      <Path d="M102 85 Q100 83 97 84" fill="none" stroke="#FFE595" strokeWidth="3" strokeLinecap="round" />
    </G>
  );
}

function Accents({ mood }: { mood: SparkyMood }) {
  if (mood === 'celebrate') {
    return (
      <G fill="#FFEA39" stroke="#E99708" strokeWidth="2" strokeLinejoin="round">
        <Path d="M15 10 L19 18 L27 19 L21 25 L22 33 L15 29 L7 33 L9 24 L3 19 L11 18Z" />
        <Path d="M102 4 L105 11 L113 12 L107 18 L108 25 L102 21 L95 25 L97 17 L91 12 L99 11Z" />
        <Path d="M10 37 Q11 44 17 45 Q11 46 10 53 Q9 46 3 45 Q9 44 10 37Z" />
      </G>
    );
  }
  if (mood === 'rest') {
    const zzz = 'M77 16 H83 L77 22 H83 M90 10 H98 L90 18 H98 M105 4 H115 L105 14 H115';
    return (
      <G fill="none" strokeLinecap="round" strokeLinejoin="round">
        <Path d={zzz} stroke="#729BC2" strokeWidth="5.5" />
        <Path d={zzz} stroke="#FFFFFF" strokeWidth="3" />
      </G>
    );
  }
  return null;
}

export function SparkyMascot({
  mood,
  size = 76,
  onVibrantBg = false,
  animated = true,
}: SparkyMascotProps) {
  const id = `sparky_${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const floatAnim = useRef(new Animated.Value(0)).current;
  const celebrate = mood === 'celebrate';

  useEffect(() => {
    floatAnim.setValue(0);
    if (!animated) return;
    let loop: Animated.CompositeAnimation | null = null;
    let active = true;

    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (!active || reduced) return;
        const timing = {
          duration: celebrate ? 650 : 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
          isInteraction: false,
        };
        loop = Animated.loop(
          Animated.sequence([
            Animated.timing(floatAnim, { ...timing, toValue: 1 }),
            Animated.timing(floatAnim, { ...timing, toValue: 0 }),
          ])
        );
        loop.start();
      })
      .catch(() => {});

    return () => {
      active = false;
      loop?.stop();
    };
  }, [animated, celebrate, floatAnim]);

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -size * (celebrate ? 0.05 : 0.03)],
  });

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 120 120" style={{ position: 'absolute' }}>
        <G fill="#42223A" opacity={onVibrantBg ? 0.22 : 0.13}>
          <Ellipse cx="60" cy="113" rx="36" ry="5" opacity={0.45} />
          <Ellipse cx="60" cy="113" rx="28" ry="3" />
        </G>
      </Svg>
      <Animated.View style={{ transform: [{ translateY }] }}>
        <Svg width={size} height={size} viewBox="0 0 120 120">
          <Defs>
            <LinearGradient id={`${id}_body`} x1="30%" y1="0%" x2="55%" y2="100%">
              <Stop offset="0%" stopColor="#FFCA36" />
              <Stop offset="48%" stopColor="#FF8121" />
              <Stop offset="100%" stopColor="#FF4026" />
            </LinearGradient>
            <LinearGradient id={`${id}_belly`} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#FFF9CE" />
              <Stop offset="100%" stopColor="#FFD354" />
            </LinearGradient>
          </Defs>
          <Path d="M36 96 Q22 105 31 110 Q40 114 51 104 M84 96 Q98 105 89 110 Q80 114 69 104" fill="#FF7422" stroke={OUTLINE} strokeWidth="3" />
          <Path d={FLAME} fill={`url(#${id}_body)`} stroke={OUTLINE} strokeWidth="3.2" />
          <Path d="M55 10 Q67 14 70 25 Q65 21 62 25 Q60 29 55 30 Q59 19 55 10Z" fill="#FFE56C" />
          <Path d="M52 10 Q57 11 60 14" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
          <Circle cx="63.5" cy="18.5" r="1.8" fill="#FFFFFF" />
          <Path d="M29 85 Q34 77 45 77 Q55 77 59 70 Q63 76 75 77 Q86 77 91 85 Q87 104 60 104 Q33 104 29 85Z" fill={`url(#${id}_belly)`} />
          <Face mood={mood} />
          <Headband id={`${id}_band`} celebrate={celebrate} />
          <Arms mood={mood} />
          <Accents mood={mood} />
        </Svg>
      </Animated.View>
    </View>
  );
}
