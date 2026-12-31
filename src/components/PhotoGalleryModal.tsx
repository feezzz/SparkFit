import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatFriendlyDate } from '../domain/dateUtils';
import { COLORS, DUO_CARD, HIT_SLOP_SM, TABULAR_NUMS } from '../theme/tokens';
import type { PhotoGalleryItem } from '../types/fitness';
import { PhotoLightboxModal } from './PhotoLightboxModal';
import { PhotoWatermarkView } from './PhotoWatermarkView';
import { ResponsiveModalSheet } from './ResponsiveShell';

interface PhotoGalleryModalProps {
  visible: boolean;
  items: PhotoGalleryItem[];
  uriMap: Record<string, string>;
  onToggleWatermark: (date: string, photoId: string) => void;
  onDeletePhoto: (date: string, photoId: string) => void;
  onClose: () => void;
}

export function PhotoGalleryModal({
  visible,
  items,
  uriMap,
  onToggleWatermark,
  onDeletePhoto,
  onClose,
}: PhotoGalleryModalProps) {
  const [compareMode, setCompareMode] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [previewItem, setPreviewItem] = useState<PhotoGalleryItem | null>(null);

  const selectedCompareItems = useMemo(() => {
    const picked = compareIds
      .map((id) => items.find((i) => i.photo.id === id))
      .filter((i): i is PhotoGalleryItem => Boolean(i));
    // Order chronologically (Before -> After)
    return picked.sort((a, b) => a.date.localeCompare(b.date) || a.photo.createdAt.localeCompare(b.photo.createdAt));
  }, [compareIds, items]);

  const toggleComparePick = (photoId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(photoId)) return prev.filter((id) => id !== photoId);
      if (prev.length >= 2) return [prev[1], photoId];
      return [...prev, photoId];
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <ResponsiveModalSheet>
        <View style={styles.container}>
          <View style={styles.header}>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.closeBtn, pressed && { opacity: 0.72 }]}
              hitSlop={HIT_SLOP_SM}
              accessibilityRole="button"
              accessibilityLabel="关闭照片墙"
            >
              <Ionicons name="close" size={20} color={COLORS.inkStrong} />
            </Pressable>

            <Text style={styles.title}>打卡照片墙（{items.length}）</Text>

            {items.length >= 2 ? (
              <Pressable
                onPress={() => {
                  setCompareMode((v) => !v);
                  setCompareIds([]);
                }}
                style={({ pressed }) => [
                  styles.compareToggle,
                  compareMode && styles.compareToggleOn,
                  pressed && { opacity: 0.78 },
                ]}
                accessibilityRole="button"
                accessibilityLabel={compareMode ? '退出前后对比' : '开启前后对比'}
              >
                <Ionicons
                  name="git-compare-outline"
                  size={14}
                  color={compareMode ? COLORS.white : COLORS.purple}
                />
                <Text style={[styles.compareToggleText, compareMode && { color: COLORS.white }]}>
                  {compareMode ? '完成' : '对比'}
                </Text>
              </Pressable>
            ) : (
              <View style={{ width: 52 }} />
            )}
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            {/* Side-by-Side Before/After Compare Stage */}
            {compareMode && (
              <View style={styles.compareCard}>
                <View style={styles.compareHead}>
                  <Ionicons name="git-compare" size={15} color={COLORS.primary} />
                  <Text style={styles.compareTitle}>
                    {selectedCompareItems.length === 2
                      ? '前后变化对比'
                      : `请点击下方任意 2 张照片进行对比（已选 ${selectedCompareItems.length}/2）`}
                  </Text>
                </View>

                {selectedCompareItems.length === 2 && (
                  <View style={styles.comparePairRow}>
                    {selectedCompareItems.map((entry, idx) => (
                      <View key={entry.photo.id} style={styles.compareSlot}>
                        <View style={styles.compareSlotBadge}>
                          <Text style={styles.compareSlotBadgeText}>
                            {idx === 0 ? '较早 · BEFORE' : '较近 · AFTER'}
                          </Text>
                        </View>
                        <PhotoWatermarkView
                          uri={uriMap[entry.photo.id]}
                          date={entry.date}
                          workoutTitle={entry.workoutTitle}
                          practicedCount={entry.practicedCount}
                          completedSets={entry.completedSets}
                          streak={entry.streakAtDate}
                          showWatermark={entry.photo.showWatermark}
                          aspectRatio={3 / 4}
                          compact
                        />
                        <Text style={[styles.compareDateText, TABULAR_NUMS]}>
                          {formatFriendlyDate(entry.date)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}

            {items.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="camera-outline" size={34} color={COLORS.inkMuted} />
                <Text style={styles.emptyTitle}>还没有打卡照片</Text>
                <Text style={styles.emptyDesc}>
                  在「今日」打卡后点击相机图标拍一张或从相册添加，照片仅保存在本机，随时在这里回顾你的训练变化。
                </Text>
              </View>
            ) : (
              <View style={styles.grid}>
                {items.map((item) => {
                  const picked = compareIds.includes(item.photo.id);
                  return (
                    <Pressable
                      key={item.photo.id}
                      onPress={() => {
                        if (compareMode) {
                          toggleComparePick(item.photo.id);
                        } else {
                          setPreviewItem(item);
                        }
                      }}
                      style={({ pressed }) => [
                        styles.gridTile,
                        picked && styles.gridTilePicked,
                        pressed && { opacity: 0.85 },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`${item.date} 打卡照`}
                    >
                      <PhotoWatermarkView
                        uri={uriMap[item.photo.id]}
                        date={item.date}
                        workoutTitle={item.workoutTitle}
                        practicedCount={item.practicedCount}
                        completedSets={item.completedSets}
                        streak={item.streakAtDate}
                        showWatermark={item.photo.showWatermark}
                        aspectRatio={3 / 4}
                        compact
                      />
                      {compareMode && (
                        <View style={[styles.pickDot, picked && styles.pickDotOn]}>
                          {picked && <Ionicons name="checkmark" size={13} color={COLORS.white} />}
                        </View>
                      )}
                      <Text style={styles.tileDate} numberOfLines={1}>
                        {formatFriendlyDate(item.date)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </ScrollView>

          <PhotoLightboxModal
            visible={Boolean(previewItem)}
            item={
              previewItem
                ? items.find((i) => i.photo.id === previewItem.photo.id) ?? previewItem
                : null
            }
            uri={previewItem ? uriMap[previewItem.photo.id] : undefined}
            onToggleWatermark={onToggleWatermark}
            onDeletePhoto={onDeletePhoto}
            onClose={() => setPreviewItem(null)}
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
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.border,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: COLORS.cardSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  compareToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.purpleSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  compareToggleOn: {
    backgroundColor: COLORS.purple,
  },
  compareToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.purple,
  },
  content: {
    padding: 14,
    paddingBottom: 32,
  },
  compareCard: {
    backgroundColor: COLORS.obsidian,
    borderRadius: 18,
    padding: 12,
    marginBottom: 14,
    gap: 10,
  },
  compareHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  compareTitle: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },
  comparePairRow: {
    flexDirection: 'row',
    gap: 8,
  },
  compareSlot: {
    flex: 1,
    gap: 5,
  },
  compareSlotBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.obsidianLight,
    borderRadius: 7,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  compareSlotBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primaryLight,
  },
  compareDateText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#CBD5E1',
    textAlign: 'center',
  },
  emptyCard: {
    ...DUO_CARD,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  emptyDesc: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.inkSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  gridTile: {
    width: '48%',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 6,
    gap: 6,
    position: 'relative',
  },
  gridTilePicked: {
    borderColor: COLORS.purple,
    borderWidth: 2.5,
  },
  pickDot: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    borderWidth: 2,
    borderColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickDotOn: {
    backgroundColor: COLORS.purple,
  },
  tileDate: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkStrong,
    textAlign: 'center',
  },
});
