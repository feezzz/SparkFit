import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackupModal } from '../../src/components/BackupModal';
import { BadgeIcon } from '../../src/components/BadgeIcon';
import { BodyWeightCard } from '../../src/components/BodyWeightCard';
import { ConfirmDialogModal } from '../../src/components/ConfirmDialogModal';
import { ExerciseLibraryModal } from '../../src/components/ExerciseLibraryModal';
import { PhotoGalleryModal } from '../../src/components/PhotoGalleryModal';
import { useFitness } from '../../src/store/FitnessContext';
import {
  AVATAR_PRESETS,
  COLORS,
  DUO_CARD,
  HERO_BLOCK_SHADOW,
  HIT_SLOP_SM,
  TABULAR_NUMS,
} from '../../src/theme/tokens';
import type { BadgeProgress } from '../../src/types/fitness';

export default function ProfileScreen() {
  const {
    data,
    todayDate,
    stats,
    weeklyGoal,
    bodyWeights,
    bodyWeightSummary,
    photoUriMap,
    photoGallery,
    updateProfile,
    createExercise,
    updateExercise,
    deleteExercise,
    upsertBodyWeight,
    deleteBodyWeight,
    removePhotoFromDate,
    togglePhotoWatermark,
    clearAllHistoryLogs,
    resetAllData,
    exportBackupJson,
    importBackupJson,
  } = useFitness();

  const [editingProfile, setEditingProfile] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState(data.profile.nickname);
  const [selectedBadge, setSelectedBadge] = useState<BadgeProgress | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [cleanupOpen, setCleanupOpen] = useState(false);

  const currentAvatar =
    AVATAR_PRESETS.find((a) => a.id === data.profile.avatarId) ?? AVATAR_PRESETS[0];
  const unlockedCount = stats.badges.filter((b) => b.unlocked).length;

  const handleSaveNickname = () => {
    const trimmed = nicknameDraft.trim();
    if (trimmed) {
      updateProfile({ nickname: trimmed });
    } else {
      setNicknameDraft(data.profile.nickname);
    }
    setEditingProfile(false);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>我的</Text>
        <View style={styles.offlinePill}>
          <Ionicons name="shield-checkmark" size={13} color={COLORS.duoGreenDark} />
          <Text style={styles.offlineText}>离线存储</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* High-Contrast Obsidian Profile Hero Block */}
        <View style={[styles.heroCard, HERO_BLOCK_SHADOW]}>
          <View style={styles.heroTopRow}>
            <Pressable
              onPress={() => {
                setNicknameDraft(data.profile.nickname);
                setEditingProfile((v) => !v);
              }}
              style={[
                styles.avatarBox,
                { backgroundColor: currentAvatar.bg, borderColor: currentAvatar.accent },
              ]}
              accessibilityRole="button"
              accessibilityLabel="更换头像与昵称"
            >
              <Ionicons name={currentAvatar.icon} size={28} color={currentAvatar.accent} />
            </Pressable>

            <View style={{ flex: 1 }}>
              {editingProfile ? (
                <View style={styles.editRow}>
                  <TextInput
                    style={styles.nameInput}
                    value={nicknameDraft}
                    onChangeText={setNicknameDraft}
                    maxLength={14}
                    autoFocus
                    onSubmitEditing={handleSaveNickname}
                    accessibilityLabel="昵称"
                  />
                  <Pressable onPress={handleSaveNickname} style={styles.saveBtn}>
                    <Text style={styles.saveBtnText}>保存</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.nameRow}>
                  <Text style={styles.nickname}>{data.profile.nickname}</Text>
                  <Pressable
                    onPress={() => {
                      setNicknameDraft(data.profile.nickname);
                      setEditingProfile(true);
                    }}
                    style={styles.penBtn}
                    hitSlop={HIT_SLOP_SM}
                    accessibilityRole="button"
                    accessibilityLabel="编辑昵称"
                  >
                    <Ionicons name="pencil" size={13} color="#E2E8F0" />
                  </Pressable>
                </View>
              )}

              <View style={styles.levelRow}>
                <View style={styles.levelPill}>
                  <Ionicons name="ribbon" size={12} color={COLORS.obsidian} />
                  <Text style={styles.levelPillText}>
                    Lv.{stats.level} · {stats.levelTitle}
                  </Text>
                </View>
                <Text style={[styles.xpFrac, TABULAR_NUMS]}>
                  {stats.xpIntoCurrentLevel}/{stats.xpForNextLevel} XP
                </Text>
              </View>
            </View>
          </View>

          {editingProfile && (
            <View style={styles.avatarRow}>
              {AVATAR_PRESETS.map((av) => {
                const active = av.id === data.profile.avatarId;
                return (
                  <Pressable
                    key={av.id}
                    onPress={() => updateProfile({ avatarId: av.id })}
                    style={[
                      styles.avatarChoice,
                      { backgroundColor: av.bg },
                      active && { borderColor: COLORS.primary, borderWidth: 2.5 },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`头像 ${av.label}`}
                  >
                    <Ionicons name={av.icon} size={20} color={av.accent} />
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* Crisp Energy Gold XP Track */}
          <View style={styles.xpTrack}>
            <View
              style={[
                styles.xpFill,
                { width: `${Math.max(8, Math.min(100, Math.round(stats.levelProgress * 100)))}%` },
              ]}
            />
          </View>
        </View>

        {/* Iconic 2x2 Overview Stat Grid */}
        <View style={styles.overviewGrid}>
          <View style={[styles.overviewCard, { borderBottomColor: COLORS.primary }]}>
            <View style={[styles.overviewIcon, { backgroundColor: COLORS.primarySoft }]}>
              <Ionicons name="flame" size={20} color={COLORS.primaryDark} />
            </View>
            <View>
              <Text style={[styles.overviewNum, TABULAR_NUMS]}>{stats.currentStreak}</Text>
              <Text style={styles.overviewLabel}>连击天数</Text>
            </View>
          </View>

          <View style={[styles.overviewCard, { borderBottomColor: COLORS.gold }]}>
            <View style={[styles.overviewIcon, { backgroundColor: COLORS.goldSoft }]}>
              <Ionicons name="flash" size={20} color={COLORS.goldDark} />
            </View>
            <View>
              <Text style={[styles.overviewNum, TABULAR_NUMS]}>{stats.totalXp}</Text>
              <Text style={styles.overviewLabel}>总经验值</Text>
            </View>
          </View>

          <View style={[styles.overviewCard, { borderBottomColor: COLORS.blueDark }]}>
            <View style={[styles.overviewIcon, { backgroundColor: COLORS.blueSoft }]}>
              <Ionicons name="calendar" size={19} color={COLORS.blueDark} />
            </View>
            <View>
              <Text style={[styles.overviewNum, TABULAR_NUMS]}>{stats.totalCheckInDays}</Text>
              <Text style={styles.overviewLabel}>累计打卡</Text>
            </View>
          </View>

          <View style={[styles.overviewCard, { borderBottomColor: COLORS.duoGreenDark }]}>
            <View style={[styles.overviewIcon, { backgroundColor: COLORS.duoGreenSoft }]}>
              <Ionicons name="barbell" size={19} color={COLORS.duoGreenDark} />
            </View>
            <View>
              <Text style={[styles.overviewNum, TABULAR_NUMS]}>
                {stats.totalStrengthVolumeKg >= 1000
                  ? `${(stats.totalStrengthVolumeKg / 1000).toFixed(1)}t`
                  : `${stats.totalStrengthVolumeKg}kg`}
              </Text>
              <Text style={styles.overviewLabel}>总举重量</Text>
            </View>
          </View>
        </View>

        {/* Mon-Sun Weekly Rhythm Card (Zero Emojis) */}
        <View style={styles.weekCard}>
          <View style={styles.weekHead}>
            <View style={styles.sectionTitleGroup}>
              <View style={styles.sectionIconDot}>
                <Ionicons name="flame" size={13} color={COLORS.primaryDark} />
              </View>
              <Text style={styles.weekTitle}>本周燃力</Text>
            </View>
            <View style={styles.weekGoalPill}>
              <Text style={[styles.weekGoalText, TABULAR_NUMS]}>
                {weeklyGoal.completedDays}/{weeklyGoal.targetDays} 天
              </Text>
            </View>
          </View>

          <View style={styles.weekBubblesRow}>
            {weeklyGoal.weekDays.map((day) => {
              const isDone = day.status === 'completed';
              const isRest = day.status === 'rest';
              return (
                <View key={day.date} style={styles.weekCol}>
                  <View
                    style={[
                      styles.weekBubble,
                      isDone && styles.weekBubbleDone,
                      isRest && styles.weekBubbleRest,
                      day.isToday && !isDone && styles.weekBubbleToday,
                    ]}
                  >
                    {isDone ? (
                      <Ionicons name="flame" size={17} color={COLORS.obsidian} />
                    ) : isRest ? (
                      <Ionicons name="moon" size={14} color={COLORS.inkSecondary} />
                    ) : (
                      <View style={styles.emptyDot} />
                    )}
                  </View>
                  <Text style={[styles.weekDayText, day.isToday && styles.weekDayToday]}>
                    {day.isToday ? '今' : day.shortLabel}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Personal Body Weight Tracker Card */}
        <BodyWeightCard
          todayDate={todayDate}
          entries={bodyWeights}
          summary={bodyWeightSummary}
          onUpsert={upsertBodyWeight}
          onDelete={deleteBodyWeight}
        />

        {/* 2x2 Tool Cards Grid */}
        <View style={styles.toolsGrid}>
          <Pressable
            onPress={() => setLibraryOpen(true)}
            style={({ pressed }) => [
              styles.toolGridCard,
              { borderBottomColor: COLORS.primary },
              pressed && { opacity: 0.82 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="打开动作库管理"
          >
            <View style={[styles.toolIconCircle, { backgroundColor: COLORS.primarySoft }]}>
              <Ionicons name="fitness" size={22} color={COLORS.primaryDark} />
            </View>
            <Text style={styles.toolCardTitle}>动作库</Text>
            <View style={styles.toolBadge}>
              <Text style={[styles.toolBadgeText, TABULAR_NUMS]}>{data.exercises.length} 项</Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => setGalleryOpen(true)}
            style={({ pressed }) => [
              styles.toolGridCard,
              { borderBottomColor: COLORS.purple },
              pressed && { opacity: 0.82 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="打开打卡照片墙与前后对比"
          >
            <View style={[styles.toolIconCircle, { backgroundColor: COLORS.purpleSoft }]}>
              <Ionicons name="images" size={22} color={COLORS.purple} />
            </View>
            <Text style={styles.toolCardTitle}>照片墙</Text>
            <View style={[styles.toolBadge, { backgroundColor: COLORS.purpleSoft }]}>
              <Text style={[styles.toolBadgeText, TABULAR_NUMS, { color: COLORS.purple }]}>
                {photoGallery.length} 张
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => setBackupOpen(true)}
            style={({ pressed }) => [
              styles.toolGridCard,
              { borderBottomColor: COLORS.duoGreenDark },
              pressed && { opacity: 0.82 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="打开本地备份与恢复"
          >
            <View style={[styles.toolIconCircle, { backgroundColor: COLORS.duoGreenSoft }]}>
              <Ionicons name="cloud-download" size={22} color={COLORS.duoGreenDark} />
            </View>
            <Text style={styles.toolCardTitle}>本地备份</Text>
            <View style={[styles.toolBadge, { backgroundColor: COLORS.duoGreenSoft }]}>
              <Text style={[styles.toolBadgeText, { color: COLORS.duoGreenDark }]}>JSON</Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => setCleanupOpen(true)}
            style={({ pressed }) => [
              styles.toolGridCard,
              { borderBottomColor: COLORS.danger },
              pressed && { opacity: 0.82 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="清除本地数据"
          >
            <View style={[styles.toolIconCircle, { backgroundColor: COLORS.dangerSoft }]}>
              <Ionicons name="trash-outline" size={22} color={COLORS.danger} />
            </View>
            <Text style={styles.toolCardTitle}>数据清理</Text>
            <View style={[styles.toolBadge, { backgroundColor: COLORS.dangerSoft }]}>
              <Text style={[styles.toolBadgeText, { color: COLORS.danger }]}>防误触</Text>
            </View>
          </Pressable>
        </View>

        {/* Achievement Medal Wall (Zero Emojis) */}
        <View style={styles.badgeHeader}>
          <View style={styles.sectionTitleGroup}>
            <View style={[styles.sectionIconDot, { backgroundColor: COLORS.goldSoft }]}>
              <Ionicons name="ribbon" size={13} color={COLORS.goldDark} />
            </View>
            <Text style={styles.sectionTitle}>勋章墙</Text>
          </View>
          <View style={styles.badgeCountPill}>
            <Text style={[styles.badgeCountText, TABULAR_NUMS]}>
              {unlockedCount}/{stats.badges.length}
            </Text>
          </View>
        </View>

        {selectedBadge && (
          <View style={styles.badgePopover}>
            <BadgeIcon badge={selectedBadge.definition} unlocked={selectedBadge.unlocked} size={46} />
            <View style={{ flex: 1 }}>
              <Text style={styles.popTitle}>{selectedBadge.definition.title}</Text>
              <Text style={styles.popDesc}>{selectedBadge.definition.description}</Text>
            </View>
            <Pressable
              onPress={() => setSelectedBadge(null)}
              style={styles.popClose}
              hitSlop={HIT_SLOP_SM}
              accessibilityRole="button"
              accessibilityLabel="关闭勋章说明"
            >
              <Ionicons name="close" size={16} color={COLORS.inkSecondary} />
            </Pressable>
          </View>
        )}

        <View style={styles.badgeGrid}>
          {stats.badges.map((bp) => {
            const pct = Math.min(100, Math.round((bp.current / bp.definition.target) * 100));
            return (
              <Pressable
                key={bp.definition.id}
                onPress={() => setSelectedBadge(bp)}
                style={({ pressed }) => [
                  styles.badgeTile,
                  bp.unlocked && styles.badgeTileUnlocked,
                  selectedBadge?.definition.id === bp.definition.id && styles.badgeTileSelected,
                  pressed && { opacity: 0.8 },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`${bp.definition.title}，${bp.unlocked ? '已解锁' : `进度 ${bp.current}/${bp.definition.target}`}`}
              >
                <BadgeIcon badge={bp.definition} unlocked={bp.unlocked} size={54} />
                <Text
                  style={[styles.badgeName, !bp.unlocked && styles.badgeNameLocked]}
                  numberOfLines={1}
                >
                  {bp.definition.title}
                </Text>

                {bp.unlocked ? (
                  <View style={styles.earnedPill}>
                    <Text style={styles.earnedText}>已获得</Text>
                  </View>
                ) : (
                  <View style={styles.progWrap}>
                    <View style={styles.progTrack}>
                      <View style={[styles.progFill, { width: `${Math.max(5, pct)}%` }]} />
                    </View>
                    <Text style={[styles.progNum, TABULAR_NUMS]}>
                      {Math.min(bp.current, bp.definition.target)}/{bp.definition.target}
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <ExerciseLibraryModal
        visible={libraryOpen}
        exercises={data.exercises}
        onCreateExercise={createExercise}
        onUpdateExercise={updateExercise}
        onDeleteExercise={deleteExercise}
        onClose={() => setLibraryOpen(false)}
      />

      <PhotoGalleryModal
        visible={galleryOpen}
        items={photoGallery}
        uriMap={photoUriMap}
        onToggleWatermark={togglePhotoWatermark}
        onDeletePhoto={(date, photoId) => {
          removePhotoFromDate(date, photoId);
        }}
        onClose={() => setGalleryOpen(false)}
      />

      <BackupModal
        visible={backupOpen}
        onExportJson={exportBackupJson}
        onImportJson={importBackupJson}
        onClose={() => setBackupOpen(false)}
      />

      <ConfirmDialogModal
        visible={cleanupOpen}
        icon="warning"
        iconTone="danger"
        title="数据清理与重置"
        message="建议清理前先点「本地备份」导出 JSON。请选择清理范围："
        actions={[
          {
            label: '仅清空打卡历史',
            sublabel: '清除所有日期打卡记录，保留自定义动作、计划与体重',
            tone: 'neutral',
            icon: 'calendar-clear-outline',
            onPress: () => clearAllHistoryLogs({ includeBodyWeights: false }),
          },
          {
            label: '恢复出厂设置（清空全部）',
            sublabel: '删除全部历史、体重、收藏、自建计划与自定义动作',
            tone: 'danger',
            icon: 'trash-outline',
            onPress: () => resetAllData(),
          },
        ]}
        onClose={() => setCleanupOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  offlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.duoGreenSoft,
    borderWidth: 1,
    borderColor: COLORS.duoGreenBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  offlineText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.duoGreenDark,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 34,
  },
  heroCard: {
    backgroundColor: COLORS.obsidian,
    borderRadius: 24,
    borderBottomWidth: 5,
    borderBottomColor: COLORS.gold,
    padding: 16,
    marginBottom: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarBox: {
    width: 58,
    height: 58,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nickname: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.white,
  },
  penBtn: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: COLORS.obsidianLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nameInput: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  saveBtn: {
    backgroundColor: COLORS.duoGreen,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  saveBtnText: {
    color: COLORS.obsidian,
    fontSize: 12,
    fontWeight: '700',
  },
  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 7,
  },
  levelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.gold,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  levelPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.obsidian,
  },
  xpFrac: {
    fontSize: 13,
    fontWeight: '700',
    color: '#CBD5E1',
  },
  avatarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    padding: 8,
    borderRadius: 14,
    backgroundColor: COLORS.obsidianLight,
  },
  avatarChoice: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  xpTrack: {
    height: 10,
    borderRadius: 999,
    backgroundColor: COLORS.obsidianLight,
    overflow: 'hidden',
    marginTop: 14,
  },
  xpFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.gold,
  },
  overviewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  overviewCard: {
    ...DUO_CARD,
    width: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 13,
  },
  overviewIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overviewNum: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.inkStrong,
    lineHeight: 24,
  },
  overviewLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkSecondary,
    marginTop: 1,
  },
  weekCard: {
    ...DUO_CARD,
    padding: 14,
    marginBottom: 14,
  },
  weekHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sectionIconDot: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  weekGoalPill: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 999,
  },
  weekGoalText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  weekBubblesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weekCol: {
    alignItems: 'center',
    gap: 5,
  },
  weekBubble: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.bg,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekBubbleDone: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
    borderBottomWidth: 3,
  },
  weekBubbleRest: {
    backgroundColor: COLORS.cardSoft,
    borderColor: COLORS.borderStrong,
  },
  weekBubbleToday: {
    borderColor: COLORS.blueDark,
    backgroundColor: COLORS.blueSoft,
  },
  emptyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#94A3B8',
  },
  weekDayText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkMuted,
  },
  weekDayToday: {
    color: COLORS.blueDark,
    fontWeight: '700',
  },
  toolsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  toolsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 18,
  },
  toolSquareCard: {
    ...DUO_CARD,
    flex: 1,
    paddingVertical: 15,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 7,
  },
  toolGridCard: {
    ...DUO_CARD,
    width: '48%',
    flexGrow: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 6,
  },
  toolIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  toolBadge: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  toolBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  badgeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  badgeCountPill: {
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.goldDark,
  },
  badgePopover: {
    ...DUO_CARD,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    marginBottom: 12,
    borderColor: COLORS.goldBorder,
    backgroundColor: '#FFFDF4',
  },
  popTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  popDesc: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    marginTop: 2,
    fontWeight: '500',
  },
  popClose: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.cardSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  badgeTile: {
    ...DUO_CARD,
    borderRadius: 18,
    width: '31%',
    flexGrow: 1,
    maxWidth: '33%',
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  badgeTileUnlocked: {
    borderColor: COLORS.goldBorder,
    borderBottomColor: COLORS.gold,
    backgroundColor: '#FFFDF6',
  },
  badgeTileSelected: {
    borderColor: COLORS.blueDark,
  },
  badgeName: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkStrong,
    marginTop: 6,
    textAlign: 'center',
  },
  badgeNameLocked: {
    color: COLORS.inkSecondary,
  },
  earnedPill: {
    marginTop: 5,
    backgroundColor: COLORS.goldSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  earnedText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.goldDark,
  },
  progWrap: {
    width: '100%',
    alignItems: 'center',
    marginTop: 6,
    gap: 3,
  },
  progTrack: {
    width: '80%',
    height: 5,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceMuted,
    overflow: 'hidden',
  },
  progFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.blueDark,
  },
  progNum: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
});
