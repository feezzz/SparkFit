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
import { AVATAR_PRESETS, COLORS, DUO_CARD, TABULAR_NUMS } from '../../src/theme/tokens';
import type { BadgeProgress } from '../../src/types/fitness';

export default function ProfileScreen() {
  const {
    data,
    stats,
    weeklyGoal,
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
      {/* Clean Minimal Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>我的</Text>
        <View style={styles.offlinePill}>
          <Ionicons name="shield-checkmark" size={13} color={COLORS.duoGreenDark} />
          <Text style={styles.offlineText}>离线存储</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Compact Duolingo Character Hero Card */}
        <View style={styles.heroCard}>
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
            >
              <Text style={styles.avatarEmoji}>{currentAvatar.emoji}</Text>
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
                  />
                  <Pressable onPress={handleSaveNickname} style={styles.saveBtn}>
                    <Text style={styles.saveBtnText}>好</Text>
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
                  >
                    <Ionicons name="pencil" size={13} color={COLORS.inkSecondary} />
                  </Pressable>
                </View>
              )}

              <View style={styles.levelRow}>
                <View style={styles.levelPill}>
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
                      active && { borderColor: av.accent, borderWidth: 2.5 },
                    ]}
                  >
                    <Text style={{ fontSize: 18 }}>{av.emoji}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* Chunky Duo Gold XP Bar */}
          <View style={styles.xpTrack}>
            <View
              style={[
                styles.xpFill,
                { width: `${Math.max(8, Math.min(100, Math.round(stats.levelProgress * 100)))}%` },
              ]}
            />
          </View>
        </View>

        {/* Duolingo Iconic 2x2 Overview Stat Cards */}
        <View style={styles.overviewGrid}>
          <View style={[styles.overviewCard, { borderColor: COLORS.primaryBorder, borderBottomColor: COLORS.primary }]}>
            <View style={[styles.overviewIcon, { backgroundColor: COLORS.primarySoft }]}>
              <Ionicons name="flame" size={20} color={COLORS.primary} />
            </View>
            <View>
              <Text style={[styles.overviewNum, TABULAR_NUMS]}>{stats.currentStreak}</Text>
              <Text style={styles.overviewLabel}>连击天数</Text>
            </View>
          </View>

          <View style={[styles.overviewCard, { borderColor: COLORS.goldBorder, borderBottomColor: COLORS.gold }]}>
            <View style={[styles.overviewIcon, { backgroundColor: COLORS.goldSoft }]}>
              <Ionicons name="flash" size={20} color={COLORS.goldDark} />
            </View>
            <View>
              <Text style={[styles.overviewNum, TABULAR_NUMS]}>{stats.totalXp}</Text>
              <Text style={styles.overviewLabel}>总经验值</Text>
            </View>
          </View>

          <View style={[styles.overviewCard, { borderColor: COLORS.blueBorder, borderBottomColor: COLORS.blue }]}>
            <View style={[styles.overviewIcon, { backgroundColor: COLORS.blueSoft }]}>
              <Ionicons name="calendar" size={19} color={COLORS.blue} />
            </View>
            <View>
              <Text style={[styles.overviewNum, TABULAR_NUMS]}>{stats.totalCheckInDays}</Text>
              <Text style={styles.overviewLabel}>累计打卡</Text>
            </View>
          </View>

          <View style={[styles.overviewCard, { borderColor: COLORS.duoGreenBorder, borderBottomColor: COLORS.duoGreen }]}>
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

        {/* Compact Duolingo Mon-Sun Flame Streak Card */}
        <View style={styles.weekCard}>
          <View style={styles.weekHead}>
            <Text style={styles.weekTitle}>🔥 本周燃力</Text>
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
                      <Ionicons name="flame" size={17} color={COLORS.white} />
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

        {/* 2 Side-by-Side Square Visual Tool Cards */}
        <View style={styles.toolsRow}>
          <Pressable
            onPress={() => setLibraryOpen(true)}
            style={({ pressed }) => [
              styles.toolSquareCard,
              { borderColor: COLORS.primaryBorder, borderBottomColor: COLORS.primary },
              pressed && styles.pressedDown,
            ]}
          >
            <View style={[styles.toolIconCircle, { backgroundColor: COLORS.primarySoft }]}>
              <Ionicons name="fitness" size={24} color={COLORS.primary} />
            </View>
            <Text style={styles.toolCardTitle}>动作库</Text>
            <View style={styles.toolBadge}>
              <Text style={[styles.toolBadgeText, TABULAR_NUMS]}>{data.exercises.length} 项</Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => setBackupOpen(true)}
            style={({ pressed }) => [
              styles.toolSquareCard,
              { borderColor: COLORS.duoGreenBorder, borderBottomColor: COLORS.duoGreen },
              pressed && styles.pressedDown,
            ]}
          >
            <View style={[styles.toolIconCircle, { backgroundColor: COLORS.duoGreenSoft }]}>
              <Ionicons name="cloud-download" size={23} color={COLORS.duoGreenDark} />
            </View>
            <Text style={styles.toolCardTitle}>本地备份</Text>
            <View style={[styles.toolBadge, { backgroundColor: COLORS.duoGreenSoft }]}>
              <Text style={[styles.toolBadgeText, { color: COLORS.duoGreenDark }]}>JSON</Text>
            </View>
          </Pressable>
        </View>

        {/* Achievement Medal Wall */}
        <View style={styles.badgeHeader}>
          <Text style={styles.sectionTitle}>🏅 勋章墙</Text>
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
            <Pressable onPress={() => setSelectedBadge(null)} style={styles.popClose}>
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
                  pressed && { transform: [{ scale: 0.96 }] },
                ]}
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
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  offlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.duoGreenSoft,
    borderWidth: 1.5,
    borderColor: COLORS.duoGreenBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  offlineText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.duoGreenDark,
  },
  content: {
    paddingHorizontal: 14,
    paddingBottom: 34,
  },
  heroCard: {
    ...DUO_CARD,
    padding: 15,
    marginBottom: 12,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarBox: {
    width: 58,
    height: 58,
    borderRadius: 19,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 28,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nickname: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  penBtn: {
    width: 26,
    height: 26,
    borderRadius: 9,
    backgroundColor: COLORS.bg,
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
    backgroundColor: COLORS.bg,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: COLORS.blue,
    paddingHorizontal: 9,
    paddingVertical: 5,
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.inkStrong,
  },
  saveBtn: {
    backgroundColor: COLORS.duoGreen,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.duoGreenDark,
  },
  saveBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  levelPill: {
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1.5,
    borderColor: COLORS.goldBorder,
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 999,
  },
  levelPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.goldDark,
  },
  xpFrac: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  avatarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  avatarChoice: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  xpTrack: {
    height: 11,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceMuted,
    overflow: 'hidden',
    marginTop: 12,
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
    marginBottom: 12,
  },
  overviewCard: {
    ...DUO_CARD,
    width: '48.3%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
  },
  overviewIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overviewNum: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  overviewLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.inkSecondary,
  },
  weekCard: {
    ...DUO_CARD,
    padding: 14,
    marginBottom: 12,
  },
  weekHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  weekTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  weekGoalPill: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1.5,
    borderColor: COLORS.primaryBorder,
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 999,
  },
  weekGoalText: {
    fontSize: 11,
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
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.bg,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekBubbleDone: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
    borderBottomWidth: 3.5,
  },
  weekBubbleRest: {
    backgroundColor: '#E8ECF2',
    borderColor: '#CBD5E1',
  },
  weekBubbleToday: {
    borderColor: COLORS.blue,
    backgroundColor: COLORS.blueSoft,
  },
  emptyDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#D4D4D4',
  },
  weekDayText: {
    fontSize: 11,
    fontWeight: '800',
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
  toolSquareCard: {
    ...DUO_CARD,
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 7,
  },
  pressedDown: {
    transform: [{ translateY: 2 }],
    borderBottomWidth: 2,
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
    fontSize: 11,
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
    borderWidth: 1.5,
    borderColor: COLORS.goldBorder,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeCountText: {
    fontSize: 11,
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
    fontWeight: '600',
  },
  popClose: {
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
    ...DUO_CARD,
    borderRadius: 18,
    width: '31%',
    flexGrow: 1,
    maxWidth: '33%',
    paddingVertical: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  badgeTileUnlocked: {
    borderColor: COLORS.goldBorder,
    borderBottomColor: COLORS.gold,
    backgroundColor: '#FFFDF6',
  },
  badgeTileSelected: {
    borderColor: COLORS.blue,
  },
  badgeName: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkStrong,
    marginTop: 6,
    textAlign: 'center',
  },
  badgeNameLocked: {
    color: COLORS.inkMuted,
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
    marginTop: 5,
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
    backgroundColor: COLORS.blue,
  },
  progNum: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.inkMuted,
  },
});
