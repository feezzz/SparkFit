import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { formatDurationLabel } from '../domain/dateUtils';
import { CATEGORY_LIST, CATEGORY_MAP, COLORS, HIT_SLOP_SM } from '../theme/tokens';
import type { Exercise, ExerciseCategory } from '../types/fitness';
import { ResponsiveModalSheet } from './ResponsiveShell';

interface ExercisePickerModalProps {
  visible: boolean;
  exercises: Exercise[];
  favoriteIds?: string[];
  recentExercises?: Exercise[];
  onToggleFavorite?: (exerciseId: string) => void;
  title?: string;
  subtitle?: string;
  confirmLabel?: string;
  onConfirm: (selectedIds: string[]) => void;
  onClose: () => void;
  onCreateNewExercise?: () => void;
}

export function ExercisePickerModal({
  visible,
  exercises,
  favoriteIds = [],
  recentExercises = [],
  onToggleFavorite,
  title = '选择训练动作',
  subtitle,
  confirmLabel = '加入训练',
  onConfirm,
  onClose,
  onCreateNewExercise,
}: ExercisePickerModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<ExerciseCategory | 'all' | 'favorites'>('all');
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const favoriteExercises = useMemo(
    () =>
      favoriteIds
        .map((id) => exercises.find((e) => e.id === id))
        .filter((e): e is Exercise => Boolean(e)),
    [favoriteIds, exercises]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (selectedCategory === 'favorites' && !favoriteSet.has(ex.id)) return false;
      if (selectedCategory !== 'all' && selectedCategory !== 'favorites' && ex.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        (ex.equipment ?? '').toLowerCase().includes(q) ||
        CATEGORY_MAP[ex.category].label.includes(q)
      );
    });
  }, [exercises, selectedCategory, favoriteSet, query]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirm = () => {
    onConfirm(selectedIds);
    setSelectedIds([]);
    setQuery('');
    onClose();
  };

  const handleClose = () => {
    setSelectedIds([]);
    setQuery('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <ResponsiveModalSheet>
        <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={handleClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={COLORS.ink} />
          </Pressable>
          <Text style={styles.title}>{title}</Text>
          {onCreateNewExercise ? (
            <Pressable
              onPress={() => {
                handleClose();
                onCreateNewExercise();
              }}
              style={styles.createShortcut}
            >
              <Ionicons name="add" size={16} color={COLORS.primaryDark} />
              <Text style={styles.createShortcutText}>新动作</Text>
            </Pressable>
          ) : (
            <View style={{ width: 52 }} />
          )}
        </View>

        {/* Optional Context Subtitle Banner */}
        {subtitle ? (
          <View style={styles.subtitleBanner}>
            <Ionicons name="checkmark-circle" size={15} color={COLORS.duoGreenDark} />
            <Text style={styles.subtitleText}>{subtitle}</Text>
          </View>
        ) : null}

        {/* Search Input */}
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={COLORS.inkMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="搜索动作名称、部位或器材（如：卧推、哑铃）"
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

        {/* Category Filter Chips */}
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
              全部 ({exercises.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSelectedCategory('favorites')}
            style={[
              styles.chip,
              selectedCategory === 'favorites' && styles.chipFavActive,
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons
                name="star"
                size={13}
                color={selectedCategory === 'favorites' ? COLORS.goldDark : COLORS.gold}
              />
              <Text
                style={[
                  styles.chipText,
                  selectedCategory === 'favorites' && { color: COLORS.goldDark },
                ]}
              >
                收藏 ({favoriteExercises.length})
              </Text>
            </View>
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

        {/* Exercise List */}
        <ScrollView contentContainerStyle={styles.listContent}>
          {/* Quick Pick Strips: Favorites + Recently Practiced (avoid scrolling) */}
          {query.trim().length === 0 && selectedCategory === 'all' && (favoriteExercises.length > 0 || recentExercises.length > 0) && (
            <View style={styles.quickSection}>
              {favoriteExercises.length > 0 && (
                <View style={styles.quickBlock}>
                  <View style={styles.quickHeader}>
                    <Ionicons name="star" size={13} color={COLORS.goldDark} />
                    <Text style={styles.quickTitle}>我的收藏</Text>
                  </View>
                  <View style={styles.quickChipsWrap}>
                    {favoriteExercises.slice(0, 8).map((ex) => {
                      const picked = selectedIds.includes(ex.id);
                      return (
                        <Pressable
                          key={`fav_${ex.id}`}
                          onPress={() => toggleSelect(ex.id)}
                          style={({ pressed }) => [
                            styles.quickChip,
                            picked && styles.quickChipPicked,
                            pressed && { opacity: 0.78 },
                          ]}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: picked }}
                        >
                          {picked && <Ionicons name="checkmark" size={12} color={COLORS.white} />}
                          <Text
                            style={[styles.quickChipText, picked && styles.quickChipTextPicked]}
                            numberOfLines={1}
                          >
                            {ex.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}

              {recentExercises.length > 0 && (
                <View style={styles.quickBlock}>
                  <View style={styles.quickHeader}>
                    <Ionicons name="flame" size={13} color={COLORS.primaryDark} />
                    <Text style={styles.quickTitle}>最近常练</Text>
                  </View>
                  <View style={styles.quickChipsWrap}>
                    {recentExercises.slice(0, 8).map((ex) => {
                      const picked = selectedIds.includes(ex.id);
                      return (
                        <Pressable
                          key={`rec_${ex.id}`}
                          onPress={() => toggleSelect(ex.id)}
                          style={({ pressed }) => [
                            styles.quickChip,
                            picked && styles.quickChipPicked,
                            pressed && { opacity: 0.78 },
                          ]}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: picked }}
                        >
                          {picked && <Ionicons name="checkmark" size={12} color={COLORS.white} />}
                          <Text
                            style={[styles.quickChipText, picked && styles.quickChipTextPicked]}
                            numberOfLines={1}
                          >
                            {ex.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}
            </View>
          )}

          {filtered.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                {selectedCategory === 'favorites'
                  ? '还没有收藏动作，点击动作右侧的星标即可收藏置顶。'
                  : '没有找到匹配的动作，试试换个关键词或新增自定义动作。'}
              </Text>
            </View>
          ) : (
            filtered.map((ex) => {
              const cat = CATEGORY_MAP[ex.category];
              const isSelected = selectedIds.includes(ex.id);
              const isFav = favoriteSet.has(ex.id);
              const metaSummary =
                ex.metricType === 'duration'
                  ? `${ex.defaultSets}组 × ${formatDurationLabel(ex.defaultDurationSec ?? 60)}`
                  : `${ex.defaultSets}组 × ${ex.defaultReps ?? 12}次${
                      ex.defaultWeightKg ? ` · ${ex.defaultWeightKg}kg` : ' · 自重'
                    }`;

              return (
                <View
                  key={ex.id}
                  style={[styles.itemRow, isSelected && styles.itemRowSelected]}
                >
                  <Pressable
                    onPress={() => toggleSelect(ex.id)}
                    style={({ pressed }) => [styles.itemMainPress, pressed && { opacity: 0.78 }]}
                    accessibilityRole="checkbox"
                    accessibilityLabel={ex.name}
                    accessibilityState={{ checked: isSelected }}
                  >
                    <View style={[styles.catBadge, { backgroundColor: cat.softBg }]}>
                      <Ionicons name={cat.iconName} size={18} color={cat.darkColor} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.itemTitleRow}>
                        <Text style={styles.itemName}>{ex.name}</Text>
                        {!ex.isPreset && (
                          <View style={styles.customTag}>
                            <Text style={styles.customTagText}>自定义</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.itemSub}>
                        {cat.label}
                        {ex.equipment ? ` · ${ex.equipment}` : ''} · {metaSummary}
                      </Text>
                    </View>
                  </Pressable>

                  {onToggleFavorite && (
                    <Pressable
                      onPress={() => onToggleFavorite(ex.id)}
                      style={({ pressed }) => [styles.starBtn, pressed && { opacity: 0.72 }]}
                      hitSlop={HIT_SLOP_SM}
                      accessibilityRole="button"
                      accessibilityLabel={isFav ? `取消收藏${ex.name}` : `收藏${ex.name}`}
                    >
                      <Ionicons
                        name={isFav ? 'star' : 'star-outline'}
                        size={19}
                        color={isFav ? COLORS.gold : COLORS.inkMuted}
                      />
                    </Pressable>
                  )}

                  <Pressable
                    onPress={() => toggleSelect(ex.id)}
                    hitSlop={HIT_SLOP_SM}
                    style={[styles.radio, isSelected && styles.radioSelected]}
                    accessibilityRole="checkbox"
                    accessibilityLabel={`选择${ex.name}`}
                    accessibilityState={{ checked: isSelected }}
                  >
                    {isSelected && <Ionicons name="checkmark" size={16} color={COLORS.white} />}
                  </Pressable>
                </View>
              );
            })
          )}
        </ScrollView>

        {/* Bottom Confirm Bar */}
        <View style={styles.bottomBar}>
          <Pressable
            disabled={selectedIds.length === 0}
            onPress={handleConfirm}
            style={[
              styles.confirmBtn,
              selectedIds.length === 0 && styles.confirmBtnDisabled,
            ]}
          >
            <Text style={styles.confirmBtnText}>
              {selectedIds.length > 0
                ? `${confirmLabel}（已选 ${selectedIds.length} 个动作）`
                : '请先勾选动作'}
            </Text>
          </Pressable>
        </View>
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
  createShortcut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  createShortcutText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  subtitleBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginHorizontal: 16,
    marginTop: 10,
    backgroundColor: COLORS.duoGreenSoft,
    borderWidth: 1,
    borderColor: COLORS.duoGreenBorder,
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  subtitleText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.duoGreenDark,
    lineHeight: 17,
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
  chipFavActive: {
    backgroundColor: COLORS.goldSoft,
    borderColor: COLORS.gold,
  },
  quickSection: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 12,
    gap: 10,
    marginBottom: 4,
  },
  quickBlock: {
    gap: 7,
  },
  quickHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  quickTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  quickChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.bg,
    borderWidth: 1.2,
    borderColor: COLORS.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    maxWidth: 160,
  },
  quickChipPicked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  quickChipTextPicked: {
    color: COLORS.white,
  },
  starBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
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
    paddingBottom: 28,
    gap: 10,
  },
  emptyBox: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.inkMuted,
    textAlign: 'center',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  itemMainPress: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: 0,
  },
  itemRowSelected: {
    borderColor: COLORS.primary,
    backgroundColor: '#FFF9F5',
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
  itemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
  },
  customTag: {
    backgroundColor: COLORS.purpleSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  customTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.purple,
  },
  itemSub: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    marginTop: 3,
  },
  radio: {
    width: 26,
    height: 26,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },
  bottomBar: {
    padding: 16,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  confirmBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 4,
    borderBottomColor: COLORS.primaryDark,
  },
  confirmBtnDisabled: {
    backgroundColor: '#CBD5E1',
    borderBottomColor: '#94A3B8',
  },
  confirmBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
});
