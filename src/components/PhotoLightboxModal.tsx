import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatFriendlyDate } from '../domain/dateUtils';
import { COLORS, HIT_SLOP_SM } from '../theme/tokens';
import type { PhotoGalleryItem } from '../types/fitness';
import { ConfirmDialogModal } from './ConfirmDialogModal';
import { PhotoWatermarkView } from './PhotoWatermarkView';
import { ResponsiveModalSheet } from './ResponsiveShell';

interface PhotoLightboxModalProps {
  visible: boolean;
  item: PhotoGalleryItem | null;
  uri?: string;
  onToggleWatermark?: (date: string, photoId: string) => void;
  onDeletePhoto?: (date: string, photoId: string) => void;
  onClose: () => void;
}

export function PhotoLightboxModal({
  visible,
  item,
  uri,
  onToggleWatermark,
  onDeletePhoto,
  onClose,
}: PhotoLightboxModalProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!visible || !item) return null;

  const { photo } = item;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <ResponsiveModalSheet>
        <View style={styles.container}>
          <View style={styles.header}>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.72 }]}
              hitSlop={HIT_SLOP_SM}
              accessibilityRole="button"
              accessibilityLabel="关闭大图预览"
            >
              <Ionicons name="close" size={20} color={COLORS.white} />
            </Pressable>

            <View style={{ alignItems: 'center' }}>
              <Text style={styles.dateTitle}>{formatFriendlyDate(item.date)}</Text>
              <Text style={styles.subTitle} numberOfLines={1}>
                {item.workoutTitle}
              </Text>
            </View>

            {onDeletePhoto ? (
              <Pressable
                onPress={() => setConfirmOpen(true)}
                style={({ pressed }) => [styles.deleteBtn, pressed && { opacity: 0.75 }]}
                hitSlop={HIT_SLOP_SM}
                accessibilityRole="button"
                accessibilityLabel="删除这张打卡照片"
              >
                <Ionicons name="trash-outline" size={18} color="#FCA5A5" />
              </Pressable>
            ) : (
              <View style={{ width: 38 }} />
            )}
          </View>

          <View style={styles.stage}>
            <PhotoWatermarkView
              uri={uri}
              date={item.date}
              workoutTitle={item.workoutTitle}
              practicedCount={item.practicedCount}
              completedSets={item.completedSets}
              streak={item.streakAtDate}
              showWatermark={photo.showWatermark}
              aspectRatio={3 / 4}
            />
          </View>

          <View style={styles.footer}>
            {onToggleWatermark && (
              <Pressable
                onPress={() => onToggleWatermark(item.date, photo.id)}
                style={({ pressed }) => [
                  styles.wmToggleBtn,
                  photo.showWatermark && styles.wmToggleBtnOn,
                  pressed && { opacity: 0.82 },
                ]}
                accessibilityRole="button"
                accessibilityLabel={photo.showWatermark ? '隐藏运动水印' : '显示运动水印'}
              >
                <Ionicons
                  name={photo.showWatermark ? 'sparkles' : 'sparkles-outline'}
                  size={16}
                  color={photo.showWatermark ? COLORS.obsidian : COLORS.white}
                />
                <Text
                  style={[
                    styles.wmToggleText,
                    photo.showWatermark && styles.wmToggleTextOn,
                  ]}
                >
                  {photo.showWatermark ? '运动水印：已开启' : '运动水印：已关闭'}
                </Text>
              </Pressable>
            )}
          </View>

          <ConfirmDialogModal
            visible={confirmOpen}
            icon="trash"
            iconTone="danger"
            title="删除这张打卡照片？"
            message="仅删除这张照片，不会影响当天的打卡和已练项目记录。"
            actions={[
              {
                label: '确认删除照片',
                tone: 'danger',
                icon: 'trash',
                onPress: () => {
                  onDeletePhoto?.(item.date, photo.id);
                  setConfirmOpen(false);
                  onClose();
                },
              },
            ]}
            onClose={() => setConfirmOpen(false)}
          />
        </View>
      </ResponsiveModalSheet>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 12,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.obsidianLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(220, 38, 38, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },
  subTitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#94A3B8',
    marginTop: 2,
  },
  stage: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  footer: {
    padding: 16,
    paddingBottom: 24,
  },
  wmToggleBtn: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 14,
    backgroundColor: COLORS.obsidianLight,
    borderWidth: 1.5,
    borderColor: COLORS.obsidianBorder,
  },
  wmToggleBtnOn: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryLight,
  },
  wmToggleText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },
  wmToggleTextOn: {
    color: COLORS.obsidian,
  },
});
