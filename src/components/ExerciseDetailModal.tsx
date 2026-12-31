import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MUSCLE_GROUP_META } from '../data/exerciseGuides';
import { formatDurationLabel } from '../domain/dateUtils';
import { CATEGORY_MAP, COLORS, DUO_CARD, HIT_SLOP_SM, TABULAR_NUMS } from '../theme/tokens';
import type { Exercise, ResolvedExerciseGuide } from '../types/fitness';
import { ExerciseMotionDemo } from './ExerciseMotionDemo';
import { MuscleAnatomySvg } from './MuscleAnatomySvg';
import { ResponsiveModalSheet } from './ResponsiveShell';

interface ExerciseDetailModalProps {
  visible: boolean;
  guide: ResolvedExerciseGuide | null;
  isFavorite?: boolean;
  onToggleFavorite?: (exerciseId: string) => void;
  onSelectAlternative?: (exercise: Exercise) => void;
  onAddPracticed?: (exerciseId: string) => void;
  onClose: () => void;
}

const DIFFICULTY_META: Record<1 | 2 | 3, { label: string; bg: string; fg: string }> = {
  1: { label: '入门友好', bg: COLORS.duoGreenSoft, fg: COLORS.duoGreenDark },
  2: { label: '进阶训练', bg: COLORS.goldSoft, fg: COLORS.goldDark },
  3: { label: '高阶挑战', bg: COLORS.dangerSoft, fg: COLORS.danger },
};

