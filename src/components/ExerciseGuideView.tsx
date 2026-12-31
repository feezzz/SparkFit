import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { MUSCLE_GROUP_META } from '../data/exerciseGuides';
import { getExerciseGuide, searchExerciseGuides } from '../domain/exerciseGuides';
import {
  CATEGORY_LIST,
  CATEGORY_MAP,
  COLORS,
  DUO_CARD,
  HIT_SLOP_SM,
  TABULAR_NUMS,
} from '../theme/tokens';
import type {
  Exercise,
  ExerciseCategory,
  ExerciseDifficulty,
  ResolvedExerciseGuide,
} from '../types/fitness';
import { ExerciseDetailModal } from './ExerciseDetailModal';

interface ExerciseGuideViewProps {
  exercises: Exercise[];
  favoriteIds: string[];
  onToggleFavorite: (exerciseId: string) => void;
  onAddPracticed: (exerciseId: string) => void;
  onCreateExercise?: () => void;
}

const DIFF_FILTERS: Array<{ value: ExerciseDifficulty | 'all'; label: string }> = [
  { value: 'all', label: '全部难度' },
  { value: 1, label: '入门' },
  { value: 2, label: '进阶' },
  { value: 3, label: '高阶' },
];

export function ExerciseGuideView({
  exercises,
  favoriteIds,
  onToggleFavorite,
  onAddPracticed,
  onCreateExercise,
}: ExerciseGuideViewProps) {
  const [category, setCategory] = useState<ExerciseCategory | 'all' | 'favorites'>('all');
  const [difficulty, setDifficulty] = useState<ExerciseDifficulty | 'all'>('all');
  const [query, setQuery] = useState('');
  const [activeGuide, setActiveGuide] = useState<ResolvedExerciseGuide | null>(null);

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const guides = useMemo(
    () =>
      searchExerciseGuides(exercises, {
        category,
        difficulty,
        query,
        favoriteIds,
      }),
    [exercises, category, difficulty, query, favoriteIds]
  );

  return (
    <View style={styles.wrap}>
      {/* Search + Custom shortcut */}
      <View style={styles.searchRow}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={17} color={COLORS.inkMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="搜动作、目标肌群或器材（如：胸大肌、卧推）"
            placeholderTextColor={COLORS.inkMuted}
            value={query}
            onChangeText={setQuery}
            accessibilityLabel="搜索动作百科"
          />
          {query.length > 0 && (
            <Pressable
              onPress={() => setQuery('')}
              hitSlop={HIT_SLOP_SM}
              accessibilityRole="button"
              accessibilityLabel="清空搜索"
            >
              <Ionicons name="close-circle" size={17} color={COLORS.inkMuted} />
            </Pressable>
          )}
        </View>

        {onCreateExercise && (
          <Pressable
            onPress={onCreateExercise}
            style={({ pressed }) => [styles.addCustomBtn, pressed && { opacity: 0.82 }]}
            accessibilityRole="button"
            accessibilityLabel="新增自定义动作"
          >
            <Ionicons name="add" size={18} color={COLORS.white} />
          </Pressable>
        )}
      </View>

      {/* Category Filter Strip */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
        style={styles.chipsScroll}
      >
        <Pressable
          onPress={() => setCategory('all')}
          style={[styles.chip, category === 'all' && styles.chipActive]}
        >
          <Text style={[styles.chipText, category === 'all' && styles.chipTextActive]}>
            全部 ({exercises.length})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setCategory('favorites')}
          style={[styles.chip, category === 'favorites' && styles.chipFavActive]}
        >
          <Ionicons
            name="star"
            size={12}
            color={category === 'favorites' ? COLORS.goldDark : COLORS.gold}
          />
          <Text
            style={[
              styles.chipText,
              category === 'favorites' && { color: COLORS.goldDark },
            ]}
          >
            收藏 ({favoriteIds.length})
          </Text>
        </Pressable>

        {CATEGORY_LIST.map((cat) => {
          const active = category === cat.key;
          return (
            <Pressable
              key={cat.key}
              onPress={() => setCategory(cat.key)}
              style={[
                styles.chip,
                active && { backgroundColor: cat.softBg, borderColor: cat.color },
              ]}
            >
              <Ionicons
                name={cat.iconName}
                size={12}
                color={active ? cat.darkColor : COLORS.inkSecondary}
              />
              <Text style={[styles.chipText, active && { color: cat.darkColor }]}>
                {cat.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Difficulty Filter Row */}
      <View style={styles.diffRow}>
        {DIFF_FILTERS.map((item) => {
          const active = difficulty === item.value;
          return (
            <Pressable
              key={String(item.value)}
              onPress={() => setDifficulty(item.value)}
              style={[styles.diffPill, active && styles.diffPillActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.diffPillText, active && styles.diffPillTextActive]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Results Header */}
      <View style={styles.resultHead}>
        <Text style={styles.resultTitle}>点击任意动作查看动效示范与肌肉高亮图</Text>
        <Text style={[styles.resultCount, TABULAR_NUMS]}>{guides.length} 项</Text>
      </View>

      {/* Guide Cards List */}
      {guides.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="book-outline" size={30} color={COLORS.inkMuted} />
          <Text style={styles.emptyTitle}>没有找到匹配的动作</Text>
          <Text style={styles.emptyDesc}>
            {category === 'favorites'
              ? '点动作卡片右上角星标即可加入收藏'
              : '换个部位、难度或关键词试试'}
          </Text>
        </View>
      ) : (
        <View style={styles.cardsList}>
          {guides.map((guide) => {
            const { exercise } = guide;
            const cat = CATEGORY_MAP[exercise.category];
            const isFav = favoriteSet.has(exercise.id);

            return (
              <View key={exercise.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Pressable
                    onPress={() => setActiveGuide(guide)}
                    style={({ pressed }) => [styles.cardTopMain, pressed && { opacity: 0.78 }]}
                    accessibilityRole="button"
                    accessibilityLabel={`查看 ${exercise.name} 动作指南`}
                  >
                    <View style={[styles.catIconBox, { backgroundColor: cat.softBg }]}>
                      <Ionicons name={cat.iconName} size={20} color={cat.darkColor} />
                    </View>

                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View style={styles.nameRow}>
                        <Text style={styles.exName} numberOfLines={1}>
                          {exercise.name}
                        </Text>
                        {exercise.equipment && (
                          <View style={styles.equipPill}>
                            <Text style={styles.equipText}>{exercise.equipment}</Text>
                          </View>
                        )}
                      </View>

                      <View style={styles.musclesRow}>
                        {guide.primaryMuscles.slice(0, 3).map((m) => (
                          <View key={m} style={styles.muscleChip}>
                            <Text style={styles.muscleChipText}>
                              {MUSCLE_GROUP_META[m]?.label ?? m}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  </Pressable>

                  <Pressable
                    onPress={() => onToggleFavorite(exercise.id)}
                    style={({ pressed }) => [styles.favBtn, pressed && { opacity: 0.7 }]}
                    hitSlop={HIT_SLOP_SM}
                    accessibilityRole="button"
                    accessibilityLabel={isFav ? `取消收藏 ${exercise.name}` : `收藏 ${exercise.name}`}
                  >
                    <Ionicons
                      name={isFav ? 'star' : 'star-outline'}
                      size={18}
                      color={isFav ? COLORS.gold : COLORS.inkMuted}
                    />
                  </Pressable>
                </View>

                <Pressable
                  onPress={() => setActiveGuide(guide)}
                  style={({ pressed }) => [styles.cardBodyPress, pressed && { opacity: 0.78 }]}
                  accessibilityRole="button"
                  accessibilityLabel={`打开 ${exercise.name} 动态示范与要领`}
                >
                  <Text style={styles.cuePreview} numberOfLines={2}>
                    {guide.setupCue}
                  </Text>

                  <View style={styles.cardFooter}>
                    <View style={styles.demoTag}>
                      <Ionicons name="play-circle-outline" size={13} color={COLORS.primaryDark} />
                      <Text style={styles.demoTagText}>动态示范 · 肌肉高亮</Text>
                    </View>
                    <View style={styles.openHint}>
                      <Text style={styles.openHintText}>查看要领</Text>
                      <Ionicons name="chevron-forward" size={13} color={COLORS.blueDark} />
                    </View>
                  </View>
                </Pressable>
              </View>
            );
          })}
        </View>
      )}

      <ExerciseDetailModal
        visible={Boolean(activeGuide)}
        guide={activeGuide}
        isFavorite={activeGuide ? favoriteSet.has(activeGuide.exercise.id) : false}
        onToggleFavorite={onToggleFavorite}
        onSelectAlternative={(alt) => setActiveGuide(getExerciseGuide(alt, exercises))}
        onAddPracticed={onAddPracticed}
        onClose={() => setActiveGuide(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 11,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.inkStrong,
  },
  addCustomBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.blueDark,
    borderBottomWidth: 3.5,
    borderBottomColor: '#075985',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsScroll: {
    flexGrow: 0,
  },
  chipsRow: {
    gap: 7,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    borderWidth: 1.2,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.obsidian,
    borderColor: COLORS.obsidian,
  },
  chipFavActive: {
    backgroundColor: COLORS.goldSoft,
    borderColor: COLORS.gold,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  chipTextActive: {
    color: COLORS.white,
  },
  diffRow: {
    flexDirection: 'row',
    gap: 6,
  },
  diffPill: {
    flex: 1,
    minHeight: 34,
    borderRadius: 10,
    backgroundColor: COLORS.white,
    borderWidth: 1.2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  diffPillActive: {
    backgroundColor: COLORS.blueSoft,
    borderColor: COLORS.blueDark,
  },
  diffPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  diffPillTextActive: {
    color: COLORS.blueDark,
  },
  resultHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  resultTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  resultCount: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  emptyCard: {
    ...DUO_CARD,
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  emptyDesc: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    textAlign: 'center',
  },
  cardsList: {
    gap: 10,
  },
  card: {
    ...DUO_CARD,
    padding: 13,
    gap: 9,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardTopMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  cardBodyPress: {
    gap: 9,
  },
  catIconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  exName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkStrong,
    flexShrink: 1,
  },
  equipPill: {
    backgroundColor: COLORS.cardSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
  },
  equipText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  musclesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 5,
  },
  muscleChip: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  muscleChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  favBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cuePreview: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.inkSecondary,
    lineHeight: 18,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardSoft,
  },
  demoTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  demoTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  openHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  openHintText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.blueDark,
  },
});
