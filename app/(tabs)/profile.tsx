import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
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
import { GradientSurface } from '../../src/components/GradientSurface';
import { getTrailing7DaysActivity } from '../../src/domain/workoutMemory';
import { useFitness } from '../../src/store/FitnessContext';
import {
  AVATAR_PRESETS,
  COLORS,
  ELEVATED_HERO_SHADOW,
  SHADOW_CARD,
  TABULAR_NUMS,
} from '../../src/theme/tokens';
import type { BadgeProgress } from '../../src/types/fitness';

export default function ProfileScreen() {
  const {
    data,
    todayDate,
    stats,
    updateProfile,
    createExercise,
    updateExercise,
    deleteExercise,
    exportBackupJson,
    importBackupJson,
  } = useFitness();

  const weeklyActivity = useMemo(
    () => getTrailing7DaysActivity(data.logs, todayDate),
    [data.logs, todayDate]
  );
  const maxWeeklySets = Math.max(4, ...weeklyActivity.map((d) => d.completedSets));
  const weekCompletedDays = weeklyActivity.filter((d) => d.status === 'completed').length;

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
        <View>
          <Text style={styles.headerTitle}>我的成长</Text>
          <Text style={styles.headerSub}>记录每一次突破与徽章解锁</Text>
        </View>
        <View style={styles.localPill}>
          <Ionicons name="shield-checkmark" size={13} color={COLORS.successDark} />
          <Text style={styles.localPillText}>本地离线</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Vibrant Sunset-Gold Gamified Hero Profile Card */}
        <GradientSurface
          preset="sunset"
          borderRadius={26}
          style={[styles.profileHero, ELEVATED_HERO_SHADOW]}
        >
          <View style={styles.profileTopRow}>
            <Pressable
              onPress={() => {
                setNicknameDraft(data.profile.nickname);
                setEditingProfile((v) => !v);
              }}
              style={styles.avatarRing}
            >
              <View style={[styles.avatarCircle, { backgroundColor: currentAvatar.bg }]}>
                <Text style={styles.avatarEmoji}>{currentAvatar.emoji}</Text>
              </View>
            </Pressable>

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
                    <Ionicons name="pencil" size={13} color={COLORS.white} />
                  </Pressable>
                </View>
              )}

              <View style={styles.rankBadgeRow}>
                <View style={styles.rankPill}>
                  <Ionicons name="star" size={12} color="#FFE066" />
                  <Text style={styles.rankPillText}>
                    Lv.{stats.level} · {stats.levelTitle}
                  </Text>
                </View>
                <Text style={[styles.totalXpText, TABULAR_NUMS]}>{stats.totalXp} XP</Text>
              </View>
            </View>
          </View>

          {/* Avatar Picker Row when editing */}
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
                      chosen && styles.avatarOptionChosen,
                    ]}
                  >
                    <Text style={{ fontSize: 19 }}>{av.emoji}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* Glossy XP Progress Bar */}
          <View style={styles.xpHeaderRow}>
            <Text style={styles.xpSub}>
              距离 Lv.{stats.level + 1} 还差 {stats.xpForNextLevel - stats.xpIntoCurrentLevel} XP
            </Text>
            <Text style={[styles.xpSub, TABULAR_NUMS]}>
              {stats.xpIntoCurrentLevel} / {stats.xpForNextLevel}
            </Text>
          </View>
          <View style={styles.xpTrack}>
            <View
              style={[
                styles.xpFill,
                { width: `${Math.max(6, Math.min(100, Math.round(stats.levelProgress * 100)))}%` },
              ]}
            />
          </View>

          {/* Embedded Frosted Lifetime Stats Strip */}
          <View style={styles.glassStatsGrid}>
            <View style={styles.glassStatItem}>
              <Text style={[styles.glassStatNum, TABULAR_NUMS]}>{stats.totalCheckInDays}</Text>
              <Text style={styles.glassStatLabel}>打卡天数</Text>
            </View>
            <View style={styles.glassDivider} />
            <View style={styles.glassStatItem}>
              <Text style={[styles.glassStatNum, TABULAR_NUMS]}>{stats.totalCompletedSets}</Text>
              <Text style={styles.glassStatLabel}>完成组数</Text>
            </View>
            <View style={styles.glassDivider} />
            <View style={styles.glassStatItem}>
              <Text style={[styles.glassStatNum, TABULAR_NUMS]}>
                {stats.totalStrengthVolumeKg >= 1000
                  ? `${(stats.totalStrengthVolumeKg / 1000).toFixed(1)}t`
                  : `${stats.totalStrengthVolumeKg}kg`}
              </Text>
              <Text style={styles.glassStatLabel}>累计容量</Text>
            </View>
          </View>
        </GradientSurface>

        {/* Trailing 7-Day Activity Rhythm Card */}
        <View style={styles.rhythmCard}>
          <View style={styles.rhythmHeader}>
            <View>
              <Text style={styles.rhythmTitle}>近 7 天燃力节奏</Text>
              <Text style={styles.rhythmSub}>保持稳定训练频率，连击经验加成更高</Text>
            </View>
            <View style={styles.rhythmPill}>
              <Text style={[styles.rhythmPillText, TABULAR_NUMS]}>
                {weekCompletedDays} / 7 天
              </Text>
            </View>
          </View>

          <View style={styles.rhythmBarsRow}>
            {weeklyActivity.map((day) => {
              const isToday = day.date === todayDate;
              const barPct =
                day.status === 'completed'
                  ? Math.max(28, Math.round((day.completedSets / maxWeeklySets) * 100))
                  : day.status === 'rest'
                    ? 24
                    : 10;
              return (
                <View key={day.date} style={styles.rhythmCol}>
                  <View style={styles.rhythmBarTrack}>
                    <View
                      style={[
                        styles.rhythmBarFill,
                        day.status === 'completed'
                          ? styles.rhythmBarDone
                          : day.status === 'rest'
                            ? styles.rhythmBarRest
                            : styles.rhythmBarNone,
                        { height: `${barPct}%` },
                      ]}
                    />
                  </View>
                  <Text
                    style={[
                      styles.rhythmDayLabel,
                      isToday && styles.rhythmDayLabelToday,
                    ]}
                  >
                    {isToday ? '今' : day.shortLabel}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Tools & Management Section */}
        <Text style={styles.sectionTitle}>内容库与数据安全</Text>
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
                已收录 {data.exercises.length} 个动作，覆盖 8 大训练部位
              </Text>
            </View>
            <View style={styles.toolChevron}>
              <Ionicons name="chevron-forward" size={16} color={COLORS.inkSecondary} />
            </View>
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
              <Text style={styles.toolSub}>一键导出本地存档，换机重装零丢失</Text>
            </View>
            <View style={styles.toolChevron}>
              <Ionicons name="chevron-forward" size={16} color={COLORS.inkSecondary} />
            </View>
          </Pressable>
        </View>

        {/* Achievement Badge Wall */}
        <View style={styles.badgeSectionHeader}>
          <Text style={styles.sectionTitle}>🏅 成就徽章墙</Text>
          <View style={styles.badgeCountPill}>
            <Text style={[styles.badgeCountText, TABULAR_NUMS]}>
              已解锁 {unlockedCount} / {stats.badges.length}
            </Text>
          </View>
        </View>

        {selectedBadge && (
          <View style={styles.badgeDetailBanner}>
            <BadgeIcon badge={selectedBadge.definition} unlocked={selectedBadge.unlocked} size={50} />
            <View style={{ flex: 1 }}>
              <Text style={styles.badgeDetailTitle}>
                {selectedBadge.definition.title}{' '}
                {selectedBadge.unlocked ? '（已解锁 ✓）' : '（进行中）'}
              </Text>
              <Text style={styles.badgeDetailDesc}>{selectedBadge.definition.description}</Text>
              <Text style={[styles.badgeDetailProg, TABULAR_NUMS]}>
                进度：{Math.min(selectedBadge.current, selectedBadge.definition.target)} /{' '}
                {selectedBadge.definition.target} {selectedBadge.definition.unit}
              </Text>
            </View>
            <Pressable onPress={() => setSelectedBadge(null)} style={styles.detailCloseBtn}>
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
                  pressed && { transform: [{ scale: 0.97 }] },
                ]}
              >
                <BadgeIcon badge={bp.definition} unlocked={bp.unlocked} size={54} />
                <Text
                  style={[styles.badgeTileName, !bp.unlocked && styles.badgeTileNameLocked]}
                  numberOfLines={1}
                >
                  {bp.definition.title}
                </Text>

                {bp.unlocked ? (
                  <View style={styles.unlockedMiniTag}>
                    <Text style={styles.unlockedMiniText}>已获得</Text>
                  </View>
                ) : (
                  <View style={styles.lockedProgWrap}>
                    <View style={styles.lockedProgTrack}>
                      <View style={[styles.lockedProgFill, { width: `${Math.max(4, pct)}%` }]} />
                    </View>
                    <Text style={[styles.badgeTileProgress, TABULAR_NUMS]}>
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
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 23,
    fontWeight: '900',
    color: COLORS.ink,
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    marginTop: 2,
    fontWeight: '600',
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
    paddingHorizontal: 14,
    paddingBottom: 36,
  },
  profileHero: {
    padding: 16,
    marginBottom: 18,
  },
  profileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  avatarRing: {
    padding: 3,
    borderRadius: 23,
    backgroundColor: 'rgba(255,255,255,0.38)',
  },
  avatarCircle: {
    width: 58,
    height: 58,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 28,
  },
  nameDisplayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  nickname: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.white,
    letterSpacing: -0.2,
  },
  editPenBtn: {
    width: 26,
    height: 26,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.22)',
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
    backgroundColor: COLORS.white,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
  saveNameBtn: {
    backgroundColor: COLORS.slateDark,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  rankPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.white,
  },
  totalXpText: {
    fontSize: 12,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.9)',
  },
  avatarPickerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 13,
    padding: 8,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  avatarOption: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarOptionChosen: {
    borderWidth: 2.5,
    borderColor: COLORS.white,
    transform: [{ scale: 1.06 }],
  },
  xpHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    marginBottom: 5,
  },
  xpSub: {
    fontSize: 11,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.9)',
  },
  xpTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.24)',
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#FFE066',
  },
  glassStatsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    backgroundColor: 'rgba(21,29,44,0.18)',
    borderRadius: 16,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  glassStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  glassDivider: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  glassStatNum: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.white,
  },
  glassStatLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.82)',
    marginTop: 2,
  },
  rhythmCard: {
    ...SHADOW_CARD,
    padding: 15,
    marginBottom: 18,
  },
  rhythmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  rhythmTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.ink,
  },
  rhythmSub: {
    fontSize: 11,
    color: COLORS.inkSecondary,
    marginTop: 2,
    fontWeight: '600',
  },
  rhythmPill: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  rhythmPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  rhythmBarsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  rhythmCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  rhythmBarTrack: {
    width: '100%',
    maxWidth: 26,
    height: 54,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceMuted,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    padding: 3,
  },
  rhythmBarFill: {
    width: '100%',
    borderRadius: 7,
  },
  rhythmBarDone: {
    backgroundColor: COLORS.primary,
  },
  rhythmBarRest: {
    backgroundColor: '#94A3B8',
  },
  rhythmBarNone: {
    backgroundColor: '#DDD8CC',
  },
  rhythmDayLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkMuted,
  },
  rhythmDayLabelToday: {
    color: COLORS.primaryDark,
    fontWeight: '900',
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
    padding: 13,
  },
  toolRowPressed: {
    backgroundColor: COLORS.cardSoft,
  },
  toolIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.ink,
  },
  toolSub: {
    fontSize: 11,
    color: COLORS.inkSecondary,
    marginTop: 2,
    fontWeight: '600',
  },
  toolChevron: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolDivider: {
    height: 1,
    backgroundColor: '#F2EFE8',
    marginLeft: 66,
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
    fontWeight: '900',
    color: COLORS.ink,
  },
  badgeDetailDesc: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  badgeDetailProg: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.goldDark,
    marginTop: 3,
  },
  detailCloseBtn: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  badgeTile: {
    ...SHADOW_CARD,
    borderRadius: 18,
    width: '31%',
    flexGrow: 1,
    maxWidth: '33%',
    paddingVertical: 12,
    paddingHorizontal: 7,
    alignItems: 'center',
  },
  badgeTileUnlocked: {
    borderColor: COLORS.goldBorder,
    borderBottomColor: COLORS.gold,
    backgroundColor: '#FFFDF6',
  },
  badgeTileSelected: {
    borderColor: COLORS.primary,
  },
  badgeTileName: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.ink,
    marginTop: 7,
    textAlign: 'center',
  },
  badgeTileNameLocked: {
    color: COLORS.inkMuted,
  },
  unlockedMiniTag: {
    marginTop: 5,
    backgroundColor: COLORS.goldSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  unlockedMiniText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.goldDark,
  },
  lockedProgWrap: {
    width: '100%',
    alignItems: 'center',
    marginTop: 5,
    gap: 3,
  },
  lockedProgTrack: {
    width: '82%',
    height: 4,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceMuted,
    overflow: 'hidden',
  },
  lockedProgFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.inkMuted,
  },
  badgeTileProgress: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.inkMuted,
  },
});
