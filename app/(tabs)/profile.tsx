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
import { ExerciseLibraryModal } from '../../src/components/ExerciseLibraryModal';
import { useFitness } from '../../src/store/FitnessContext';
import { AVATAR_PRESETS, COLORS, SHADOW_CARD } from '../../src/theme/tokens';
import type { BadgeProgress } from '../../src/types/fitness';

export default function ProfileScreen() {
  const {
    data,
    stats,
    updateProfile,
    createExercise,
    updateExercise,
    deleteExercise,
    exportBackupJson,
    importBackupJson,
  } = useFitness();

  const [editingProfile, setEditingProfile] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState(data.profile.nickname);
  const [selectedBadge, setSelectedBadge] = useState<BadgeProgress | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);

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
        <Text style={styles.headerTitle}>我的成长</Text>
        <View style={styles.localPill}>
          <Ionicons name="phone-portrait-outline" size={13} color={COLORS.successDark} />
          <Text style={styles.localPillText}>纯本地离线</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile & Level Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileTopRow}>
            <View
              style={[
                styles.avatarCircle,
                { backgroundColor: currentAvatar.bg, borderColor: currentAvatar.accent },
              ]}
            >
              <Text style={styles.avatarEmoji}>{currentAvatar.emoji}</Text>
            </View>

            <View style={{ flex: 1 }}>
              {editingProfile ? (
                <View style={styles.editNameRow}>
                  <TextInput
                    style={styles.nameInput}
                    value={nicknameDraft}
                    onChangeText={setNicknameDraft}
                    maxLength={16}
                    autoFocus
                    onSubmitEditing={handleSaveNickname}
                  />
                  <Pressable onPress={handleSaveNickname} style={styles.saveNameBtn}>
                    <Text style={styles.saveNameText}>保存</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.nameDisplayRow}>
                  <Text style={styles.nickname}>{data.profile.nickname}</Text>
                  <Pressable
                    onPress={() => {
                      setNicknameDraft(data.profile.nickname);
                      setEditingProfile(true);
                    }}
                    style={styles.editPenBtn}
                  >
                    <Ionicons name="pencil" size={14} color={COLORS.inkSecondary} />
                  </Pressable>
                </View>
              )}

              <View style={styles.rankBadgeRow}>
                <View style={styles.rankPill}>
                  <Text style={styles.rankPillText}>
                    Lv.{stats.level} · {stats.levelTitle}
                  </Text>
                </View>
                <Text style={styles.totalXpText}>{stats.totalXp} XP</Text>
              </View>
            </View>
          </View>

          {/* Avatar Selector when editing */}
          {editingProfile && (
            <View style={styles.avatarPickerRow}>
              {AVATAR_PRESETS.map((av) => {
                const chosen = av.id === data.profile.avatarId;
                return (
                  <Pressable
                    key={av.id}
                    onPress={() => updateProfile({ avatarId: av.id })}
                    style={[
                      styles.avatarOption,
                      { backgroundColor: av.bg },
                      chosen && { borderColor: av.accent, borderWidth: 2.5 },
                    ]}
                  >
                    <Text style={{ fontSize: 20 }}>{av.emoji}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* Level XP Bar */}
          <View style={styles.xpHeaderRow}>
            <Text style={styles.xpSub}>
              距离 Lv.{stats.level + 1} 还差 {stats.xpForNextLevel - stats.xpIntoCurrentLevel} XP
            </Text>
            <Text style={styles.xpSub}>
              {stats.xpIntoCurrentLevel} / {stats.xpForNextLevel}
            </Text>
          </View>
          <View style={styles.xpTrack}>
            <View
              style={[
                styles.xpFill,
                { width: `${Math.min(100, Math.round(stats.levelProgress * 100))}%` },
              ]}
            />
          </View>

          {/* Quick Lifetime Numbers */}
          <View style={styles.miniStatsGrid}>
            <View style={styles.miniStat}>
              <Text style={styles.miniStatNum}>{stats.totalCheckInDays}</Text>
              <Text style={styles.miniStatLabel}>打卡天数</Text>
            </View>
            <View style={styles.miniStatDivider} />
            <View style={styles.miniStat}>
              <Text style={styles.miniStatNum}>{stats.totalCompletedSets}</Text>
              <Text style={styles.miniStatLabel}>完成组数</Text>
            </View>
            <View style={styles.miniStatDivider} />
            <View style={styles.miniStat}>
              <Text style={styles.miniStatNum}>
                {stats.totalStrengthVolumeKg >= 1000
                  ? `${(stats.totalStrengthVolumeKg / 1000).toFixed(1)}t`
                  : `${stats.totalStrengthVolumeKg}kg`}
              </Text>
              <Text style={styles.miniStatLabel}>累计容量</Text>
            </View>
          </View>
        </View>

        {/* Tools & Management Section */}
        <Text style={styles.sectionTitle}>工具与内容库</Text>
        <View style={styles.toolsCard}>
          <Pressable
            onPress={() => setLibraryOpen(true)}
            style={({ pressed }) => [styles.toolRow, pressed && styles.toolRowPressed]}
          >
            <View style={[styles.toolIcon, { backgroundColor: COLORS.primarySoft }]}>
              <Ionicons name="fitness" size={20} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.toolTitle}>动作库管理（增 / 删 / 改）</Text>
              <Text style={styles.toolSub}>
                已收录 {data.exercises.length} 个动作，覆盖胸/背/腿/肩/手臂/核心/有氧/拉伸
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.inkMuted} />
          </Pressable>

          <View style={styles.toolDivider} />

          <Pressable
            onPress={() => setBackupOpen(true)}
            style={({ pressed }) => [styles.toolRow, pressed && styles.toolRowPressed]}
          >
            <View style={[styles.toolIcon, { backgroundColor: COLORS.successSoft }]}>
              <Ionicons name="cloud-download-outline" size={20} color={COLORS.successDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.toolTitle}>数据导出 / 导入备份（JSON）</Text>
              <Text style={styles.toolSub}>一键导出本地存档，换手机或重装零丢失</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.inkMuted} />
          </Pressable>
        </View>

        {/* Achievement Badge Wall */}
        <View style={styles.badgeSectionHeader}>
          <Text style={styles.sectionTitle}>🏅 成就徽章墙</Text>
          <View style={styles.badgeCountPill}>
            <Text style={styles.badgeCountText}>
              已解锁 {unlockedCount} / {stats.badges.length}
            </Text>
          </View>
        </View>

        {selectedBadge && (
          <View style={styles.badgeDetailBanner}>
            <BadgeIcon badge={selectedBadge.definition} unlocked={selectedBadge.unlocked} size={46} />
            <View style={{ flex: 1 }}>
              <Text style={styles.badgeDetailTitle}>
                {selectedBadge.definition.title}{' '}
                {selectedBadge.unlocked ? '（已解锁 ✓）' : '（未解锁）'}
              </Text>
              <Text style={styles.badgeDetailDesc}>{selectedBadge.definition.description}</Text>
              <Text style={styles.badgeDetailProg}>
                当前进度：{Math.min(selectedBadge.current, selectedBadge.definition.target)} /{' '}
                {selectedBadge.definition.target} {selectedBadge.definition.unit}
              </Text>
            </View>
            <Pressable onPress={() => setSelectedBadge(null)}>
              <Ionicons name="close" size={18} color={COLORS.inkMuted} />
            </Pressable>
          </View>
        )}

        <View style={styles.badgeGrid}>
          {stats.badges.map((bp) => (
            <Pressable
              key={bp.definition.id}
              onPress={() => setSelectedBadge(bp)}
              style={[
                styles.badgeTile,
                bp.unlocked && styles.badgeTileUnlocked,
                selectedBadge?.definition.id === bp.definition.id && styles.badgeTileSelected,
              ]}
            >
              <BadgeIcon badge={bp.definition} unlocked={bp.unlocked} size={50} />
              <Text
                style={[styles.badgeTileName, !bp.unlocked && styles.badgeTileNameLocked]}
                numberOfLines={1}
              >
                {bp.definition.title}
              </Text>
              <Text style={styles.badgeTileProgress}>
                {bp.unlocked
                  ? '已获得'
                  : `${Math.min(bp.current, bp.definition.target)}/${bp.definition.target}`}
              </Text>
            </Pressable>
          ))}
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

      <BackupModal
        visible={backupOpen}
        onExportJson={exportBackupJson}
        onImportJson={importBackupJson}
        onClose={() => setBackupOpen(false)}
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
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: COLORS.ink,
  },
  localPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.successSoft,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  localPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.successDark,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 36,
  },
  profileCard: {
    ...SHADOW_CARD,
    padding: 16,
    marginBottom: 18,
  },
  profileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarCircle: {
    width: 62,
    height: 62,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 30,
  },
  nameDisplayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nickname: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.ink,
  },
  editPenBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nameInput: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
  },
  saveNameBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  saveNameText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  rankBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  rankPill: {
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  rankPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.goldDark,
  },
  totalXpText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.inkSecondary,
  },
  avatarPickerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1EFE9',
  },
  avatarOption: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  xpHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    marginBottom: 5,
  },
  xpSub: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  xpTrack: {
    height: 9,
    borderRadius: 999,
    backgroundColor: COLORS.bg,
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.gold,
  },
  miniStatsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1EFE9',
  },
  miniStat: {
    flex: 1,
    alignItems: 'center',
  },
  miniStatDivider: {
    width: 1,
    height: 28,
    backgroundColor: COLORS.border,
  },
  miniStatNum: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.ink,
  },
  miniStatLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.ink,
    marginBottom: 10,
  },
  toolsCard: {
    ...SHADOW_CARD,
    overflow: 'hidden',
    marginBottom: 20,
  },
  toolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  toolRowPressed: {
    backgroundColor: COLORS.bg,
  },
  toolIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  toolSub: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  toolDivider: {
    height: 1,
    backgroundColor: '#F1EFE9',
    marginLeft: 68,
  },
  badgeSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  badgeCountPill: {
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeCountText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.goldDark,
  },
  badgeDetailBanner: {
    ...SHADOW_CARD,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    marginBottom: 12,
    borderColor: COLORS.goldBorder,
    backgroundColor: '#FFFDF5',
  },
  badgeDetailTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
  badgeDetailDesc: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  badgeDetailProg: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.goldDark,
    marginTop: 3,
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  badgeTile: {
    width: '31%',
    flexGrow: 1,
    maxWidth: '33%',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  badgeTileUnlocked: {
    borderColor: COLORS.goldBorder,
    backgroundColor: '#FFFDF8',
  },
  badgeTileSelected: {
    borderColor: COLORS.primary,
  },
  badgeTileName: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.ink,
    marginTop: 6,
    textAlign: 'center',
  },
  badgeTileNameLocked: {
    color: COLORS.inkMuted,
  },
  badgeTileProgress: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
});
