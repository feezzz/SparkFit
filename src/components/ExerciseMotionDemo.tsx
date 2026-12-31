import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { COLORS, HIT_SLOP_SM, TABULAR_NUMS } from '../theme/tokens';
import type { ExerciseMotionKind } from '../types/fitness';

interface ExerciseMotionDemoProps {
  motionKind: ExerciseMotionKind;
  breathingCue: string;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

const PHASE_COPY: Record<ExerciseMotionKind, { push: string; returnPhase: string }> = {
  press: { push: '推起发力 · 呼气', returnPhase: '控制下放 · 吸气' },
  fly: { push: '夹紧收缩 · 呼气', returnPhase: '缓慢展开 · 吸气' },
  pull: { push: '拉起收背 · 呼气', returnPhase: '控制还原 · 吸气' },
  squat: { push: '蹬地起身 · 呼气', returnPhase: '屈膝下蹲 · 吸气' },
  hinge: { push: '顶髋站直 · 呼气', returnPhase: '屈髋俯身 · 吸气' },
  raise: { push: '侧平抬起 · 呼气', returnPhase: '控制下放 · 吸气' },
  curl: { push: '弯举顶峰 · 呼气', returnPhase: '慢速伸直 · 吸气' },
  extension: { push: '下压/伸肘 · 呼气', returnPhase: '控速还原 · 吸气' },
  plank: { push: '核心绷紧 · 均匀呼吸', returnPhase: '保持直线 · 稳定控制' },
  crunch: { push: '卷腹收紧 · 呼气', returnPhase: '缓慢回落 · 吸气' },
  cardio: { push: '规律摆臂 · 节奏呼吸', returnPhase: '轻快落地 · 保持心率' },
  stretch: { push: '深长呼气 · 延展放松', returnPhase: '保持张力 · 勿弹震' },
};

export function ExerciseMotionDemo({ motionKind, breathingCue }: ExerciseMotionDemoProps) {
  const [playing, setPlaying] = useState(true);
  const [slowMode, setSlowMode] = useState(false);
  const [phase, setPhase] = useState(0); // 0..1 smooth oscillation
  const [rising, setRising] = useState(true);
  const rafRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const lastTsRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (active && reduced) {
          setPlaying(false);
          setPhase(0.5);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!playing) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
      return;
    }

    const cycleMs = slowMode ? 4400 : 2400;

