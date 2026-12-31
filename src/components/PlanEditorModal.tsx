import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { createId } from '../domain/planResolver';
import { CATEGORY_MAP, COLORS, SHADOW_CARD, WEEKDAY_LABELS } from '../theme/tokens';
import type {
  Exercise,
  PlanDay,
  PlanExerciseItem,
  WorkoutPlan,
  WorkoutPlanMode,
} from '../types/fitness';
import { ExercisePickerModal } from './ExercisePickerModal';
import { ResponsiveModalSheet } from './ResponsiveShell';

interface PlanEditorModalProps {
  visible: boolean;
  editingPlan?: WorkoutPlan | null;
  exercises: Exercise[];
  onSave: (payload: Omit<WorkoutPlan, 'id' | 'isPreset' | 'createdAt' | 'updatedAt'>) => void;
  onClose: () => void;
}

function buildDefaultWeeklyDays(): PlanDay[] {
  return WEEKDAY_LABELS.map((label, idx) => ({
    id: createId('day'),
    dayIndex: idx,
    title: idx === 6 ? '周末休息日' : `${label}训练`,
    isRestDay: idx === 6,
    exercises: [],
  }));
}

function buildDefaultCycleDays(): PlanDay[] {
  return [0, 1, 2].map((idx) => ({
    id: createId('day'),
    dayIndex: idx,
    title: `Day ${idx + 1} 训练`,
    isRestDay: false,
    exercises: [],
  }));
}

