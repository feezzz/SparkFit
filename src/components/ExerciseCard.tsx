import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatDurationLabel } from '../domain/dateUtils';
import type { ExerciseMemorySnapshot } from '../domain/workoutMemory';
import { CATEGORY_MAP, COLORS, SHADOW_CARD, TABULAR_NUMS } from '../theme/tokens';
import type { Exercise, WorkoutExerciseLog } from '../types/fitness';
import { ProgressRing } from './ProgressRing';

interface ExerciseCardProps {
  exerciseLog: WorkoutExerciseLog;
  exerciseMeta?: Exercise;
  memory?: ExerciseMemorySnapshot | null;
  onToggleSet: (setId: string) => void;
  onUpdateSet: (
    setId: string,
    patch: { weightKg?: number; reps?: number; durationSec?: number }
  ) => void;
  onAddSet: () => void;
  onRemoveSet: (setId: string) => void;
  onRemoveExercise: () => void;
}

interface StepperInputProps {
  value: number;
  step: number;
  min?: number;
  isDecimal?: boolean;
  completed?: boolean;
  onChange: (nextVal: number) => void;
}

function StepperInput({
  value,
  step,
  min = 0,
  isDecimal = false,
  completed = false,
  onChange,
}: StepperInputProps) {
  const adjust = (delta: number) => {
    const raw = Math.max(min, value + delta);
    const rounded = isDecimal ? Math.round(raw * 10) / 10 : Math.round(raw);
    onChange(rounded);
  };

  return (
    <View style={[styles.stepperWrap, completed && styles.stepperWrapDone]}>
      <Pressable
        onPress={() => adjust(-step)}
        style={({ pressed }) => [styles.stepBtn, pressed && styles.stepBtnPressed]}
        hitSlop={4}
      >
        <Ionicons name="remove" size={13} color={completed ? COLORS.successDark : COLORS.inkSecondary} />
      </Pressable>

      <TextInput
        style={[styles.stepperInput, TABULAR_NUMS, completed && styles.stepperInputDone]}
        keyboardType={isDecimal ? 'decimal-pad' : 'numeric'}
        value={String(value)}
        onChangeText={(text) => {
          const cleaned = isDecimal
            ? text.replace(/[^0-9.]/g, '')
            : text.replace(/[^0-9]/g, '');
          const num = isDecimal ? parseFloat(cleaned) : parseInt(cleaned, 10);
          onChange(Number.isFinite(num) ? Math.max(min, num) : min);
        }}
        selectTextOnFocus
      />

      <Pressable
        onPress={() => adjust(step)}
        style={({ pressed }) => [styles.stepBtn, pressed && styles.stepBtnPressed]}
        hitSlop={4}
      >
        <Ionicons name="add" size={13} color={completed ? COLORS.successDark : COLORS.inkSecondary} />
      </Pressable>
    </View>
  );
}