    const tick = (ts: number) => {
      if (lastTsRef.current !== null) {
        const dt = Math.min(80, ts - lastTsRef.current);
        elapsedRef.current = (elapsedRef.current + dt) % cycleMs;
      }
      lastTsRef.current = ts;
      const rad = (elapsedRef.current / cycleMs) * Math.PI * 2;
      const nextPhase = (1 - Math.cos(rad)) / 2; // smooth 0 -> 1 -> 0
      setPhase(nextPhase);
      setRising(rad < Math.PI);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, slowMode]);

  const labels = PHASE_COPY[motionKind];
  const strokeMain = '#F8FAFC';
  const accent = '#F97316';
  const guide = '#38BDF8';
  const floor = '#334155';

  const renderFigure = () => {
    const t = phase;
    switch (motionKind) {
      case 'press': {
        const barY = lerp(74, 34, t);
        const elbowY = lerp(94, 58, t);
        return (
          <>
            {/* Bench */}
            <Rect x="44" y="102" width="132" height="10" rx="5" fill={floor} />
            <Line x1="60" y1="112" x2="60" y2="128" stroke={floor} strokeWidth="5" strokeLinecap="round" />
            <Line x1="160" y1="112" x2="160" y2="128" stroke={floor} strokeWidth="5" strokeLinecap="round" />
            {/* Athlete lying on bench */}
            <Circle cx="66" cy="91" r="10" fill={strokeMain} />
            <Line x1="78" y1="94" x2="148" y2="94" stroke={strokeMain} strokeWidth="8" strokeLinecap="round" />
            {/* Arms pressing */}
            <Line x1="98" y1="92" x2="112" y2={elbowY} stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            <Line x1="112" y1={elbowY} x2="108" y2={barY} stroke={accent} strokeWidth="6" strokeLinecap="round" />
            {/* Barbell */}
            <Line x1="86" y1={barY} x2="132" y2={barY} stroke={accent} strokeWidth="5" strokeLinecap="round" />
            <Circle cx="108" cy={barY} r="9" fill={accent} stroke={COLORS.white} strokeWidth="2" />
            {/* Vertical trajectory guide */}
            <Line x1="146" y1="34" x2="146" y2="76" stroke={guide} strokeWidth="2" strokeDasharray="4 4" />
            <Path d="M142 40 L146 32 L150 40" fill="none" stroke={guide} strokeWidth="2" strokeLinecap="round" />
          </>
        );
      }
      case 'fly': {
        const handXLeft = lerp(52, 98, t);
        const handXRight = lerp(168, 122, t);
        const handY = lerp(82, 42, t);
        return (
          <>
            {/* Torso front/top perspective */}
            <Circle cx="110" cy="40" r="11" fill={strokeMain} />
            <Rect x="94" y="55" width="32" height="52" rx="12" fill="#334155" stroke={strokeMain} strokeWidth="2" />
            {/* Arc guide */}
            <Path d="M52 82 Q110 24 168 82" fill="none" stroke={guide} strokeWidth="2" strokeDasharray="4 4" />
            {/* Arms opening & closing */}
            <Line x1="94" y1="64" x2={handXLeft} y2={handY} stroke={accent} strokeWidth="6" strokeLinecap="round" />
            <Line x1="126" y1="64" x2={handXRight} y2={handY} stroke={accent} strokeWidth="6" strokeLinecap="round" />
            <Circle cx={handXLeft} cy={handY} r="7" fill={accent} stroke={COLORS.white} strokeWidth="1.8" />
            <Circle cx={handXRight} cy={handY} r="7" fill={accent} stroke={COLORS.white} strokeWidth="1.8" />
          </>
        );
      }
      case 'pull': {
        const headY = lerp(64, 34, t);
        const shoulderY = lerp(80, 50, t);
        const hipY = lerp(112, 82, t);
        const elbowXLeft = lerp(86, 76, t);
        const elbowXRight = lerp(134, 144, t);
        const elbowY = lerp(56, 62, t);
        return (
          <>
            {/* Pull-up bar */}
            <Line x1="48" y1="22" x2="172" y2="22" stroke={guide} strokeWidth="5" strokeLinecap="round" />
            {/* Arms */}
            <Line x1="80" y1="22" x2={elbowXLeft} y2={elbowY} stroke={accent} strokeWidth="5.5" strokeLinecap="round" />
            <Line x1={elbowXLeft} y1={elbowY} x2="96" y2={shoulderY} stroke={accent} strokeWidth="5.5" strokeLinecap="round" />
            <Line x1="140" y1="22" x2={elbowXRight} y2={elbowY} stroke={accent} strokeWidth="5.5" strokeLinecap="round" />
            <Line x1={elbowXRight} y1={elbowY} x2="124" y2={shoulderY} stroke={accent} strokeWidth="5.5" strokeLinecap="round" />
            {/* Body rising */}
            <Circle cx="110" cy={headY} r="10" fill={strokeMain} />
            <Rect x="96" y={shoulderY} width="28" height="34" rx="10" fill={strokeMain} />
            <Line x1="103" y1={hipY} x2="103" y2={hipY + 22} stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            <Line x1="117" y1={hipY} x2="117" y2={hipY + 22} stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            {/* Guide arrow */}
            <Line x1="168" y1="88" x2="168" y2="44" stroke={guide} strokeWidth="2" strokeDasharray="4 4" />
            <Path d="M164 50 L168 42 L172 50" fill="none" stroke={guide} strokeWidth="2" strokeLinecap="round" />
          </>
        );
      }
      case 'squat': {
        const hipX = lerp(108, 86, t);
        const hipY = lerp(74, 102, t);
        const kneeX = lerp(114, 132, t);
        const kneeY = lerp(102, 104, t);
        const shoulderX = lerp(112, 106, t);
        const shoulderY = lerp(42, 68, t);
        return (
          <>
            <Line x1="42" y1="128" x2="178" y2="128" stroke={floor} strokeWidth="4" strokeLinecap="round" />
            <Circle cx={shoulderX + 4} cy={shoulderY - 14} r="9.5" fill={strokeMain} />
            {/* Torso */}
            <Line x1={shoulderX} y1={shoulderY} x2={hipX} y2={hipY} stroke={strokeMain} strokeWidth="8" strokeLinecap="round" />
            {/* Thigh & Shin */}
            <Line x1={hipX} y1={hipY} x2={kneeX} y2={kneeY} stroke={accent} strokeWidth="7" strokeLinecap="round" />
            <Line x1={kneeX} y1={kneeY} x2="116" y2="126" stroke={strokeMain} strokeWidth="7" strokeLinecap="round" />
            {/* Barbell on upper back */}
            <Circle cx={shoulderX} cy={shoulderY} r="7.5" fill={accent} stroke={COLORS.white} strokeWidth="2" />
            {/* Vertical guide */}
            <Line x1="60" y1="44" x2="60" y2="104" stroke={guide} strokeWidth="2" strokeDasharray="4 4" />
          </>
        );
      }
      case 'hinge': {
        const shoulderX = lerp(110, 146, t);
        const shoulderY = lerp(42, 74, t);
        const hipX = lerp(106, 86, t);
        const hipY = lerp(76, 82, t);
        const handY = lerp(84, 114, t);
        return (
          <>
            <Line x1="42" y1="128" x2="178" y2="128" stroke={floor} strokeWidth="4" strokeLinecap="round" />
            <Circle cx={shoulderX + 8} cy={shoulderY - 11} r="9.5" fill={strokeMain} />
            <Line x1={shoulderX} y1={shoulderY} x2={hipX} y2={hipY} stroke={accent} strokeWidth="8" strokeLinecap="round" />
            <Line x1={hipX} y1={hipY} x2="106" y2="106" stroke={strokeMain} strokeWidth="7" strokeLinecap="round" />
            <Line x1="106" y1="106" x2="108" y2="126" stroke={strokeMain} strokeWidth="7" strokeLinecap="round" />
            {/* Bar hanging near shin */}
            <Line x1={shoulderX - 4} y1={shoulderY + 6} x2={shoulderX - 8} y2={handY} stroke={strokeMain} strokeWidth="5" strokeLinecap="round" />
            <Circle cx={shoulderX - 8} cy={handY} r="8" fill={accent} stroke={COLORS.white} strokeWidth="2" />
            <Path d="M84 68 Q68 80 84 92" fill="none" stroke={guide} strokeWidth="2" strokeDasharray="3 3" />
          </>
        );
      }
      case 'raise': {
        const handY = lerp(102, 54, t);
        const handLeftX = lerp(88, 52, t);
        const handRightX = lerp(132, 168, t);
        return (
          <>
            <Circle cx="110" cy="34" r="10.5" fill={strokeMain} />
            <Rect x="95" y="48" width="30" height="46" rx="11" fill={strokeMain} />
            <Line x1="103" y1="94" x2="103" y2="126" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            <Line x1="117" y1="94" x2="117" y2="126" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            {/* Lateral raise arms */}
            <Line x1="95" y1="54" x2={handLeftX} y2={handY} stroke={accent} strokeWidth="6" strokeLinecap="round" />
            <Line x1="125" y1="54" x2={handRightX} y2={handY} stroke={accent} strokeWidth="6" strokeLinecap="round" />
            <Circle cx={handLeftX} cy={handY} r="6.5" fill={accent} stroke={COLORS.white} strokeWidth="1.8" />
            <Circle cx={handRightX} cy={handY} r="6.5" fill={accent} stroke={COLORS.white} strokeWidth="1.8" />
            <Path d="M56 102 Q48 76 56 54" fill="none" stroke={guide} strokeWidth="2" strokeDasharray="3 3" />
            <Path d="M164 102 Q172 76 164 54" fill="none" stroke={guide} strokeWidth="2" strokeDasharray="3 3" />
          </>
        );
      }
      case 'curl': {
        const wristX = lerp(116, 134, t);
        const wristY = lerp(104, 60, t);
        return (
          <>
            <Circle cx="106" cy="32" r="10" fill={strokeMain} />
            <Line x1="106" y1="44" x2="106" y2="94" stroke={strokeMain} strokeWidth="9" strokeLinecap="round" />
            <Line x1="106" y1="94" x2="106" y2="126" stroke={strokeMain} strokeWidth="7" strokeLinecap="round" />
            {/* Fixed upper arm */}
            <Line x1="106" y1="54" x2="112" y2="82" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            {/* Curling forearm */}
            <Line x1="112" y1="82" x2={wristX} y2={wristY} stroke={accent} strokeWidth="6" strokeLinecap="round" />
            <Circle cx={wristX} cy={wristY} r="7" fill={accent} stroke={COLORS.white} strokeWidth="1.8" />
            <Path d="M124 104 Q148 82 140 58" fill="none" stroke={guide} strokeWidth="2" strokeDasharray="3 3" />
          </>
        );
      }
      case 'extension': {
        const wristX = lerp(136, 118, t);
        const wristY = lerp(66, 108, t);
        return (
          <>
            <Circle cx="104" cy="32" r="10" fill={strokeMain} />
            <Line x1="104" y1="44" x2="104" y2="94" stroke={strokeMain} strokeWidth="9" strokeLinecap="round" />
            <Line x1="104" y1="94" x2="104" y2="126" stroke={strokeMain} strokeWidth="7" strokeLinecap="round" />
            {/* Cable tower */}
            <Line x1="156" y1="20" x2="156" y2="128" stroke={floor} strokeWidth="4" />
            <Line x1="156" y1="24" x2={wristX} y2={wristY} stroke={guide} strokeWidth="2" strokeDasharray="4 3" />
            {/* Fixed upper arm + extending forearm */}
            <Line x1="104" y1="54" x2="112" y2="80" stroke={strokeMain} strokeWidth="6" strokeLinecap="round" />
            <Line x1="112" y1="80" x2={wristX} y2={wristY} stroke={accent} strokeWidth="6" strokeLinecap="round" />
            <Circle cx={wristX} cy={wristY} r="6.5" fill={accent} stroke={COLORS.white} strokeWidth="1.8" />
          </>
        );
      }
      case 'plank': {
        const pulse = lerp(0, 3.5, t);
        return (
          <>
            <Line x1="34" y1="116" x2="186" y2="116" stroke={floor} strokeWidth="4" strokeLinecap="round" />
            {/* Core alignment guide */}
            <Line x1="56" y1="78" x2="168" y2="108" stroke={guide} strokeWidth="2" strokeDasharray="4 4" />
            {/* Athlete in straight plank */}
            <Circle cx="58" cy="78" r="9.5" fill={strokeMain} />
            <Line x1="68" y1="84" x2="166" y2="110" stroke={strokeMain} strokeWidth="8" strokeLinecap="round" />
            {/* Forearms on floor */}
            <Line x1="72" y1="86" x2="70" y2="114" stroke={accent} strokeWidth="6" strokeLinecap="round" />
            <Line x1="70" y1="114" x2="54" y2="114" stroke={accent} strokeWidth="6" strokeLinecap="round" />
            {/* Core tension pulse */}
            <Circle cx="114" cy="96" r={8 + pulse} fill="rgba(249,115,22,0.28)" stroke={accent} strokeWidth="2" />
          </>
        );
      }
      case 'crunch': {
        const headX = lerp(64, 90, t);
        const headY = lerp(104, 72, t);
        return (
          <>
            <Line x1="34" y1="120" x2="186" y2="120" stroke={floor} strokeWidth="4" strokeLinecap="round" />
            {/* Bent legs */}
            <Line x1="112" y1="112" x2="142" y2="86" stroke={strokeMain} strokeWidth="7" strokeLinecap="round" />
            <Line x1="142" y1="86" x2="164" y2="116" stroke={strokeMain} strokeWidth="7" strokeLinecap="round" />
            {/* Curling torso */}
            <Line x1="112" y1="112" x2={headX + 10} y2={headY + 8} stroke={accent} strokeWidth="8" strokeLinecap="round" />
            <Circle cx={headX} cy={headY} r="9.5" fill={strokeMain} />
            <Path d="M66 90 Q74 70 94 64" fill="none" stroke={guide} strokeWidth="2" strokeDasharray="3 3" />
          </>
        );
      }
      case 'cardio': {
        const stride = Math.sin(t * Math.PI * 2);
        const frontLegX = 110 + stride * 26;
        const backLegX = 110 - stride * 26;
        const bounceY = Math.abs(stride) * 6;
        return (
          <>
            <Line x1="36" y1="126" x2="184" y2="126" stroke={floor} strokeWidth="4" strokeLinecap="round" />
            <Circle cx="116" cy={36 - bounceY} r="9.5" fill={strokeMain} />
            <Line x1="114" y1={48 - bounceY} x2="108" y2={84 - bounceY} stroke={strokeMain} strokeWidth="8" strokeLinecap="round" />
            {/* Dynamic stride legs */}
            <Line x1="108" y1={84 - bounceY} x2={frontLegX} y2="122" stroke={accent} strokeWidth="6.5" strokeLinecap="round" />
            <Line x1="108" y1={84 - bounceY} x2={backLegX} y2="122" stroke={strokeMain} strokeWidth="6.5" strokeLinecap="round" />
            {/* Swinging arms */}
            <Line x1="112" y1={56 - bounceY} x2={112 - stride * 22} y2={76 - bounceY} stroke={guide} strokeWidth="5.5" strokeLinecap="round" />
            <Line x1="112" y1={56 - bounceY} x2={112 + stride * 22} y2={76 - bounceY} stroke={accent} strokeWidth="5.5" strokeLinecap="round" />
          </>
        );
      }
      case 'stretch': {
        const reachX = lerp(110, 152, t);
        const reachY = lerp(52, 92, t);
        return (
          <>
            <Line x1="36" y1="122" x2="184" y2="122" stroke={floor} strokeWidth="4" strokeLinecap="round" />
            {/* Seated stretch */}
            <Line x1="80" y1="116" x2="156" y2="116" stroke={strokeMain} strokeWidth="7" strokeLinecap="round" />
            <Line x1="80" y1="116" x2={reachX - 24} y2={reachY - 12} stroke={accent} strokeWidth="8" strokeLinecap="round" />
            <Circle cx={reachX - 24} cy={reachY - 24} r="9.5" fill={strokeMain} />
            <Line x1={reachX - 22} y1={reachY - 10} x2={reachX} y2={reachY + 12} stroke={guide} strokeWidth="5.5" strokeLinecap="round" />
            <Path d="M108 50 Q144 58 156 96" fill="none" stroke={guide} strokeWidth="2" strokeDasharray="4 4" />
          </>
        );
      }
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.phasePill}>
          <View style={[styles.phaseDot, { backgroundColor: rising ? COLORS.primary : COLORS.blue }]} />
          <Text style={styles.phaseText}>
            {rising ? labels.push : labels.returnPhase}
          </Text>
        </View>

        <View style={styles.controlsRow}>
          <Pressable
            onPress={() => setSlowMode((v) => !v)}
            style={({ pressed }) => [
              styles.ctrlBtn,
              slowMode && styles.ctrlBtnActive,
              pressed && { opacity: 0.75 },
            ]}
            hitSlop={HIT_SLOP_SM}
            accessibilityRole="button"
            accessibilityLabel={slowMode ? '切换正常速度' : '切换慢放示范'}
          >
            <Text style={[styles.ctrlText, TABULAR_NUMS, slowMode && styles.ctrlTextActive]}>
              {slowMode ? '0.5x' : '1x'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setPlaying((v) => !v)}
            style={({ pressed }) => [styles.ctrlBtn, pressed && { opacity: 0.75 }]}
            hitSlop={HIT_SLOP_SM}
            accessibilityRole="button"
            accessibilityLabel={playing ? '暂停示范动画' : '播放示范动画'}
          >
            <Ionicons
              name={playing ? 'pause' : 'play'}
              size={14}
              color={COLORS.white}
            />
          </Pressable>
        </View>
      </View>

      <View style={styles.canvasWrap}>
        <Svg width="100%" height={144} viewBox="0 0 220 144">
          {renderFigure()}
        </Svg>
      </View>

      <View style={styles.breathBar}>
        <Ionicons name="sync-circle" size={14} color={COLORS.duoGreen} />
        <Text style={styles.breathText} numberOfLines={2}>
          呼吸节奏：{breathingCue}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.obsidian,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: COLORS.obsidianBorder,
    borderBottomWidth: 4,
    borderBottomColor: COLORS.primary,
    padding: 12,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  phasePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.obsidianLight,
    borderWidth: 1,
    borderColor: COLORS.obsidianBorder,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  phaseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  phaseText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ctrlBtn: {
    minWidth: 34,
    height: 30,
    paddingHorizontal: 8,
    borderRadius: 9,
    backgroundColor: COLORS.obsidianLight,
    borderWidth: 1,
    borderColor: COLORS.obsidianBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctrlBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryLight,
  },
  ctrlText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E2E8F0',
  },
  ctrlTextActive: {
    color: COLORS.obsidian,
  },
  canvasWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  breathBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.obsidianLight,
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 4,
  },
  breathText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#CBD5E1',
  },
});
