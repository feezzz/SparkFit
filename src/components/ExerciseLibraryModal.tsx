import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { formatDurationLabel } from '../domain/dateUtils';
import { CATEGORY_LIST, CATEGORY_MAP, COLORS } from '../theme/tokens';
import type { Exercise, ExerciseCategory } from '../types/fitness';
import { ExerciseEditorModal } from './ExerciseEditorModal';
import { ResponsiveModalSheet } from './ResponsiveShell';

interface ExerciseLibraryModalProps {
  visible: boolean;
  exercises: Exercise[];
  onCreateExercise: (input: Omit<Exercise, 'id' | 'isPreset' | 'createdAt'>) => void;
  onUpdateExercise: (
    exerciseId: string,
    patch: Partial<Omit<Exercise, 'id' | 'isPreset' | 'createdAt'>>
  ) => void;
  onDeleteExercise: (exerciseId: string) => void;
  onClose: () => void;
}

export function ExerciseLibraryModal({
  visible,
  exercises,
  onCreateExercise,
  onUpdateExercise,
  onDeleteExercise,
  onClose,
}: ExerciseLibraryModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<ExerciseCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (selectedCategory !== 'all' && ex.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        (ex.equipment ?? '').toLowerCase().includes(q) ||
        CATEGORY_MAP[ex.category].label.includes(q)
      );
    });
  }, [exercises, selectedCategory, query]);

  const handleDelete = (ex: Exercise) => {
    if (Platform.OS === 'web') {
      onDeleteExercise(ex.id);
      return;
    }
    Alert.alert('删除动作', `确定要删除自定义动作「${ex.name}」吗？历史打卡记录不受影响。`, [
      { text: '取消', style: 'cancel' },
      { text: '删除', style: 'destructive', onPress: () => onDeleteExercise(ex.id) },
    ]);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <ResponsiveModalSheet>
        <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={COLORS.ink} />
          </Pressable>
          <Text style={styles.title}>动作库管理（{exercises.length}）</Text>
          <Pressable
            onPress={() => {
              setEditingExercise(null);
              setEditorOpen(true);
            }}
            style={styles.addBtn}
          >
            <Ionicons name="add" size={16} color={COLORS.white} />
            <Text style={styles.addBtnText}>新增</Text>
          </Pressable>
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={COLORS.inkMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="搜索动作名称、部位或器材"
            placeholderTextColor={COLORS.inkMuted}
            value={query}
            onChangeText={setQuery}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.inkMuted} />
            </Pressable>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
          style={styles.chipsScroll}
        >
          <Pressable
            onPress={() => setSelectedCategory('all')}
            style={[styles.chip, selectedCategory === 'all' && styles.chipActive]}
          >
            <Text style={[styles.chipText, selectedCategory === 'all' && styles.chipTextActive]}>
              全部
            </Text>
          </Pressable>
          {CATEGORY_LIST.map((cat) => {
            const active = selectedCategory === cat.key;
            return (
              <Pressable
                key={cat.key}
                onPress={() => setSelectedCategory(cat.key)}
                style={[
                  styles.chip,
                  active && { backgroundColor: cat.softBg, borderColor: cat.color },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Ionicons
                    name={cat.iconName}
                    size={13}
                    color={active ? cat.darkColor : COLORS.inkSecondary}
                  />
                  <Text style={[styles.chipText, active && { color: cat.darkColor }]}>
                    {cat.label}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView contentContainerStyle={styles.listContent}>
          {filtered.map((ex) => {
            const cat = CATEGORY_MAP[ex.category];
            const summary =
              ex.metricType === 'duration'
                ? `${ex.defaultSets}组 × ${formatDurationLabel(ex.defaultDurationSec ?? 60)}`
                : `${ex.defaultSets}组 × ${ex.defaultReps ?? 12}次${
                    ex.defaultWeightKg ? ` · ${ex.defaultWeightKg}kg` : ' · 自重'
                  }`;

            return (
              <View key={ex.id} style={styles.itemCard}>
                <View style={[styles.catBadge, { backgroundColor: cat.softBg }]}>
                  <Ionicons name={cat.iconName} size={18} color={cat.darkColor} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.nameRow}>
                    <Text style={styles.itemName}>{ex.name}</Text>
                    <View
                      style={[
                        styles.originPill,
                        ex.isPreset ? styles.presetPill : styles.customPill,
                      ]}
                    >
                      <Text
                        style={[
                          styles.originText,
                          ex.isPreset ? styles.presetText : styles.customText,
                        ]}
                      >
                        {ex.isPreset ? '内置' : '自定义'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.itemSub}>
                    {cat.label}
                    {ex.equipment ? ` · ${ex.equipment}` : ''} · {summary}
                  </Text>
                </View>

                <View style={styles.actionGroup}>
                  <Pressable
                    onPress={() => {
                      setEditingExercise(ex);
                      setEditorOpen(true);
                    }}
                    style={styles.iconBtn}
                  >
                    <Ionicons name="create-outline" size={18} color={COLORS.inkSecondary} />
                  </Pressable>
                  {!ex.isPreset && (
                    <Pressable
                      onPress={() => handleDelete(ex)}
                      style={[styles.iconBtn, { backgroundColor: COLORS.dangerSoft }]}
                    >
                      <Ionicons name="trash-outline" size={17} color={COLORS.danger} />
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>

        <ExerciseEditorModal
          visible={editorOpen}
          editingExercise={editingExercise}
          onSave={(payload) => {
            if (editingExercise) {
              onUpdateExercise(editingExercise.id, payload);
            } else {
              onCreateExercise(payload);
            }
          }}
          onClose={() => setEditorOpen(false)}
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  addBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.ink,
  },
  chipsScroll: {
    flexGrow: 0,
    flexShrink: 0,
    height: 52,
    minHeight: 52,
    marginTop: 10,
  },
  chipsRow: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    gap: 8,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  chipTextActive: {
    color: COLORS.white,
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 10,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  catBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catEmoji: {
    fontSize: 18,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  originPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  presetPill: {
    backgroundColor: COLORS.bg,
  },
  customPill: {
    backgroundColor: COLORS.purpleSoft,
  },
  originText: {
    fontSize: 10,
    fontWeight: '700',
  },
  presetText: {
    color: COLORS.inkMuted,
  },
  customText: {
    color: COLORS.purple,
  },
  itemSub: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    marginTop: 3,
  },
  actionGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