export function ExerciseCard({
  exerciseLog,
  exerciseMeta,
  memory,
  onToggleSet,
  onUpdateSet,
  onAddSet,
  onRemoveSet,
  onRemoveExercise,
}: ExerciseCardProps) {
  const [showTips, setShowTips] = useState(false);
  const category = CATEGORY_MAP[exerciseLog.category];
  const completedCount = exerciseLog.sets.filter((s) => s.completed).length;
  const totalCount = exerciseLog.sets.length;
  const allDone = totalCount > 0 && completedCount === totalCount;
  const ratio = totalCount > 0 ? completedCount / totalCount : 0;
  const isDuration = exerciseLog.metricType === 'duration';

  const firstDuration = exerciseLog.sets[0]?.durationSec ?? 60;
  const useMinutes = isDuration && firstDuration >= 120 && firstDuration % 60 === 0;

  return (
    <View style={[styles.card, allDone && styles.cardDone]}>
      {/* Left colored category accent ribbon */}
      <View
        style={[
          styles.accentStripe,
          { backgroundColor: allDone ? COLORS.success : category.color },
        ]}
      />

      <View style={styles.cardBody}>
        {/* Header */}
        <View style={styles.headerRow}>
          <ProgressRing
            progress={ratio}
            size={42}
            strokeWidth={4.5}
            trackColor={allDone ? COLORS.successSoft : category.softBg}
            progressColor={allDone ? COLORS.success : category.color}
          >
            {allDone ? (
              <Ionicons name="checkmark" size={18} color={COLORS.successDark} />
            ) : (
              <Text style={[styles.ringText, TABULAR_NUMS, { color: category.color }]}>
                {completedCount}/{totalCount}
              </Text>
            )}
          </ProgressRing>

          <View style={styles.titleBlock}>
            <View style={styles.badgeRow}>
              <View
                style={[
                  styles.catPill,
                  { backgroundColor: category.softBg, borderColor: category.border },
                ]}
              >
                <Text style={[styles.catText, { color: category.color }]}>
                  {category.emoji} {category.label}
                </Text>
              </View>
              {exerciseMeta?.equipment ? (
                <Text style={styles.equipmentText}>{exerciseMeta.equipment}</Text>
              ) : null}
              {allDone && (
                <View style={styles.doneRibbon}>
                  <Text style={styles.doneRibbonText}>已完成</Text>
                </View>
              )}
            </View>
            <Text style={styles.exerciseName}>{exerciseLog.exerciseName}</Text>
            {memory && memory.lastSets.length > 0 && (
              <Text style={[styles.memoryHint, TABULAR_NUMS]} numberOfLines={1}>
                {isDuration
                  ? `📈 上次 ${formatDurationLabel(memory.lastSets[0].durationSec ?? 0)}`
                  : `📈 上次 ${memory.lastSets[0].weightKg ?? 0}kg×${memory.lastSets[0].reps ?? 0}${
                      memory.bestWeightKg > 0 ? ` · 最高 ${memory.bestWeightKg}kg` : ''
                    }`}
              </Text>
            )}
          </View>

          <View style={styles.headerActions}>
            {exerciseMeta?.tips ? (
              <Pressable
                onPress={() => setShowTips((v) => !v)}
                style={[styles.iconBtn, showTips && styles.iconBtnActive]}
                accessibilityLabel="查看动作要点"
              >
                <Ionicons
                  name={showTips ? 'bulb' : 'bulb-outline'}
                  size={16}
                  color={showTips ? COLORS.goldDark : COLORS.inkMuted}
                />
              </Pressable>
            ) : null}
            <Pressable
              onPress={onRemoveExercise}
              style={styles.iconBtn}
              accessibilityLabel="从今日移除该动作"
            >
              <Ionicons name="trash-outline" size={16} color={COLORS.inkMuted} />
            </Pressable>
          </View>
        </View>

        {showTips && exerciseMeta?.tips ? (
          <View style={styles.tipsBox}>
            <Text style={styles.tipsText}>💡 {exerciseMeta.tips}</Text>
          </View>
        ) : null}

        {/* Compact Table Header */}
        <View style={styles.tableHeader}>
          <Text style={[styles.colHeader, styles.colSet]}>组</Text>
          {isDuration ? (
            <Text style={[styles.colHeader, styles.colDuration]}>
              时长（{useMinutes ? '分钟' : '秒'}）
            </Text>
          ) : (
            <>
              <Text style={[styles.colHeader, styles.colNum]}>重量 (kg)</Text>
              <Text style={[styles.colHeader, styles.colNum]}>次数</Text>
            </>
          )}
          <Text style={[styles.colHeader, styles.colCheck]}>打卡</Text>
        </View>

        {/* Tactile Set Rows */}
        <View style={styles.setsContainer}>
          {exerciseLog.sets.map((s, idx) => (
            <View key={s.id} style={[styles.setRow, s.completed && styles.setRowDone]}>
              <View style={styles.colSet}>
                <View style={[styles.setIndexBadge, s.completed && styles.setIndexBadgeDone]}>
                  <Text
                    style={[
                      styles.setIndexText,
                      TABULAR_NUMS,
                      s.completed && styles.setIndexTextDone,
                    ]}
                  >
                    {idx + 1}
                  </Text>
                </View>
              </View>

              {isDuration ? (
                <View style={styles.colDuration}>
                  <StepperInput
                    value={
                      useMinutes
                        ? Math.round((s.durationSec ?? 60) / 60)
                        : Math.round(s.durationSec ?? 60)
                    }
                    step={useMinutes ? 1 : 15}
                    min={1}
                    completed={s.completed}
                    onChange={(next) =>
                      onUpdateSet(s.id, {
                        durationSec: useMinutes ? next * 60 : next,
                      })
                    }
                  />
                </View>
              ) : (
                <>
                  <View style={styles.colNum}>
                    <StepperInput
                      value={s.weightKg ?? 0}
                      step={2.5}
                      min={0}
                      isDecimal
                      completed={s.completed}
                      onChange={(next) => onUpdateSet(s.id, { weightKg: next })}
                    />
                  </View>
                  <View style={styles.colNum}>
                    <StepperInput
                      value={s.reps ?? 0}
                      step={1}
                      min={0}
                      completed={s.completed}
                      onChange={(next) => onUpdateSet(s.id, { reps: next })}
                    />
                  </View>
                </>
              )}

              <View style={styles.colCheck}>
                <Pressable
                  onPress={() => onToggleSet(s.id)}
                  style={({ pressed }) => [
                    styles.checkBtn,
                    s.completed && styles.checkBtnDone,
                    pressed && { transform: [{ scale: 0.9 }] },
                  ]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: s.completed }}
                >
                  <Ionicons
                    name="checkmark"
                    size={17}
                    color={s.completed ? COLORS.white : COLORS.inkMuted}
                  />
                </Pressable>
              </View>
            </View>
          ))}
        </View>

        {/* Footer Controls */}
        <View style={styles.footerRow}>
          <Pressable
            onPress={onAddSet}
            style={({ pressed }) => [styles.addSetBtn, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="add" size={14} color={COLORS.primaryDark} />
            <Text style={styles.addSetText}>加一组</Text>
          </Pressable>
          {totalCount > 1 && (
            <Pressable
              onPress={() => onRemoveSet(exerciseLog.sets[totalCount - 1].id)}
              style={({ pressed }) => [styles.removeSetBtn, pressed && { opacity: 0.7 }]}
            >
              <Ionicons name="remove" size={14} color={COLORS.inkMuted} />
              <Text style={styles.removeSetText}>减一组</Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...SHADOW_CARD,
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: 14,
  },
  cardDone: {
    borderColor: COLORS.successBorder,
    borderBottomColor: COLORS.success,
    backgroundColor: '#FBFFFD',
  },
  accentStripe: {
    width: 5,
  },
  cardBody: {
    flex: 1,
    padding: 13,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  ringText: {
    fontSize: 10,
    fontWeight: '900',
  },
  titleBlock: {
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
    marginBottom: 3,
  },
  catPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  catText: {
    fontSize: 10,
    fontWeight: '800',
  },
  equipmentText: {
    fontSize: 11,
    color: COLORS.inkMuted,
    fontWeight: '600',
  },
  doneRibbon: {
    backgroundColor: COLORS.successSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  doneRibbonText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.successDark,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.ink,
    letterSpacing: -0.2,
  },
  memoryHint: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.goldDark,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 4,
  },
  iconBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnActive: {
    backgroundColor: COLORS.goldSoft,
  },
  tipsBox: {
    backgroundColor: COLORS.goldSoft,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
  },
  tipsText: {
    fontSize: 12,
    color: '#92400E',
    lineHeight: 17,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 2,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F0EDE5',
  },
  colHeader: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.inkMuted,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  colSet: {
    width: 30,
    alignItems: 'center',
  },
  colNum: {
    flex: 1,
    paddingHorizontal: 3,
  },
  colDuration: {
    flex: 2,
    paddingHorizontal: 8,
  },
  colCheck: {
    width: 44,
    alignItems: 'center',
  },
  setsContainer: {
    marginTop: 7,
    gap: 6,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderRadius: 13,
    backgroundColor: COLORS.cardSoft,
    borderWidth: 1,
    borderColor: '#F0EDE5',
  },
  setRowDone: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.successBorder,
  },
  setIndexBadge: {
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  setIndexBadgeDone: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.successDark,
  },
  setIndexText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.inkSecondary,
  },
  setIndexTextDone: {
    color: COLORS.white,
  },
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 34,
    overflow: 'hidden',
  },
  stepperWrapDone: {
    borderColor: COLORS.successBorder,
    backgroundColor: '#FFFFFF',
  },
  stepBtn: {
    width: 26,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8F6F0',
  },
  stepBtnPressed: {
    backgroundColor: COLORS.primarySoft,
  },
  stepperInput: {
    flex: 1,
    minWidth: 32,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
    paddingVertical: 0,
    paddingHorizontal: 2,
  },
  stepperInputDone: {
    color: COLORS.successDark,
  },
  checkBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBtnDone: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.successDark,
    borderBottomWidth: 3,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F2EFE8',
  },
  addSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 9,
    backgroundColor: COLORS.primarySoft,
  },
  addSetText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  removeSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 5,
    paddingHorizontal: 8,
  },
  removeSetText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkMuted,
  },
});
