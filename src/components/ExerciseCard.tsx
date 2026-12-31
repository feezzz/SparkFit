import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatDurationLabel } from '../domain/dateUtils';
import type { ExerciseMemorySnapshot } from '../domain/workoutMemory';
import { CATEGORY_MAP, COLORS, DUO_CARD, TABULAR_NUMS } from '../theme/tokens';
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
        <Ionicons name="remove" size={14} color={completed ? COLORS.duoGreenDark : COLORS.inkSecondary} />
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
        <Ionicons name="add" size={14} color={completed ? COLORS.duoGreenDark : COLORS.inkSecondary} />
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
      {/* Crisp Duo Header */}
      <View style={styles.headerRow}>
        <ProgressRing
          progress={ratio}
          size={42}
          strokeWidth={5}
          trackColor={allDone ? COLORS.duoGreenSoft : category.softBg}
          progressColor={allDone ? COLORS.duoGreen : category.color}
        >
          {allDone ? (
            <Ionicons name="checkmark" size={20} color={COLORS.duoGreenDark} />
          ) : (
            <Text style={[styles.ringText, TABULAR_NUMS, { color: category.color }]}>
              {completedCount}/{totalCount}
            </Text>
          )}
        </ProgressRing>

        <View style={styles.titleBlock}>
          <Text style={styles.exerciseName} numberOfLines={1}>
            {exerciseLog.exerciseName}
          </Text>
          <View style={styles.chipsRow}>
            <View style={[styles.catPill, { backgroundColor: category.softBg }]}>
              <Text style={[styles.catText, { color: category.darkColor }]}>
                {category.emoji} {category.shortLabel}
              </Text>
            </View>
            {memory && memory.lastSets.length > 0 && (
              <View style={styles.prChip}>
                <Text style={[styles.prChipText, TABULAR_NUMS]}>
                  {isDuration
                    ? `上次 ${formatDurationLabel(memory.lastSets[0].durationSec ?? 0)}`
                    : `🏆 ${memory.bestWeightKg}kg`}
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.headerActions}>
          {exerciseMeta?.tips ? (
            <Pressable
              onPress={() => setShowTips((v) => !v)}
              style={[styles.iconBtn, showTips && styles.iconBtnActive]}
              accessibilityLabel="动作要点"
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
            accessibilityLabel="移除动作"
          >
            <Ionicons name="close" size={17} color={COLORS.inkMuted} />
          </Pressable>
        </View>
      </View>

      {showTips && exerciseMeta?.tips ? (
        <View style={styles.tipsBox}>
          <Text style={styles.tipsText}>💡 {exerciseMeta.tips}</Text>
        </View>
      ) : null}

      {/* Minimal Header Labels */}
      <View style={styles.tableHeader}>
        <Text style={[styles.colHeader, styles.colSet]}>#</Text>
        {isDuration ? (
          <Text style={[styles.colHeader, styles.colDuration]}>
            {useMinutes ? '分钟' : '秒'}
          </Text>
        ) : (
          <>
            <Text style={[styles.colHeader, styles.colNum]}>KG</Text>
            <Text style={[styles.colHeader, styles.colNum]}>次数</Text>
          </>
        )}
        <Text style={[styles.colHeader, styles.colCheck]}>✓</Text>
      </View>

      {/* Chunky Set Rows */}
      <View style={styles.setsContainer}>
        {exerciseLog.sets.map((s, idx) => (
          <View key={s.id} style={[styles.setRow, s.completed && styles.setRowDone]}>
            <View style={styles.colSet}>
              <View style={[styles.setBadge, s.completed && styles.setBadgeDone]}>
                <Text
                  style={[
                    styles.setBadgeText,
                    TABULAR_NUMS,
                    s.completed && styles.setBadgeTextDone,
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
                  pressed && { transform: [{ translateY: 2 }] },
                ]}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: s.completed }}
              >
                <Ionicons
                  name="checkmark"
                  size={18}
                  color={s.completed ? COLORS.white : COLORS.inkMuted}
                />
              </Pressable>
            </View>
          </View>
        ))}
      </View>

      {/* Compact Add/Remove Row */}
      <View style={styles.footerRow}>
        <Pressable
          onPress={onAddSet}
          style={({ pressed }) => [styles.miniChipBtn, pressed && { opacity: 0.75 }]}
        >
          <Ionicons name="add" size={14} color={COLORS.blueDark} />
          <Text style={styles.miniChipBtnText}>+1 组</Text>
        </Pressable>
        {totalCount > 1 && (
          <Pressable
            onPress={() => onRemoveSet(exerciseLog.sets[totalCount - 1].id)}
            style={({ pressed }) => [styles.miniDelBtn, pressed && { opacity: 0.7 }]}
          >
            <Text style={styles.miniDelText}>−1 组</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...DUO_CARD,
    padding: 14,
    marginBottom: 12,
  },
  cardDone: {
    borderColor: COLORS.duoGreenBorder,
    borderBottomColor: COLORS.duoGreen,
    backgroundColor: '#FAFFF5',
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
  exerciseName: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.inkStrong,
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  catPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  catText: {
    fontSize: 11,
    fontWeight: '800',
  },
  prChip: {
    backgroundColor: COLORS.goldSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  prChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.goldDark,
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
    borderWidth: 1.5,
    borderColor: COLORS.goldBorder,
  },
  tipsText: {
    fontSize: 12,
    color: '#855800',
    lineHeight: 17,
    fontWeight: '600',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    marginBottom: 5,
  },
  colHeader: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.inkMuted,
    textAlign: 'center',
  },
  colSet: {
    width: 28,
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
    gap: 6,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderRadius: 14,
    backgroundColor: COLORS.bg,
    borderWidth: 1.5,
    borderColor: '#EEEEEE',
  },
  setRowDone: {
    backgroundColor: COLORS.duoGreenSoft,
    borderColor: COLORS.duoGreenBorder,
  },
  setBadge: {
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  setBadgeDone: {
    backgroundColor: COLORS.duoGreen,
    borderColor: COLORS.duoGreenDark,
  },
  setBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.inkSecondary,
  },
  setBadgeTextDone: {
    color: COLORS.white,
  },
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    height: 34,
    overflow: 'hidden',
  },
  stepperWrapDone: {
    borderColor: COLORS.duoGreenBorder,
  },
  stepBtn: {
    width: 26,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5F6F8',
  },
  stepBtnPressed: {
    backgroundColor: COLORS.blueSoft,
  },
  stepperInput: {
    flex: 1,
    minWidth: 32,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.inkStrong,
    paddingVertical: 0,
  },
  stepperInputDone: {
    color: COLORS.duoGreenDark,
  },
  checkBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderBottomWidth: 3.5,
    borderBottomColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBtnDone: {
    backgroundColor: COLORS.duoGreen,
    borderColor: COLORS.duoGreenDark,
    borderBottomColor: COLORS.duoGreenDark,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 9,
  },
  miniChipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: COLORS.blueSoft,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  miniChipBtnText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.blueDark,
  },
  miniDelBtn: {
    paddingVertical: 5,
    paddingHorizontal: 8,
  },
  miniDelText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.inkMuted,
  },
});
