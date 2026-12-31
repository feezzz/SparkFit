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
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { formatFriendlyDate } from '../domain/dateUtils';
import { COLORS, DUO_CARD, HIT_SLOP_SM, TABULAR_NUMS } from '../theme/tokens';
import type { BodyWeightEntry, BodyWeightSummary } from '../types/fitness';
import { ConfirmDialogModal } from './ConfirmDialogModal';
import { ResponsiveModalSheet } from './ResponsiveShell';

interface BodyWeightCardProps {
  todayDate: string;
  entries: BodyWeightEntry[];
  summary: BodyWeightSummary;
  onUpsert: (input: { date?: string; weightKg: number; note?: string }) => void;
  onDelete: (idOrDate: string) => void;
}

function WeightTrendSvg({ trend }: { trend: BodyWeightEntry[] }) {
  const points = trend.slice(-14);
  if (points.length < 2) return null;

  const width = 300;
  const height = 84;
  const padX = 14;
  const padY = 12;
  const weights = points.map((p) => p.weightKg);
  const minW = Math.min(...weights);
  const maxW = Math.max(...weights);
  const span = Math.max(0.8, maxW - minW);

  const coords = points.map((p, idx) => {
    const x =
      padX + (points.length === 1 ? 0 : (idx / (points.length - 1)) * (width - padX * 2));
    const y = padY + (1 - (p.weightKg - minW) / span) * (height - padY * 2);
    return { x, y, entry: p };
  });

  const linePath = coords
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(
    height - padY + 4
  ).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(height - padY + 4).toFixed(1)} Z`;

  return (
    <View style={styles.chartWrap}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={COLORS.blue} stopOpacity="0.22" />
            <Stop offset="100%" stopColor={COLORS.blue} stopOpacity="0.01" />
          </LinearGradient>
        </Defs>
        <Path d={areaPath} fill="url(#weightAreaGrad)" />
        <Path
          d={linePath}
          fill="none"
          stroke={COLORS.blueDark}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {coords.map((pt, idx) => {
          const isLast = idx === coords.length - 1;
          return (
            <Circle
              key={pt.entry.id}
              cx={pt.x}
              cy={pt.y}
              r={isLast ? 4.5 : 3}
              fill={isLast ? COLORS.primary : COLORS.white}
              stroke={isLast ? COLORS.obsidian : COLORS.blueDark}
              strokeWidth={2}
            />
          );
        })}
      </Svg>
      <View style={styles.chartAxisRow}>
        <Text style={[styles.chartAxisText, TABULAR_NUMS]}>
          {points[0].date.slice(5)} · {points[0].weightKg}kg
        </Text>
        <Text style={[styles.chartAxisText, TABULAR_NUMS]}>
          最新 {points[points.length - 1].date.slice(5)} · {points[points.length - 1].weightKg}kg
        </Text>
      </View>
    </View>
  );
}

export function BodyWeightCard({
  todayDate,
  entries,
  summary,
  onUpsert,
  onDelete,
}: BodyWeightCardProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [weightDraft, setWeightDraft] = useState('65.0');
  const [noteDraft, setNoteDraft] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<BodyWeightEntry | null>(null);

  const todayEntry = useMemo(
    () => entries.find((e) => e.date === todayDate),
    [entries, todayDate]
  );

  const openLogModal = () => {
    const initialWeight = todayEntry?.weightKg ?? summary.latest?.weightKg ?? 65;
    setWeightDraft(initialWeight.toFixed(1));
    setNoteDraft(todayEntry?.note ?? '');
    setModalOpen(true);
  };

  const adjustDraft = (delta: number) => {
    const current = parseFloat(weightDraft);
    const base = Number.isFinite(current) ? current : 65;
    const next = Math.min(300, Math.max(20, Math.round((base + delta) * 10) / 10));
    setWeightDraft(next.toFixed(1));
  };

  const handleSave = () => {
    const parsed = parseFloat(weightDraft);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    onUpsert({
      date: todayDate,
      weightKg: parsed,
      note: noteDraft.trim() || undefined,
    });
    setModalOpen(false);
  };

  const deltaLabel =
    summary.deltaKg === null
      ? null
      : summary.deltaKg === 0
        ? '与上次持平'
        : summary.deltaKg > 0
          ? `↑ +${summary.deltaKg.toFixed(1)} kg`
          : `↓ ${summary.deltaKg.toFixed(1)} kg`;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View style={styles.iconDot}>
            <Ionicons name="scale" size={14} color={COLORS.blueDark} />
          </View>
          <Text style={styles.title}>体重记录</Text>
          {summary.totalRecords > 0 && (
            <View style={styles.countChip}>
              <Text style={[styles.countChipText, TABULAR_NUMS]}>{summary.totalRecords} 条</Text>
            </View>
          )}
        </View>

        <Pressable
          onPress={openLogModal}
          style={({ pressed }) => [styles.logBtn, pressed && { opacity: 0.82 }]}
          hitSlop={HIT_SLOP_SM}
          accessibilityRole="button"
          accessibilityLabel={todayEntry ? '更新今日体重' : '记录今日体重'}
        >
          <Ionicons name="add" size={15} color={COLORS.white} />
          <Text style={styles.logBtnText}>{todayEntry ? '更新今日' : '记体重'}</Text>
        </Pressable>
      </View>

      {summary.latest ? (
        <>
          <View style={styles.heroStatsRow}>
            <View style={styles.latestBlock}>
              <View style={styles.latestValueRow}>
                <Text style={[styles.latestNum, TABULAR_NUMS]}>
                  {summary.latest.weightKg.toFixed(1)}
                </Text>
                <Text style={styles.unit}>kg</Text>
              </View>
              <Text style={styles.latestDate}>
                {summary.latest.date === todayDate ? '今日已记录' : formatFriendlyDate(summary.latest.date)}
              </Text>
            </View>

            <View style={styles.metaColumn}>
              {deltaLabel && (
                <View
                  style={[
                    styles.deltaPill,
                    summary.deltaKg !== null && summary.deltaKg < 0
                      ? styles.deltaDown
                      : summary.deltaKg !== null && summary.deltaKg > 0
                        ? styles.deltaUp
                        : styles.deltaFlat,
                  ]}
                >
                  <Text
                    style={[
                      styles.deltaText,
                      TABULAR_NUMS,
                      summary.deltaKg !== null && summary.deltaKg < 0
                        ? { color: COLORS.duoGreenDark }
                        : summary.deltaKg !== null && summary.deltaKg > 0
                          ? { color: COLORS.primaryDark }
                          : { color: COLORS.inkSecondary },
                    ]}
                  >
                    {deltaLabel}
                  </Text>
                </View>
              )}

              <View style={styles.rangeRow}>
                <Text style={[styles.rangeText, TABULAR_NUMS]}>
                  最低 {summary.minWeightKg?.toFixed(1)} · 最高 {summary.maxWeightKg?.toFixed(1)}
                </Text>
              </View>
            </View>
          </View>

          <WeightTrendSvg trend={summary.trend} />

          {/* Recent 4 records preview */}
          <View style={styles.recentList}>
            {entries.slice(0, 4).map((item) => (
              <View key={item.id} style={styles.recentRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.recentDate}>{formatFriendlyDate(item.date)}</Text>
                  {item.note ? (
                    <Text style={styles.recentNote} numberOfLines={1}>
                      {item.note}
                    </Text>
                  ) : null}
                </View>
                <Text style={[styles.recentWeight, TABULAR_NUMS]}>
                  {item.weightKg.toFixed(1)} kg
                </Text>
                <Pressable
                  onPress={() => setDeleteTarget(item)}
                  style={({ pressed }) => [styles.delIconBtn, pressed && { opacity: 0.7 }]}
                  hitSlop={HIT_SLOP_SM}
                  accessibilityRole="button"
                  accessibilityLabel={`删除 ${item.date} 体重记录`}
                >
                  <Ionicons name="trash-outline" size={14} color={COLORS.inkMuted} />
                </Pressable>
              </View>
            ))}
          </View>
        </>
      ) : (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyDesc}>记录每日晨起体重，观察训练周期的体态趋势变化</Text>
        </View>
      )}

      {/* Weight Input Modal */}
      <Modal
        visible={modalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setModalOpen(false)}
      >
        <ResponsiveModalSheet>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Pressable onPress={() => setModalOpen(false)} style={styles.modalClose}>
                <Ionicons name="close" size={20} color={COLORS.inkStrong} />
              </Pressable>
              <Text style={styles.modalTitle}>记录体重（{formatFriendlyDate(todayDate)}）</Text>
              <View style={{ width: 36 }} />
            </View>

            <ScrollView contentContainerStyle={styles.modalContent}>
              <Text style={styles.fieldLabel}>当前体重 (kg)</Text>
              <View style={styles.stepperRow}>
                <Pressable
                  onPress={() => adjustDraft(-0.5)}
                  style={({ pressed }) => [styles.stepPill, pressed && { opacity: 0.75 }]}
                  accessibilityRole="button"
                  accessibilityLabel="减少 0.5 公斤"
                >
                  <Text style={styles.stepPillText}>-0.5</Text>
                </Pressable>
                <Pressable
                  onPress={() => adjustDraft(-0.1)}
                  style={({ pressed }) => [styles.stepPill, pressed && { opacity: 0.75 }]}
                  accessibilityRole="button"
                  accessibilityLabel="减少 0.1 公斤"
                >
                  <Text style={styles.stepPillText}>-0.1</Text>
                </Pressable>

                <TextInput
                  style={[styles.weightInput, TABULAR_NUMS]}
                  keyboardType="decimal-pad"
                  value={weightDraft}
                  onChangeText={(t) => setWeightDraft(t.replace(/[^0-9.]/g, ''))}
                  selectTextOnFocus
                  accessibilityLabel="体重数值"
                />

                <Pressable
                  onPress={() => adjustDraft(0.1)}
                  style={({ pressed }) => [styles.stepPill, pressed && { opacity: 0.75 }]}
                  accessibilityRole="button"
                  accessibilityLabel="增加 0.1 公斤"
                >
                  <Text style={styles.stepPillText}>+0.1</Text>
                </Pressable>
                <Pressable
                  onPress={() => adjustDraft(0.5)}
                  style={({ pressed }) => [styles.stepPill, pressed && { opacity: 0.75 }]}
                  accessibilityRole="button"
                  accessibilityLabel="增加 0.5 公斤"
                >
                  <Text style={styles.stepPillText}>+0.5</Text>
                </Pressable>
              </View>

              <Text style={styles.fieldLabel}>备注（可选）</Text>
              <TextInput
                style={styles.noteInput}
                placeholder="例如：晨起空腹、练后称重"
                placeholderTextColor={COLORS.inkMuted}
                value={noteDraft}
                onChangeText={setNoteDraft}
                maxLength={40}
                accessibilityLabel="体重备注"
              />

              <Pressable
                onPress={handleSave}
                style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.84 }]}
                accessibilityRole="button"
                accessibilityLabel="保存体重记录"
              >
                <Text style={styles.saveBtnText}>保存记录</Text>
              </Pressable>

              {entries.length > 0 && (
                <View style={styles.modalHistoryBlock}>
                  <Text style={styles.modalHistoryTitle}>全部体重记录（{entries.length}）</Text>
                  {entries.map((item) => (
                    <View key={item.id} style={styles.recentRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.recentDate}>{formatFriendlyDate(item.date)}</Text>
                        {item.note ? <Text style={styles.recentNote}>{item.note}</Text> : null}
                      </View>
                      <Text style={[styles.recentWeight, TABULAR_NUMS]}>
                        {item.weightKg.toFixed(1)} kg
                      </Text>
                      <Pressable
                        onPress={() => setDeleteTarget(item)}
                        style={styles.delIconBtn}
                        hitSlop={HIT_SLOP_SM}
                        accessibilityRole="button"
                        accessibilityLabel={`删除 ${item.date} 记录`}
                      >
                        <Ionicons name="trash-outline" size={14} color={COLORS.danger} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
          </View>
        </ResponsiveModalSheet>
      </Modal>

      <ConfirmDialogModal
        visible={Boolean(deleteTarget)}
        icon="trash"
        iconTone="danger"
        title="删除这条体重记录？"
        message={
          deleteTarget
            ? `确定删除 ${formatFriendlyDate(deleteTarget.date)}（${deleteTarget.weightKg.toFixed(1)} kg）的记录吗？`
            : ''
        }
        actions={[
          {
            label: '确认删除',
            tone: 'danger',
            onPress: () => {
              if (deleteTarget) onDelete(deleteTarget.id);
              setDeleteTarget(null);
            },
          },
        ]}
        onClose={() => setDeleteTarget(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...DUO_CARD,
    padding: 14,
    marginBottom: 14,
    borderBottomColor: COLORS.blueDark,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  iconDot: {
    width: 26,
    height: 26,
    borderRadius: 9,
    backgroundColor: COLORS.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  countChip: {
    backgroundColor: COLORS.cardSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  countChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  logBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.blueDark,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
  },
  logBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },
  heroStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  latestBlock: {
    gap: 2,
  },
  latestValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  latestNum: {
    fontSize: 30,
    fontWeight: '700',
    color: COLORS.inkStrong,
    lineHeight: 32,
  },
  unit: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  latestDate: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkMuted,
  },
  metaColumn: {
    alignItems: 'flex-end',
    gap: 5,
  },
  deltaPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  deltaDown: {
    backgroundColor: COLORS.duoGreenSoft,
  },
  deltaUp: {
    backgroundColor: COLORS.primarySoft,
  },
  deltaFlat: {
    backgroundColor: COLORS.cardSoft,
  },
  deltaText: {
    fontSize: 12,
    fontWeight: '700',
  },
  rangeRow: {
    backgroundColor: COLORS.bg,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  rangeText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.inkSecondary,
  },
  chartWrap: {
    backgroundColor: COLORS.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 8,
    marginBottom: 10,
  },
  chartAxisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  chartAxisText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.inkMuted,
  },
  recentList: {
    gap: 6,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.bg,
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  recentDate: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  recentNote: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.inkSecondary,
    marginTop: 1,
  },
  recentWeight: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.blueDark,
  },
  delIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWrap: {
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 12,
  },
  emptyDesc: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.inkSecondary,
    lineHeight: 18,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  modalHeader: {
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
  modalClose: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: COLORS.cardSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  modalContent: {
    padding: 16,
    paddingBottom: 36,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    marginBottom: 8,
    marginTop: 8,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
    width: '100%',
  },
  stepPill: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  stepPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  weightInput: {
    flex: 1,
    minWidth: 72,
    width: 0,
    minHeight: 48,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.blueDark,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.inkStrong,
  },
  noteInput: {
    backgroundColor: COLORS.white,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.inkStrong,
    marginBottom: 16,
  },
  saveBtn: {
    minHeight: 48,
    borderRadius: 15,
    backgroundColor: COLORS.duoGreen,
    borderBottomWidth: 4,
    borderBottomColor: COLORS.duoGreenDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.obsidian,
  },
  modalHistoryBlock: {
    marginTop: 22,
    gap: 8,
  },
  modalHistoryTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.inkStrong,
    marginBottom: 2,
  },
});
