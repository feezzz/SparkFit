import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { CATEGORY_MAP, COLORS, SHADOW_CARD } from '../theme/tokens';
import type { Exercise, WorkoutExerciseLog } from '../types/fitness';

interface ExerciseCardProps {
  exerciseLog: WorkoutExerciseLog;
  exerciseMeta?: Exercise;
  onToggleSet: (setId: string) => void;
  onUpdateSet: (
    setId: string,
    patch: { weightKg?: number; reps?: number; durationSec?: number }
  ) => void;
  onAddSet: () => void;
  onRemoveSet: (setId: string) => void;
  onRemoveExercise: () => void;
}

export function ExerciseCard({
  exerciseLog,
  exerciseMeta,
  onToggleSet,
  onUpdateSet,
  onAddSet,
  onRemoveSet,
  onRemoveExercise,
}: ExerciseCardProps) {
  const [showTips, setShowTips] = useState(false);
  const category = CATEGORY_MAP[exerciseLog.category];
  const completedCount = exerciseLog.sets.filter((s) => s.completed).length;
  const allDone = exerciseLog.sets.length > 0 && completedCount === exerciseLog.sets.length;
  const isDuration = exerciseLog.metricType === 'duration';

  // For duration exercises with >= 180s default, display in minutes for ergonomic editing
  const firstDuration = exerciseLog.sets[0]?.durationSec ?? 60;
  const useMinutes = isDuration && firstDuration >= 120 && firstDuration % 60 === 0;

  return (
    <View style={[styles.card, allDone && styles.cardDone]}>
      {/* Header */}
      <View style={styles.headerRow}>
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
            <View style={[styles.progressPill, allDone && styles.progressPillDone]}>
              <Text style={[styles.progressPillText, allDone && styles.progressPillTextDone]}>
                {completedCount}/{exerciseLog.sets.length} 组
              </Text>
            </View>
          </View>
          <Text style={styles.exerciseName}>{exerciseLog.exerciseName}</Text>
        </View>

        <View style={styles.headerActions}>
          {exerciseMeta?.tips ? (
            <Pressable
              onPress={() => setShowTips((v) => !v)}
              style={styles.iconBtn}
              accessibilityLabel="查看动作要点"
            >
              <Ionicons
                name={showTips ? 'bulb' : 'bulb-outline'}
                size={18}
                color={showTips ? COLORS.goldDark : COLORS.inkMuted}
              />
            </Pressable>
          ) : null}
          <Pressable
            onPress={onRemoveExercise}
            style={styles.iconBtn}
            accessibilityLabel="从今日移除该动作"
          >
            <Ionicons name="trash-outline" size={18} color={COLORS.inkMuted} />
          </Pressable>
        </View>
      </View>

      {showTips && exerciseMeta?.tips ? (
        <View style={styles.tipsBox}>
          <Text style={styles.tipsText}>💡 {exerciseMeta.tips}</Text>
        </View>
      ) : null}

      {/* Column Headers */}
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
        <Text style={[styles.colHeader, styles.colCheck]}>完成</Text>
      </View>

      {/* Set Rows */}
      <View style={styles.setsContainer}>
        {exerciseLog.sets.map((s, idx) => (
          <View key={s.id} style={[styles.setRow, s.completed && styles.setRowDone]}>
            <View style={styles.colSet}>
              <View style={[styles.setIndexBadge, s.completed && styles.setIndexBadgeDone]}>
                <Text style={[styles.setIndexText, s.completed && styles.setIndexTextDone]}>
                  {idx + 1}
                </Text>
              </View>
            </View>

            {isDuration ? (
              <View style={styles.colDuration}>
                <TextInput
                  style={[styles.numInput, s.completed && styles.numInputDone]}
                  keyboardType="numeric"
                  value={String(
                    useMinutes
                      ? Math.round((s.durationSec ?? 60) / 60)
                      : Math.round(s.durationSec ?? 60)
                  )}
                  onChangeText={(text) => {
                    const num = parseFloat(text.replace(/[^0-9.]/g, ''));
                    const safe = Number.isFinite(num) ? Math.max(0, num) : 0;
                    onUpdateSet(s.id, {
                      durationSec: useMinutes ? Math.round(safe * 60) : Math.round(safe),
                    });
                  }}
                  selectTextOnFocus
                />
              </View>
            ) : (
              <>
                <View style={styles.colNum}>
                  <TextInput
                    style={[styles.numInput, s.completed && styles.numInputDone]}
                    keyboardType="decimal-pad"
                    value={String(s.weightKg ?? 0)}
                    onChangeText={(text) => {
                      const num = parseFloat(text.replace(/[^0-9.]/g, ''));
                      onUpdateSet(s.id, {
                        weightKg: Number.isFinite(num) ? Math.max(0, num) : 0,
                      });
                    }}
                    selectTextOnFocus
                  />
                </View>
                <View style={styles.colNum}>
                  <TextInput
                    style={[styles.numInput, s.completed && styles.numInputDone]}
                    keyboardType="numeric"
                    value={String(s.reps ?? 0)}
                    onChangeText={(text) => {
                      const num = parseInt(text.replace(/[^0-9]/g, ''), 10);
                      onUpdateSet(s.id, {
                        reps: Number.isFinite(num) ? Math.max(0, num) : 0,
                      });
                    }}
                    selectTextOnFocus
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
                  pressed && { transform: [{ scale: 0.92 }] },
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

      {/* Footer Add/Remove Set */}
      <View style={styles.footerRow}>
        <Pressable onPress={onAddSet} style={styles.addSetBtn}>
          <Ionicons name="add-circle-outline" size={16} color={COLORS.primary} />
          <Text style={styles.addSetText}>加一组</Text>
        </Pressable>
        {exerciseLog.sets.length > 1 && (
          <Pressable
            onPress={() => onRemoveSet(exerciseLog.sets[exerciseLog.sets.length - 1].id)}
            style={styles.removeSetBtn}
          >
            <Ionicons name="remove-circle-outline" size={16} color={COLORS.inkMuted} />
            <Text style={styles.removeSetText}>减一组</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...SHADOW_CARD,
    padding: 15,
    marginBottom: 14,
  },
  cardDone: {
    borderColor: COLORS.successBorder,
    borderBottomColor: COLORS.success,
    backgroundColor: '#FAFFFC',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  titleBlock: {
    flex: 1,
    paddingRight: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 5,
  },
  catPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  catText: {
    fontSize: 11,
    fontWeight: '700',
  },
  equipmentText: {
    fontSize: 11,
    color: COLORS.inkMuted,
    fontWeight: '600',
  },
  progressPill: {
    backgroundColor: COLORS.bg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  progressPillDone: {
    backgroundColor: COLORS.successSoft,
  },
  progressPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  progressPillTextDone: {
    color: COLORS.successDark,
  },
  exerciseName: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 4,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipsBox: {
    backgroundColor: COLORS.goldSoft,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
  },
  tipsText: {
    fontSize: 12,
    color: '#92400E',
    lineHeight: 18,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  colHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkMuted,
    textAlign: 'center',
  },
  colSet: {
    width: 38,
    alignItems: 'center',
  },
  colNum: {
    flex: 1,
    paddingHorizontal: 5,
  },
  colDuration: {
    flex: 2,
    paddingHorizontal: 8,
  },
  colCheck: {
    width: 54,
    alignItems: 'center',
  },
  setsContainer: {
    marginTop: 6,
    gap: 6,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
  },
  setRowDone: {
    backgroundColor: COLORS.successSoft,
  },
  setIndexBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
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
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.inkSecondary,
  },
  setIndexTextDone: {
    color: COLORS.white,
  },
  numInput: {
    backgroundColor: COLORS.white,
    borderRadius: 10,
    borderWidth: 1.2,
    borderColor: COLORS.border,
    paddingVertical: 6,
    paddingHorizontal: 8,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
  },
  numInputDone: {
    borderColor: COLORS.successBorder,
    backgroundColor: '#FFFFFF',
    color: COLORS.successDark,
  },
  checkBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBtnDone: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.successDark,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1EFE9',
  },
  addSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: COLORS.primarySoft,
  },
  addSetText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  removeSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  removeSetText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkMuted,
  },
});
