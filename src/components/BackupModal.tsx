import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getTodayDateString } from '../domain/dateUtils';
import { COLORS, SHADOW_CARD } from '../theme/tokens';
import { exportJsonBackupFile, pickJsonBackupFile } from '../utils/backupIO';
import { ResponsiveModalSheet } from './ResponsiveShell';

interface BackupModalProps {
  visible: boolean;
  onExportJson: () => string;
  onImportJson: (rawJson: string) => { ok: true } | { ok: false; error: string };
  onClose: () => void;
}

export function BackupModal({
  visible,
  onExportJson,
  onImportJson,
  onClose,
}: BackupModalProps) {
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [pasteText, setPasteText] = useState('');
  const [showManual, setShowManual] = useState(false);
  const [exportedPreview, setExportedPreview] = useState('');

  const handleExportFile = async () => {
    const json = onExportJson();
    setExportedPreview(json);
    const result = await exportJsonBackupFile(json, getTodayDateString());
    setStatusMsg({ type: result.ok ? 'success' : 'error', text: result.message });
  };

  const handleImportFile = async () => {
    const picked = await pickJsonBackupFile();
    if (!picked.ok) {
      if (!picked.cancelled && picked.error) {
        setStatusMsg({ type: 'error', text: picked.error });
      }
      return;
    }
    const res = onImportJson(picked.text);
    if (res.ok) {
      setStatusMsg({
        type: 'success',
        text: `已成功从「${picked.fileName}」恢复全部打卡记录、计划与徽章！`,
      });
    } else {
      setStatusMsg({ type: 'error', text: res.error });
    }
  };

  const handleImportPasted = () => {
    const res = onImportJson(pasteText);
    if (res.ok) {
      setPasteText('');
      setStatusMsg({ type: 'success', text: '已成功通过 JSON 文本恢复全部数据！' });
    } else {
      setStatusMsg({ type: 'error', text: res.error });
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <ResponsiveModalSheet>
        <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={COLORS.ink} />
          </Pressable>
          <Text style={styles.title}>本地数据备份与恢复</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.infoBanner}>
            <Ionicons name="shield-checkmark" size={20} color={COLORS.successDark} />
            <Text style={styles.infoText}>
              你的所有健身计划、自定义动作、打卡日历和成就徽章都纯本地保存在手机中，零服务器成本、完全离线可用。换手机前导出一次 JSON 文件即可完整迁移。
            </Text>
          </View>

          {statusMsg && (
            <View
              style={[
                styles.statusBox,
                statusMsg.type === 'success' ? styles.statusSuccess : styles.statusError,
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  statusMsg.type === 'success'
                    ? { color: COLORS.successDark }
                    : { color: COLORS.danger },
                ]}
              >
                {statusMsg.type === 'success' ? '✅ ' : '⚠️ '}
                {statusMsg.text}
              </Text>
            </View>
          )}

          {/* Primary Export Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>📤 导出备份文件</Text>
            <Text style={styles.cardDesc}>
              打包当前全部记录为标准 JSON 文件，可保存到手机文件管理、网盘或发给自己微信留存。
            </Text>
            <Pressable onPress={handleExportFile} style={styles.primaryBtn}>
              <Ionicons name="download-outline" size={18} color={COLORS.white} />
              <Text style={styles.primaryBtnText}>一键导出 JSON 备份</Text>
            </Pressable>
          </View>

          {/* Primary Import Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>📥 导入恢复数据</Text>
            <Text style={styles.cardDesc}>
              选择之前导出的「sparkfit-backup-*.json」文件。导入前会自动校验格式，损坏文件绝不会覆盖现有数据。
            </Text>
            <Pressable onPress={handleImportFile} style={styles.secondaryBtn}>
              <Ionicons name="folder-open-outline" size={18} color={COLORS.ink} />
              <Text style={styles.secondaryBtnText}>选择本地备份文件恢复</Text>
            </Pressable>
          </View>

          {/* Collapsible Manual Copy/Paste Fallback */}
          <Pressable
            onPress={() => {
              if (!showManual) setExportedPreview(onExportJson());
              setShowManual((v) => !v);
            }}
            style={styles.manualToggle}
          >
            <Text style={styles.manualToggleText}>
              {showManual ? '收起手动 JSON 文本工具 ▲' : '展开手动 JSON 文本复制/粘贴工具 ▼'}
            </Text>
          </Pressable>

          {showManual && (
            <View style={styles.card}>
              <Text style={styles.subLabel}>当前数据 JSON 预览（可全选复制）</Text>
              <TextInput
                style={styles.jsonBox}
                multiline
                editable={false}
                value={exportedPreview}
              />

              <Text style={[styles.subLabel, { marginTop: 14 }]}>粘贴备份 JSON 并恢复</Text>
              <TextInput
                style={styles.jsonBox}
                multiline
                placeholder='在此粘贴完整的 {"appName": "SparkFit", ...} 备份内容'
                placeholderTextColor={COLORS.inkMuted}
                value={pasteText}
                onChangeText={setPasteText}
              />
              <Pressable onPress={handleImportPasted} style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>校验并恢复粘贴的 JSON</Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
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
  content: {
    padding: 16,
    paddingBottom: 40,
    gap: 14,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORS.successSoft,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#14532D',
    lineHeight: 19,
  },
  statusBox: {
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
  },
  statusSuccess: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.successBorder,
  },
  statusError: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: '#FECACA',
  },
  statusText: {
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 19,
  },
  card: {
    ...SHADOW_CARD,
    padding: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.ink,
  },
  cardDesc: {
    fontSize: 13,
    color: COLORS.inkSecondary,
    lineHeight: 19,
    marginTop: 5,
    marginBottom: 14,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 13,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.primaryDark,
  },
  primaryBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.bg,
    borderRadius: 14,
    paddingVertical: 13,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
  },
  secondaryBtnText: {
    color: COLORS.ink,
    fontSize: 14,
    fontWeight: '800',
  },
  manualToggle: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  manualToggleText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.inkSecondary,
  },
  subLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSecondary,
    marginBottom: 6,
  },
  jsonBox: {
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    minHeight: 100,
    maxHeight: 150,
    fontSize: 11,
    color: COLORS.ink,
    textAlignVertical: 'top',
    marginBottom: 10,
  },
});
