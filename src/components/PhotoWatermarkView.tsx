import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { COLORS, TABULAR_NUMS } from '../theme/tokens';

interface PhotoWatermarkViewProps {
  uri?: string;
  date: string;
  workoutTitle: string;
  practicedCount: number;
  completedSets: number;
  streak?: number;
  showWatermark: boolean;
  aspectRatio?: number;
  compact?: boolean;
}

export function PhotoWatermarkView({
  uri,
  date,
  workoutTitle,
  practicedCount,
  completedSets,
  streak = 0,
  showWatermark,
  aspectRatio = 4 / 3,
  compact = false,
}: PhotoWatermarkViewProps) {
  const formattedDate = date.replace(/-/g, '.');

  return (
    <View style={[styles.frame, { aspectRatio }]}>
      {uri ? (
        <Image source={{ uri }} style={styles.image} resizeMode="cover" />
      ) : (
        <View style={styles.placeholder}>
          <Ionicons name="image-outline" size={compact ? 22 : 32} color="#94A3B8" />
          {!compact && <Text style={styles.placeholderText}>本地照片未找到（可能来自纯数据备份）</Text>}
        </View>
      )}

      {showWatermark && uri && (
        <View style={[styles.watermarkBar, compact && styles.watermarkBarCompact]}>
          <View style={styles.wmLeft}>
            <View style={styles.wmBrandRow}>
              <Ionicons name="flame" size={compact ? 11 : 13} color={COLORS.primary} />
              <Text style={[styles.wmBrand, compact && styles.wmBrandCompact]}>
                SPARKFIT · {formattedDate}
              </Text>
            </View>
            {!compact && (
              <Text style={styles.wmSub} numberOfLines={1}>
                {workoutTitle} · 已练 {practicedCount} 项 / {completedSets} 组
              </Text>
            )}
          </View>

          {streak > 0 && (
            <View style={[styles.streakPill, compact && styles.streakPillCompact]}>
              <Ionicons name="flame" size={compact ? 10 : 12} color={COLORS.obsidian} />
              <Text style={[styles.streakText, TABULAR_NUMS, compact && styles.streakTextCompact]}>
                {streak}天
              </Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: COLORS.obsidian,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 12,
  },
  placeholderText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
    textAlign: 'center',
  },
  watermarkBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  watermarkBarCompact: {
    paddingHorizontal: 7,
    paddingVertical: 5,
  },
  wmLeft: {
    flex: 1,
    minWidth: 0,
  },
  wmBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  wmBrand: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
    letterSpacing: 0.4,
  },
  wmBrandCompact: {
    fontSize: 9,
  },
  wmSub: {
    fontSize: 11,
    fontWeight: '500',
    color: '#CBD5E1',
    marginTop: 2,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  streakPillCompact: {
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  streakText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.obsidian,
  },
  streakTextCompact: {
    fontSize: 9,
  },
});
