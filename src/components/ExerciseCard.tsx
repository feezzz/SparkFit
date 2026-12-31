import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { formatDurationLabel } from '../domain/dateUtils';
import type { ExerciseMemorySnapshot } from '../domain/workoutMemory';
import { CATEGORY_MAP, COLORS, DUO_CARD, HIT_SLOP_SM, ICON_SIZE, TABULAR_NUMS } from '../theme/tokens';
import type { Exercise, WorkoutExerciseLog } from '../types/fitness';
import { ProgressRing } from './ProgressRing';

interface ExerciseCardProps {
  exerciseLog: WorkoutExerciseLog;
  exerciseMeta?: Exercise;
  memory?: ExerciseMemorySnapshot | null;
  onToggleSet: (setId: string) => void;
  onToggleExerciseComplete?: () => void;
  onOpenGuide?: () => void;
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
  label: string;
  onChange: (nextVal: number) => void;
}

function StepperInput({
  value,
  step,
  min = 0,
  isDecimal = false,
  completed = false,
  label,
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
        hitSlop={HIT_SLOP_SM}
        accessibilityRole="button"
        accessibilityLabel={`减少${label}`}
      >
        <Ionicons
          name="remove"
          size={ICON_SIZE.xs}
          color={completed ? COLORS.duoGreenDark : COLORS.inkSecondary}
        />
      </Pressable>

      <TextInput
        style={[styles.stepperInput, TABULAR_NUMS, completed && styles.stepperInputDone]}
        keyboardType={isDecimal ? 'decimal-pad' : 'numeric'}
        value={String(value)}
        accessibilityLabel={label}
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
        hitSlop={HIT_SLOP_SM}
        accessibilityRole="button"
        accessibilityLabel={`增加${label}`}
      >
        <Ionicons
          name="add"
          size={ICON_SIZE.xs}
          color={completed ? COLORS.duoGreenDark : COLORS.inkSecondary}
        />
      </Pressable>
    </View>
  );
}

