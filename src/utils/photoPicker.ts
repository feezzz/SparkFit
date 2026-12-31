import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

export type PickPhotoResult =
  | { ok: true; uri: string; width?: number; height?: number }
  | { ok: false; cancelled?: boolean; error?: string };

const MAX_DIMENSION = 1080;
const JPEG_QUALITY = 0.74;

function compressWebImageFile(file: File): Promise<PickPhotoResult> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve({ ok: false, error: '读取图片失败，请重试。' });
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        resolve({ ok: false, error: '未能读取到有效图片内容。' });
        return;
      }

      if (typeof Image === 'undefined' || typeof document === 'undefined') {
        resolve({ ok: true, uri: rawDataUrl });
        return;
      }

      const img = new Image();
      img.onerror = () => resolve({ ok: true, uri: rawDataUrl });
      img.onload = () => {
        try {
          const origW = img.naturalWidth || img.width || 800;
          const origH = img.naturalHeight || img.height || 800;
          const scale = Math.min(1, MAX_DIMENSION / Math.max(origW, origH));
          const targetW = Math.max(1, Math.round(origW * scale));
          const targetH = Math.max(1, Math.round(origH * scale));

          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve({ ok: true, uri: rawDataUrl, width: origW, height: origH });
            return;
          }
          ctx.drawImage(img, 0, 0, targetW, targetH);
          const compressed = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
          resolve({ ok: true, uri: compressed, width: targetW, height: targetH });
        } catch {
          resolve({ ok: true, uri: rawDataUrl });
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function pickWebPhoto(source: 'camera' | 'library'): Promise<PickPhotoResult> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve({ ok: false, error: '当前环境不支持选择图片。' });
      return;
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    if (source === 'camera') {
      input.setAttribute('capture', 'environment');
    }

    let settled = false;
    const finish = (result: PickPhotoResult) => {
      if (settled) return;
      settled = true;
      input.remove();
      resolve(result);
    };

    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        finish({ ok: false, cancelled: true });
        return;
      }
      compressWebImageFile(file).then(finish);
    };

    input.oncancel = () => finish({ ok: false, cancelled: true });
    input.style.display = 'none';
    document.body.appendChild(input);
    input.click();
  });
}

export async function pickCheckInPhoto(
  source: 'camera' | 'library'
): Promise<PickPhotoResult> {
  if (Platform.OS === 'web') {
    return pickWebPhoto(source);
  }

  try {
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        return { ok: false, error: '请在系统设置中开启相机权限后再拍照打卡。' };
      }
      const res = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: JPEG_QUALITY,
        allowsEditing: false,
      });
      if (res.canceled || !res.assets?.[0]?.uri) {
        return { ok: false, cancelled: true };
      }
      const asset = res.assets[0];
      return { ok: true, uri: asset.uri, width: asset.width, height: asset.height };
    }

    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      return { ok: false, error: '请在系统设置中开启相册权限后再选择打卡照片。' };
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: JPEG_QUALITY,
      allowsEditing: false,
    });
    if (res.canceled || !res.assets?.[0]?.uri) {
      return { ok: false, cancelled: true };
    }
    const asset = res.assets[0];
    return { ok: true, uri: asset.uri, width: asset.width, height: asset.height };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : '获取照片失败，请重试。',
    };
  }
}