export function PlanEditorModal({
  visible,
  editingPlan,
  exercises,
  onSave,
  onClose,
}: PlanEditorModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [mode, setMode] = useState<WorkoutPlanMode>('weekly');
  const [days, setDays] = useState<PlanDay[]>(() => buildDefaultWeeklyDays());
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState('');

  const exerciseById = new Map(exercises.map((e) => [e.id, e]));

  useEffect(() => {
    if (!visible) return;
    if (editingPlan) {
      setName(editingPlan.name);
      setDescription(editingPlan.description);
      setMode(editingPlan.mode);
      setDays(
        editingPlan.days.map((d) => ({
          ...d,
          exercises: d.exercises.map((item) => ({ ...item })),
        }))
      );
      setSelectedDayIndex(0);
    } else {
      setName('');
      setDescription('');
      setMode('weekly');
      setDays(buildDefaultWeeklyDays());
      setSelectedDayIndex(0);
    }
    setError('');
  }, [visible, editingPlan]);

  const activeDay = days[selectedDayIndex] ?? days[0];

  const handleModeSwitch = (nextMode: WorkoutPlanMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    if (nextMode === 'weekly') {
      const nextDays = WEEKDAY_LABELS.map((label, idx) => {
        const existing = days[idx];
        return existing
          ? { ...existing, dayIndex: idx }
          : {
              id: createId('day'),
              dayIndex: idx,
              title: `${label}休息日`,
              isRestDay: true,
              exercises: [],
            };
      });
      setDays(nextDays);
      setSelectedDayIndex(0);
    } else {
      const trimmed = days.slice(0, Math.max(1, Math.min(days.length, 4))).map((d, idx) => ({
        ...d,
        dayIndex: idx,
      }));
      setDays(trimmed.length > 0 ? trimmed : buildDefaultCycleDays());
      setSelectedDayIndex(0);
    }
  };

  const updateActiveDay = (updater: (d: PlanDay) => PlanDay) => {
    setDays((prev) => prev.map((d, idx) => (idx === selectedDayIndex ? updater(d) : d)));
  };

  const handleAddCycleDay = () => {
    const nextIdx = days.length;
    setDays((prev) => [
      ...prev,
      {
        id: createId('day'),
        dayIndex: nextIdx,
        title: `Day ${nextIdx + 1} 训练`,
        isRestDay: false,
        exercises: [],
      },
    ]);
    setSelectedDayIndex(nextIdx);
  };

  const handleRemoveCycleDay = () => {
    if (mode !== 'cycle' || days.length <= 1) return;
    const filtered = days
      .filter((_, idx) => idx !== selectedDayIndex)
      .map((d, idx) => ({ ...d, dayIndex: idx }));
    setDays(filtered);
    setSelectedDayIndex(Math.max(0, selectedDayIndex - 1));
  };

  const handleAddExercises = (ids: string[]) => {
    updateActiveDay((d) => {
      const added: PlanExerciseItem[] = ids
        .map((id) => exerciseById.get(id))
        .filter((e): e is Exercise => Boolean(e))
        .map((ex) => ({
          exerciseId: ex.id,
          targetSets: ex.defaultSets,
          targetReps: ex.defaultReps,
          targetWeightKg: ex.defaultWeightKg,
          targetDurationSec: ex.defaultDurationSec,
        }));
      return {
        ...d,
        isRestDay: false,
        exercises: [...d.exercises, ...added],
      };
    });
  };

  const handleSave = () => {
    if (!name.trim()) {
      setError('请先给计划起个名字');
      return;
    }
    onSave({
      name: name.trim(),
      description: description.trim() || '自定义专属健身计划',
      mode,
      days: days.map((d, idx) => ({ ...d, dayIndex: idx })),
    });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <ResponsiveModalSheet>
        <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={COLORS.ink} />
          </Pressable>
          <Text style={styles.title}>{editingPlan ? '编辑健身计划' : '创建新健身计划'}</Text>
          <Pressable onPress={handleSave} style={styles.saveBtn}>
            <Text style={styles.saveBtnText}>保存</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>计划名称 *</Text>
          <TextInput
            style={styles.input}
            placeholder="例如：我的 4 分化增肌计划"
            placeholderTextColor={COLORS.inkMuted}
            value={name}
            onChangeText={(t) => {
              setName(t);
              setError('');
            }}
          />

          <Text style={styles.label}>计划简介</Text>
          <TextInput
            style={styles.input}
            placeholder="简短记录目标或安排思路"
            placeholderTextColor={COLORS.inkMuted}
            value={description}
            onChangeText={setDescription}
          />

          <Text style={styles.label}>排期模式</Text>
          <View style={styles.modeRow}>
            <Pressable
              onPress={() => handleModeSwitch('weekly')}
              style={[styles.modeBtn, mode === 'weekly' && styles.modeBtnActive]}
            >
              <Text style={[styles.modeBtnText, mode === 'weekly' && styles.modeBtnTextActive]}>
                📅 按周循环（周一～周日）
              </Text>
            </Pressable>
            <Pressable
              onPress={() => handleModeSwitch('cycle')}
              style={[styles.modeBtn, mode === 'cycle' && styles.modeBtnActive]}
            >
              <Text style={[styles.modeBtnText, mode === 'cycle' && styles.modeBtnTextActive]}>
                🔁 按天循环（Day 1~N）
              </Text>
            </Pressable>
          </View>

          {/* Day Selector Tabs */}
          <Text style={styles.label}>编排每日训练内容</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dayTabsRow}
          >
            {days.map((d, idx) => {
              const active = idx === selectedDayIndex;
              const label = mode === 'weekly' ? WEEKDAY_LABELS[idx] : `Day ${idx + 1}`;
              return (
                <Pressable
                  key={d.id}
                  onPress={() => setSelectedDayIndex(idx)}
                  style={[styles.dayTab, active && styles.dayTabActive]}
                >
                  <Text style={[styles.dayTabText, active && styles.dayTabTextActive]}>
                    {label}
                  </Text>
                  <Text style={[styles.dayTabSub, active && { color: COLORS.primaryDark }]}>
                    {d.isRestDay ? '休' : `${d.exercises.length}项`}
                  </Text>
                </Pressable>
              );
            })}
            {mode === 'cycle' && (
              <Pressable onPress={handleAddCycleDay} style={styles.addDayTab}>
                <Ionicons name="add" size={18} color={COLORS.primaryDark} />
                <Text style={styles.addDayText}>加一天</Text>
              </Pressable>
            )}
          </ScrollView>

          {/* Selected Day Editor Card */}
          {activeDay && (
            <View style={styles.dayEditorCard}>
              <View style={styles.dayEditorTop}>
                <Text style={styles.dayEditorHeading}>
                  {mode === 'weekly'
                    ? `${WEEKDAY_LABELS[selectedDayIndex]} 安排`
                    : `Day ${selectedDayIndex + 1} 安排`}
                </Text>
                <View style={styles.restToggleRow}>
                  <Text style={styles.restLabel}>设为休息日</Text>
                  <Switch
                    value={activeDay.isRestDay}
                    onValueChange={(val) =>
                      updateActiveDay((d) => ({
                        ...d,
                        isRestDay: val,
                        title: val ? '休息恢复日' : d.title === '休息恢复日' ? '力量训练日' : d.title,
                      }))
                    }
                    trackColor={{ false: COLORS.border, true: COLORS.primaryBorder }}
                    thumbColor={activeDay.isRestDay ? COLORS.primary : '#F8FAFC'}
                  />
                </View>
              </View>

              <TextInput
                style={styles.dayTitleInput}
                placeholder="今日训练主题（如：胸肌 + 三头日）"
                placeholderTextColor={COLORS.inkMuted}
                value={activeDay.title}
                onChangeText={(t) => updateActiveDay((d) => ({ ...d, title: t }))}
              />

              {!activeDay.isRestDay && (
                <>
                  {activeDay.exercises.length === 0 ? (
                    <Text style={styles.emptyDayHint}>当天还没有动作，点击下方按钮从动作库挑选。</Text>
                  ) : (
                    activeDay.exercises.map((item, idx) => {
                      const ex = exerciseById.get(item.exerciseId);
                      if (!ex) return null;
                      const cat = CATEGORY_MAP[ex.category];
                      const isDuration = ex.metricType === 'duration';
                      return (
                        <View key={`${item.exerciseId}_${idx}`} style={styles.planExRow}>
                          <View style={{ flex: 1 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 6 }}>
                              <Ionicons name={cat.iconName} size={13} color={cat.darkColor} />
                              <Text style={[styles.planExName, { marginBottom: 0 }]}>{ex.name}</Text>
                            </View>
                            <View style={styles.miniInputsRow}>
                              <Text style={styles.miniLabel}>组数</Text>
                              <TextInput
                                style={styles.miniInput}
                                keyboardType="numeric"
                                value={String(item.targetSets)}
                                onChangeText={(t) => {
                                  const v = Math.max(1, parseInt(t, 10) || 1);
                                  updateActiveDay((d) => ({
                                    ...d,
                                    exercises: d.exercises.map((e, i) =>
                                      i === idx ? { ...e, targetSets: v } : e
                                    ),
                                  }));
                                }}
                              />
                              {isDuration ? (
                                <>
                                  <Text style={styles.miniLabel}>秒</Text>
                                  <TextInput
                                    style={[styles.miniInput, { width: 58 }]}
                                    keyboardType="numeric"
                                    value={String(item.targetDurationSec ?? 60)}
                                    onChangeText={(t) => {
                                      const v = Math.max(10, parseInt(t, 10) || 60);
                                      updateActiveDay((d) => ({
                                        ...d,
                                        exercises: d.exercises.map((e, i) =>
                                          i === idx ? { ...e, targetDurationSec: v } : e
                                        ),
                                      }));
                                    }}
                                  />
                                </>
                              ) : (
                                <>
                                  <Text style={styles.miniLabel}>次</Text>
                                  <TextInput
                                    style={styles.miniInput}
                                    keyboardType="numeric"
                                    value={String(item.targetReps ?? 12)}
                                    onChangeText={(t) => {
                                      const v = Math.max(1, parseInt(t, 10) || 10);
                                      updateActiveDay((d) => ({
                                        ...d,
                                        exercises: d.exercises.map((e, i) =>
                                          i === idx ? { ...e, targetReps: v } : e
                                        ),
                                      }));
                                    }}
                                  />
                                  <Text style={styles.miniLabel}>kg</Text>
                                  <TextInput
                                    style={styles.miniInput}
                                    keyboardType="decimal-pad"
                                    value={String(item.targetWeightKg ?? 0)}
                                    onChangeText={(t) => {
                                      const v = Math.max(0, parseFloat(t) || 0);
                                      updateActiveDay((d) => ({
                                        ...d,
                                        exercises: d.exercises.map((e, i) =>
                                          i === idx ? { ...e, targetWeightKg: v } : e
                                        ),
                                      }));
                                    }}
                                  />
                                </>
                              )}
                            </View>
                          </View>

                          <Pressable
                            onPress={() =>
                              updateActiveDay((d) => ({
                                ...d,
                                exercises: d.exercises.filter((_, i) => i !== idx),
                              }))
                            }
                            style={styles.delExBtn}
                          >
                            <Ionicons name="trash-outline" size={17} color={COLORS.danger} />
                          </Pressable>
                        </View>
                      );
                    })
                  )}

                  <Pressable onPress={() => setPickerOpen(true)} style={styles.addExBtn}>
                    <Ionicons name="add-circle" size={18} color={COLORS.primary} />
                    <Text style={styles.addExBtnText}>为当天添加动作</Text>
                  </Pressable>
                </>
              )}

              {mode === 'cycle' && days.length > 1 && (
                <Pressable onPress={handleRemoveCycleDay} style={styles.removeDayBtn}>
                  <Text style={styles.removeDayText}>删除这一天</Text>
                </Pressable>
              )}
            </View>
          )}
        </ScrollView>

        <ExercisePickerModal
          visible={pickerOpen}
          exercises={exercises}
          title="为计划日添加动作"
          confirmLabel="添加到当天"
          onConfirm={handleAddExercises}
          onClose={() => setPickerOpen(false)}
        />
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
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.ink,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },
  saveBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  errorBox: {
    backgroundColor: COLORS.dangerSoft,
    padding: 10,
    borderRadius: 12,
    marginBottom: 10,
  },
  errorText: {
    color: COLORS.danger,
    fontWeight: '700',
    fontSize: 13,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.ink,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modeBtn: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingVertical: 11,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  modeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  modeBtnTextActive: {
    color: COLORS.primaryDark,
  },
  dayTabsRow: {
    gap: 8,
    paddingVertical: 4,
  },
  dayTab: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 13,
    paddingVertical: 8,
    alignItems: 'center',
    minWidth: 62,
  },
  dayTabActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  dayTabText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.ink,
  },
  dayTabTextActive: {
    color: COLORS.primaryDark,
  },
  dayTabSub: {
    fontSize: 11,
    color: COLORS.inkMuted,
    marginTop: 2,
    fontWeight: '600',
  },
  addDayTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: COLORS.primarySoft,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.primaryBorder,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  addDayText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  dayEditorCard: {
    ...SHADOW_CARD,
    marginTop: 12,
    padding: 14,
  },
  dayEditorTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  dayEditorHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  restToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  restLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  dayTitleInput: {
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 12,
  },
  emptyDayHint: {
    fontSize: 13,
    color: COLORS.inkMuted,
    textAlign: 'center',
    paddingVertical: 14,
  },
  planExRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  planExName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 6,
  },
  miniInputsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  miniLabel: {
    fontSize: 11,
    color: COLORS.inkSecondary,
    fontWeight: '600',
  },
  miniInput: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 3,
    width: 44,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
  },
  delExBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addExBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primarySoft,
    borderRadius: 12,
    paddingVertical: 11,
    marginTop: 4,
    borderWidth: 1.5,
    borderColor: COLORS.primaryBorder,
  },
  addExBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  removeDayBtn: {
    alignSelf: 'center',
    marginTop: 12,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  removeDayText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.danger,
  },
});