export const ExerciseCard = React.memo(function ExerciseCard({
  exerciseLog,
  exerciseMeta,
  memory,
  onToggleSet,
  onToggleExerciseComplete,
  onOpenGuide,
  onUpdateSet,
  onAddSet,
  onRemoveSet,
  onRemoveExercise,
}: ExerciseCardProps) {
  const [showTips, setShowTips] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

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
      {/* Left semantic category bar */}
      <View
        style={[
          styles.leftAccent,
          { backgroundColor: allDone ? COLORS.duoGreenDark : category.color },
        ]}
      />

      <View style={styles.cardInner}>
        {/* Header — tap to collapse/expand completed cards */}
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => setCollapsed((v) => !v)}
            style={styles.headerMainPress}
            accessibilityRole="button"
            accessibilityLabel={`${exerciseLog.exerciseName}，已完成 ${completedCount}/${totalCount} 组`}
            accessibilityState={{ expanded: !collapsed }}
          >
            <ProgressRing
              progress={ratio}
              size={44}
              strokeWidth={4.5}
              trackColor={allDone ? COLORS.duoGreenSoft : category.softBg}
              progressColor={allDone ? COLORS.duoGreenDark : category.color}
            >
              {allDone ? (
                <Ionicons name="checkmark" size={20} color={COLORS.duoGreenDark} />
              ) : (
                <Text style={[styles.ringText, TABULAR_NUMS, { color: category.darkColor }]}>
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
                  <Ionicons name={category.iconName} size={11} color={category.darkColor} />
                  <Text style={[styles.catText, { color: category.darkColor }]}>
                    {category.shortLabel}
                  </Text>
                </View>

                {allDone && (
                  <View style={styles.doneBadge}>
                    <Ionicons name="checkmark-circle" size={11} color={COLORS.duoGreenDark} />
                    <Text style={styles.doneBadgeText}>已完成</Text>
                  </View>
                )}

                {memory && memory.lastSets.length > 0 && (
                  <View style={styles.prChip}>
                    <Ionicons name="trophy" size={11} color={COLORS.goldDark} />
                    <Text style={[styles.prChipText, TABULAR_NUMS]}>
                      {isDuration
                        ? formatDurationLabel(memory.lastSets[0].durationSec ?? 0)
                        : `${memory.bestWeightKg}kg`}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </Pressable>

          <View style={styles.headerActions}>
            {onToggleExerciseComplete && (
              <Pressable
                onPress={onToggleExerciseComplete}
                style={({ pressed }) => [
                  styles.iconBtn,
                  allDone && styles.iconBtnDone,
                  pressed && { opacity: 0.72 },
                ]}
                hitSlop={HIT_SLOP_SM}
                accessibilityRole="button"
                accessibilityLabel={
                  allDone
                    ? `取消${exerciseLog.exerciseName}已完成状态`
                    : `一键标记${exerciseLog.exerciseName}已练`
                }
              >
                <Ionicons
                  name="checkmark-done"
                  size={ICON_SIZE.sm}
                  color={allDone ? COLORS.white : COLORS.duoGreenDark}
                />
              </Pressable>
            )}

            {onOpenGuide ? (
              <Pressable
                onPress={onOpenGuide}
                style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.72 }]}
                hitSlop={HIT_SLOP_SM}
                accessibilityRole="button"
                accessibilityLabel={`查看${exerciseLog.exerciseName}动作示范与肌肉图`}
              >
                <Ionicons
                  name="book-outline"
                  size={ICON_SIZE.sm}
                  color={COLORS.blueDark}
                />
              </Pressable>
            ) : exerciseMeta?.tips ? (
              <Pressable
                onPress={() => setShowTips((v) => !v)}
                style={({ pressed }) => [
                  styles.iconBtn,
                  showTips && styles.iconBtnActive,
                  pressed && { opacity: 0.72 },
                ]}
                hitSlop={HIT_SLOP_SM}
                accessibilityRole="button"
                accessibilityLabel="动作要点"
                accessibilityState={{ expanded: showTips }}
              >
                <Ionicons
                  name={showTips ? 'bulb' : 'bulb-outline'}
                  size={ICON_SIZE.sm}
                  color={showTips ? COLORS.goldDark : COLORS.inkSecondary}
                />
              </Pressable>
            ) : null}

            <Pressable
              onPress={() => setCollapsed((v) => !v)}
              style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.72 }]}
              hitSlop={HIT_SLOP_SM}
              accessibilityRole="button"
              accessibilityLabel={collapsed ? '展开组数' : '收起组数'}
            >
              <Ionicons
                name={collapsed ? 'chevron-down' : 'chevron-up'}
                size={ICON_SIZE.sm}
                color={COLORS.inkSecondary}
              />
            </Pressable>

            <Pressable
              onPress={onRemoveExercise}
              style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.72 }]}
              hitSlop={HIT_SLOP_SM}
              accessibilityRole="button"
              accessibilityLabel={`移除${exerciseLog.exerciseName}`}
            >
              <Ionicons name="close" size={ICON_SIZE.sm + 1} color={COLORS.inkMuted} />
            </Pressable>
          </View>
        </View>

        {showTips && exerciseMeta?.tips ? (
          <View style={styles.tipsBox}>
            <Ionicons name="bulb" size={14} color={COLORS.goldDark} style={{ marginTop: 2 }} />
            <Text style={styles.tipsText}>{exerciseMeta.tips}</Text>
          </View>
        ) : null}

        {!collapsed && (
          <>
            {/* Minimal Column Labels */}
            <View style={styles.tableHeader}>
              <Text style={[styles.colHeader, styles.colSet]}>SET</Text>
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
              <Text style={[styles.colHeader, styles.colCheck]}>完成</Text>
            </View>

            {/* Set Rows with >=44pt Ergonomic Targets */}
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
                        label="时长"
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
                          label="重量"
                          onChange={(next) => onUpdateSet(s.id, { weightKg: next })}
                        />
                      </View>
                      <View style={styles.colNum}>
                        <StepperInput
                          value={s.reps ?? 0}
                          step={1}
                          min={0}
                          completed={s.completed}
                          label="次数"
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
                        pressed && { opacity: 0.78 },
                      ]}
                      hitSlop={HIT_SLOP_SM}
                      accessibilityRole="checkbox"
                      accessibilityLabel={`第 ${idx + 1} 组完成`}
                      accessibilityState={{ checked: s.completed }}
                    >
                      <Ionicons
                        name="checkmark"
                        size={19}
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
                style={({ pressed }) => [styles.addSetBtn, pressed && { opacity: 0.75 }]}
                hitSlop={HIT_SLOP_SM}
                accessibilityRole="button"
                accessibilityLabel="增加一组"
              >
                <Ionicons name="add" size={14} color={COLORS.blueDark} />
                <Text style={styles.addSetText}>加一组</Text>
              </Pressable>

              {totalCount > 1 && (
                <Pressable
                  onPress={() => onRemoveSet(exerciseLog.sets[totalCount - 1].id)}
                  style={({ pressed }) => [styles.delSetBtn, pressed && { opacity: 0.7 }]}
                  hitSlop={HIT_SLOP_SM}
                  accessibilityRole="button"
                  accessibilityLabel="减少一组"
                >
                  <Ionicons name="remove" size={14} color={COLORS.inkSecondary} />
                  <Text style={styles.delSetText}>减一组</Text>
                </Pressable>
              )}
            </View>
          </>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    ...DUO_CARD,
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: 14,
  },
  cardDone: {
    borderColor: COLORS.duoGreenBorder,
    borderBottomColor: COLORS.duoGreenDark,
    backgroundColor: '#FBFFFD',
  },
  leftAccent: {
    width: 4,
  },
  cardInner: {
    flex: 1,
    padding: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerMainPress: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: 0,
  },
  ringText: {
    fontSize: 12,
    fontWeight: '700',
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  catText: {
    fontSize: 11,
    fontWeight: '600',
  },
  doneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.duoGreenSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  doneBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.duoGreenDark,
  },
  prChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.goldSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  prChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.goldDark,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.cardSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnActive: {
    backgroundColor: COLORS.goldSoft,
  },
  iconBtnDone: {
    backgroundColor: COLORS.duoGreenDark,
  },
  tipsBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: COLORS.goldSoft,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 10,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
  },
  tipsText: {
    flex: 1,
    fontSize: 12,
    color: '#78350F',
    lineHeight: 18,
    fontWeight: '500',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    marginTop: 12,
    marginBottom: 6,
  },
  colHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkMuted,
    textAlign: 'center',
    letterSpacing: 0.4,
  },
  colSet: {
    width: 30,
    alignItems: 'center',
  },
  colNum: {
    flex: 1,
    paddingHorizontal: 4,
  },
  colDuration: {
    flex: 2,
    paddingHorizontal: 8,
  },
  colCheck: {
    width: 46,
    alignItems: 'center',
  },
  setsContainer: {
    gap: 8,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderRadius: 14,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  setRowDone: {
    backgroundColor: COLORS.duoGreenSoft,
    borderColor: COLORS.duoGreenBorder,
  },
  setBadge: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  setBadgeDone: {
    backgroundColor: COLORS.duoGreenDark,
    borderColor: COLORS.duoGreenDark,
  },
  setBadgeText: {
    fontSize: 12,
    fontWeight: '700',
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
    borderWidth: 1.2,
    borderColor: COLORS.borderStrong,
    height: 38,
    overflow: 'hidden',
  },
  stepperWrapDone: {
    borderColor: COLORS.duoGreenBorder,
  },
  stepBtn: {
    width: 28,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.cardSoft,
  },
  stepBtnPressed: {
    backgroundColor: COLORS.blueSoft,
  },
  stepperInput: {
    flex: 1,
    minWidth: 32,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.inkStrong,
    paddingVertical: 0,
  },
  stepperInputDone: {
    color: COLORS.duoGreenDark,
  },
  checkBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    borderBottomWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBtnDone: {
    backgroundColor: COLORS.duoGreenDark,
    borderColor: '#166534',
    borderBottomColor: '#14532D',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardSoft,
  },
  addSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.blueSoft,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  addSetText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.blueDark,
  },
  delSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  delSetText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
});
