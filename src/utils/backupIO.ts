import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

export async function exportJsonBackupFile(
  jsonText: string,
  dateStamp: string
): Promise<{ ok: boolean; message: string }> {
  const filename = `sparkfit-backup-${dateStamp}.json`;

  if (Platform.OS === 'web') {
    try {
      const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return { ok: true, message: `已下载备份文件：${filename}` };
    } catch {
      return { ok: false, message: '浏览器导出失败，你可以直接复制下方 JSON 文本保存。' };
    }
  }

  try {
    const file = new File(Paths.cache, filename);
    if (file.exists) {
      file.delete();
    }
    file.create({ overwrite: true });
    file.writeSync(jsonText);

    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(file.uri, {
        mimeType: 'application/json',
        dialogTitle: '保存燃力打卡备份文件',
        UTI: 'public.json',
      });
      return { ok: true, message: '已调起系统分享，请保存到本地文件或微信收藏。' };
    }
    return { ok: true, message: `已写入本地缓存：${filename}` };
  } catch (err) {
    console.warn('[SparkFit] Native export failed:', err);
    return { ok: false, message: '导出文件时出错，你可以直接复制下方 JSON 文本保存。' };
  }
}

export async function pickJsonBackupFile(): Promise<
  { ok: true; text: string; fileName: string } | { ok: false; cancelled?: boolean; error?: string }
> {
  if (Platform.OS === 'web') {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,application/json';
      input.onchange = () => {
        const picked = input.files?.[0];
        if (!picked) {
          resolve({ ok: false, cancelled: true });
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          resolve({
            ok: true,
            text: typeof reader.result === 'string' ? reader.result : '',
            fileName: picked.name,
          });
        };
        reader.onerror = () => resolve({ ok: false, error: '读取文件失败，请重试。' });
        reader.readAsText(picked, 'utf-8');
      };
      input.click();
    });
  }

  try {
    const res = await DocumentPicker.getDocumentAsync({
      type: ['application/json', 'text/plain', '*/*'],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (res.canceled || !res.assets || res.assets.length === 0) {
      return { ok: false, cancelled: true };
    }
    const asset = res.assets[0];
    const file = new File(asset.uri);
    const text = await file.text();
    return { ok: true, text, fileName: asset.name ?? 'backup.json' };
  } catch (err) {
    console.warn('[SparkFit] Native file import failed:', err);
    return { ok: false, error: '读取所选文件失败，请尝试粘贴备份文本导入。' };
  }
}