export function ExerciseDetailModal({
  visible,
  guide,
  isFavorite = false,
  onToggleFavorite,
  onSelectAlternative,
  onAddPracticed,
  onClose,
}: ExerciseDetailModalProps) {
  if (!visible || !guide) return null;

  const { exercise } = guide;
  const cat = CATEGORY_MAP[exercise.category];
  const diff = DIFFICULTY_META[guide.difficulty];
  const defaultPrescription =
    exercise.metricType === 'duration'
      ? `${exercise.defaultSets} 组 × ${formatDurationLabel(exercise.defaultDurationSec ?? 60)}`
      : `${exercise.defaultSets} 组 × ${exercise.defaultReps ?? 12} 次${
          exercise.defaultWeightKg ? ` · ${exercise.defaultWeightKg}kg` : ' · 自重'
        }`;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <ResponsiveModalSheet>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.72 }]}
              hitSlop={HIT_SLOP_SM}
              accessibilityRole="button"
              accessibilityLabel="关闭动作指南"
            >
              <Ionicons name="close" size={20} color={COLORS.inkStrong} />
            </Pressable>

            <View style={styles.headerCenter}>
              <Text style={styles.title} numberOfLines={1}>
                {exercise.name}
              </Text>
              <Text style={styles.subTitle}>{defaultPrescription}</Text>
            </View>

            {onToggleFavorite ? (
              <Pressable
                onPress={() => onToggleFavorite(exercise.id)}
                style={({ pressed }) => [
                  styles.iconBtn,
                  isFavorite && styles.iconBtnFav,
                  pressed && { opacity: 0.72 },
                ]}
                hitSlop={HIT_SLOP_SM}
                accessibilityRole="button"
                accessibilityLabel={isFavorite ? '取消收藏该动作' : '收藏该动作'}
              >
                <Ionicons
                  name={isFavorite ? 'star' : 'star-outline'}
                  size={19}
                  color={isFavorite ? COLORS.goldDark : COLORS.inkSecondary}
                />
              </Pressable>
            ) : (
              <View style={{ width: 36 }} />
            )}
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            {/* Metadata Pills */}
            <View style={styles.metaRow}>
              <View style={[styles.metaPill, { backgroundColor: cat.softBg }]}>
                <Ionicons name={cat.iconName} size={13} color={cat.darkColor} />
                <Text style={[styles.metaPillText, { color: cat.darkColor }]}>{cat.label}</Text>
              </View>

              <View style={[styles.metaPill, { backgroundColor: diff.bg }]}>
                <Ionicons name="speedometer-outline" size={13} color={diff.fg} />
                <Text style={[styles.metaPillText, { color: diff.fg }]}>{diff.label}</Text>
              </View>

              {exercise.equipment && (
                <View style={[styles.metaPill, { backgroundColor: COLORS.cardSoft }]}>
                  <Ionicons name="construct-outline" size={13} color={COLORS.inkSecondary} />
                  <Text style={[styles.metaPillText, { color: COLORS.inkSecondary }]}>
                    {exercise.equipment}
                  </Text>
                </View>
              )}
            </View>

            {/* Offline Vector Motion Demo (Scheme A) */}
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHead}>
                <Ionicons name="play-circle" size={16} color={COLORS.primaryDark} />
                <Text style={styles.sectionTitle}>动作轨迹示范</Text>
              </View>
              <ExerciseMotionDemo
                motionKind={guide.motionKind}
                breathingCue={guide.breathingCue}
              />
            </View>

            {/* Muscle Anatomy Diagram + Muscle Tags */}
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHead}>
                <Ionicons name="body" size={16} color={COLORS.blueDark} />
                <Text style={styles.sectionTitle}>目标发力肌群</Text>
              </View>

              <MuscleAnatomySvg
                primaryMuscles={guide.primaryMuscles}
                secondaryMuscles={guide.secondaryMuscles}
              />

              <View style={styles.muscleTagsWrap}>
                {guide.primaryMuscles.map((m) => (
                  <View key={`p_${m}`} style={styles.primaryMuscleTag}>
                    <View style={styles.primaryDot} />
                    <Text style={styles.primaryMuscleText}>
                      主练 · {MUSCLE_GROUP_META[m]?.label ?? m}
                    </Text>
                  </View>
                ))}
                {guide.secondaryMuscles.map((m) => (
                  <View key={`s_${m}`} style={styles.secondaryMuscleTag}>
                    <View style={styles.secondaryDot} />
                    <Text style={styles.secondaryMuscleText}>
                      协同 · {MUSCLE_GROUP_META[m]?.label ?? m}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Setup & Step-by-Step Guide */}
            <View style={styles.guideCard}>
              <View style={styles.guideCardHead}>
                <Ionicons name="compass" size={16} color={COLORS.blueDark} />
                <Text style={styles.sectionTitle}>起始准备</Text>
              </View>
              <Text style={styles.setupText}>{guide.setupCue}</Text>

              <View style={styles.divider} />

              <View style={styles.guideCardHead}>
                <Ionicons name="list-circle" size={16} color={COLORS.duoGreenDark} />
                <Text style={styles.sectionTitle}>动作要领</Text>
              </View>
              <View style={styles.stepsList}>
                {guide.steps.map((step, idx) => (
                  <View key={`st_${idx}`} style={styles.stepRow}>
                    <View style={styles.stepNumBox}>
                      <Text style={[styles.stepNumText, TABULAR_NUMS]}>{idx + 1}</Text>
                    </View>
                    <Text style={styles.stepText}>{step}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Common Mistakes & Safety */}
            <View style={styles.mistakeCard}>
              <View style={styles.guideCardHead}>
                <Ionicons name="shield-half" size={16} color={COLORS.danger} />
                <Text style={[styles.sectionTitle, { color: COLORS.dangerDark }]}>常见误区避坑</Text>
              </View>
              <View style={styles.mistakesList}>
                {guide.commonMistakes.map((mistake, idx) => (
                  <View key={`mk_${idx}`} style={styles.mistakeRow}>
                    <Ionicons name="alert-circle" size={15} color={COLORS.danger} style={{ marginTop: 2 }} />
                    <Text style={styles.mistakeText}>{mistake}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Alternative Exercises */}
            {guide.alternatives.length > 0 && (
              <View style={styles.sectionBlock}>
                <View style={styles.sectionHead}>
                  <Ionicons name="swap-horizontal" size={16} color={COLORS.purple} />
                  <Text style={styles.sectionTitle}>器械排队时可替代</Text>
                </View>
                <View style={styles.altRow}>
                  {guide.alternatives.map((alt) => {
                    const altCat = CATEGORY_MAP[alt.category];
                    return (
                      <Pressable
                        key={alt.id}
                        onPress={() => onSelectAlternative?.(alt)}
                        style={({ pressed }) => [styles.altChip, pressed && { opacity: 0.78 }]}
                        accessibilityRole="button"
                        accessibilityLabel={`查看替代动作 ${alt.name}`}
                      >
                        <Ionicons name={altCat.iconName} size={13} color={altCat.darkColor} />
                        <Text style={styles.altChipText}>{alt.name}</Text>
                        <Ionicons name="chevron-forward" size={13} color={COLORS.inkMuted} />
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
          </ScrollView>

          {onAddPracticed && (
            <View style={styles.footerBar}>
              <Pressable
                onPress={() => {
                  onAddPracticed(exercise.id);
                  onClose();
                }}
                style={({ pressed }) => [styles.addCtaBtn, pressed && { opacity: 0.84 }]}
                accessibilityRole="button"
                accessibilityLabel={`把${exercise.name}记入今日已练`}
              >
                <Ionicons name="add-circle" size={18} color={COLORS.obsidian} />
                <Text style={styles.addCtaText}>一键记入今日已练</Text>
              </Pressable>
            </View>
          )}
        </View>
      </ResponsiveModalSheet>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.border,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: COLORS.cardSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnFav: {
    backgroundColor: COLORS.goldSoft,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  subTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  content: {
    padding: 16,
    paddingBottom: 28,
    gap: 16,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  metaPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionBlock: {
    gap: 8,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  muscleTagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  primaryMuscleTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    borderRadius: 9,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  primaryDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },
  primaryMuscleText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  secondaryMuscleTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.blueSoft,
    borderWidth: 1,
    borderColor: COLORS.blueBorder,
    borderRadius: 9,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  secondaryDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#38BDF8',
  },
  secondaryMuscleText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.blueDark,
  },
  guideCard: {
    ...DUO_CARD,
    padding: 14,
    gap: 10,
  },
  guideCardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  setupText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.ink,
    lineHeight: 20,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 2,
  },
  stepsList: {
    gap: 9,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  stepNumBox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: COLORS.duoGreenSoft,
    borderWidth: 1,
    borderColor: COLORS.duoGreenBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.duoGreenDark,
  },
  stepText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.ink,
    lineHeight: 20,
  },
  mistakeCard: {
    backgroundColor: '#FEF2F2',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#FECACA',
    padding: 14,
    gap: 8,
  },
  mistakesList: {
    gap: 7,
  },
  mistakeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  mistakeText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: '#7F1D1D',
    lineHeight: 19,
  },
  altRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  altChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  altChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  footerBar: {
    padding: 14,
    backgroundColor: COLORS.white,
    borderTopWidth: 1.5,
    borderTopColor: COLORS.border,
  },
  addCtaBtn: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.duoGreen,
    borderRadius: 15,
    borderBottomWidth: 4,
    borderBottomColor: COLORS.duoGreenDark,
  },
  addCtaText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.obsidian,
  },
});
