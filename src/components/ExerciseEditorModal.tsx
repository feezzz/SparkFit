import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CATEGORY_LIST, COLORS } from '../theme/tokens';
import type { Exercise, ExerciseCategory, ExerciseMetricType } from '../types/fitness';
import { ResponsiveModalSheet } from './ResponsiveShell';

interface ExerciseEditorModalProps {
  visible: boolean;
  editingExercise?: Exercise | null;
  onSave: (payload: Omit<Exercise, 'id' | 'isPreset' | 'createdAt'>) => void;
  onClose: () => void;
}

export function ExerciseEditorModal({
  visible,
  editingExercise,
  onSave,
  onClose,
}: ExerciseEditorModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ExerciseCategory>('chest');
  const [metricType, setMetricType] = useState<ExerciseMetricType>('strength');
  const [defaultSets, setDefaultSets] = useState('4');
  const [defaultReps, setDefaultReps] = useState('12');
  const [defaultWeightKg, setDefaultWeightKg] = useState('20');
  const [defaultDurationMin, setDefaultDurationMin] = useState('5');
  const [equipment, setEquipment] = useState('');
  const [tips, setTips] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    if (editingExercise) {
      setName(editingExercise.name);
      setCategory(editingExercise.category);
      setMetricType(editingExercise.metricType);
      setDefaultSets(String(editingExercise.defaultSets));
      setDefaultReps(String(editingExercise.defaultReps ?? 12));
      setDefaultWeightKg(String(editingExercise.defaultWeightKg ?? 0));
      setDefaultDurationMin(String(Math.max(1, Math.round((editingExercise.defaultDurationSec ?? 60) / 60))));
      setEquipment(editingExercise.equipment ?? '');
      setTips(editingExercise.tips ?? '');
    } else {
      setName('');
      setCategory('chest');
      setMetricType('strength');
      setDefaultSets('4');
      setDefaultReps('12');
      setDefaultWeightKg('20');
      setDefaultDurationMin('5');
      setEquipment('');
      setTips('');
    }
    setError('');
  }, [visible, editingExercise]);

  const handleSave = () => {
    if (!name.trim()) {
      setError('请输入动作名称');
      return;
    }
    const sets = Math.max(1, parseInt(defaultSets, 10) || 3);
    if (metricType === 'duration') {
      const mins = Math.max(1, parseFloat(defaultDurationMin) || 1);
      onSave({
        name: name.trim(),
        category,
        metricType,
        defaultSets: sets,
        defaultDurationSec: Math.round(mins * 60),
        equipment: equipment.trim() || undefined,
        tips: tips.trim() || undefined,
      });
    } else {
      const reps = Math.max(1, parseInt(defaultReps, 10) || 10);
      const weight = Math.max(0, parseFloat(defaultWeightKg) || 0);
      onSave({
        name: name.trim(),
        category,
        metricType,
        defaultSets: sets,
        defaultReps: reps,
        defaultWeightKg: weight,
        equipment: equipment.trim() || undefined,
        tips: tips.trim() || undefined,
      });
    }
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
          <Text style={styles.title}>{editingExercise ? '编辑动作' : '新增自定义动作'}</Text>
          <Pressable onPress={handleSave} style={styles.saveHeaderBtn}>
            <Text style={styles.saveHeaderText}>保存</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>动作名称 *</Text>
          <TextInput
            style={styles.input}
            placeholder="例如：史密斯机深蹲、战绳甩动"
            placeholderTextColor={COLORS.inkMuted}
            value={name}
            onChangeText={(t) => {
              setName(t);
              setError('');
            }}
          />

          <Text style={styles.label}>所属部位 / 分类</Text>
          <View style={styles.categoryGrid}>
            {CATEGORY_LIST.map((cat) => {
              const active = category === cat.key;
              return (
                <Pressable
                  key={cat.key}
                  onPress={() => {
                    setCategory(cat.key);
                    if (cat.key === 'cardio' || cat.key === 'stretch') {
                      setMetricType('duration');
                    }
                  }}
                  style={[
                    styles.catChip,
                    active && { backgroundColor: cat.softBg, borderColor: cat.color },
                  ]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Ionicons
                      name={cat.iconName}
                      size={13}
                      color={active ? cat.darkColor : COLORS.inkSecondary}
                    />
                    <Text style={[styles.catChipText, active && { color: cat.darkColor }]}>
                      {cat.label}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>记录方式</Text>
          <View style={styles.segmentRow}>
            <Pressable
              onPress={() => setMetricType('strength')}
              style={[styles.segmentBtn, metricType === 'strength' && styles.segmentBtnActive]}
            >
              <Text style={[styles.segmentText, metricType === 'strength' && styles.segmentTextActive]}>
                💪 力量（重量 × 次数）
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setMetricType('duration')}
              style={[styles.segmentBtn, metricType === 'duration' && styles.segmentBtnActive]}
            >
              <Text style={[styles.segmentText, metricType === 'duration' && styles.segmentTextActive]}>
                ⏱️ 时长（有氧 / 拉伸）
              </Text>
            </Pressable>
          </View>

          <View style={styles.numRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>默认组数</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={defaultSets}
                onChangeText={setDefaultSets}
              />
            </View>
            {metricType === 'strength' ? (
              <>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>默认重量 (kg)</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="decimal-pad"
                    value={defaultWeightKg}
                    onChangeText={setDefaultWeightKg}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>默认次数</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={defaultReps}
                    onChangeText={setDefaultReps}
                  />
                </View>
              </>
            ) : (
              <View style={{ flex: 2 }}>
                <Text style={styles.label}>每组时长（分钟）</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="decimal-pad"
                  value={defaultDurationMin}
                  onChangeText={setDefaultDurationMin}
                />
              </View>
            )}
          </View>

          <Text style={styles.label}>器材（可选）</Text>
          <TextInput
            style={styles.input}
            placeholder="例如：哑铃 / 杠铃 / 器械 / 自重"
            placeholderTextColor={COLORS.inkMuted}
            value={equipment}
            onChangeText={setEquipment}
          />

          <Text style={styles.label}>动作要点提示（可选）</Text>
          <TextInput
            style={[styles.input, { minHeight: 76, textAlignVertical: 'top' }]}
            placeholder="写一句提醒自己的发力要点..."
            placeholderTextColor={COLORS.inkMuted}
            multiline
            value={tips}
            onChangeText={setTips}
          />

          <Pressable onPress={handleSave} style={styles.saveFullBtn}>
            <Text style={styles.saveFullText}>保存动作</Text>
          </Pressable>
        </ScrollView>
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
  saveHeaderBtn: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },
  saveHeaderText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  content: {
    padding: 16,
    paddingBottom: 36,
  },
  errorBox: {
    backgroundColor: COLORS.dangerSoft,
    padding: 10,
    borderRadius: 12,
    marginBottom: 12,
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
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.ink,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  catChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 10,
  },
  segmentBtn: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingVertical: 11,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  segmentTextActive: {
    color: COLORS.primaryDark,
  },
  numRow: {
    flexDirection: 'row',
    gap: 10,
  },
  saveFullBtn: {
    marginTop: 24,
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 4,
    borderBottomColor: COLORS.primaryDark,
  },
  saveFullText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
  },
});
