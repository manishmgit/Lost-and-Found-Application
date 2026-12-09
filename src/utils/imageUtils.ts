import { Platform } from 'react-native';
import { LocalImageInput } from '../types/models';

const MAX_WEB_DIMENSION = 1200;
const WEB_JPEG_QUALITY = 0.78;

function compressImageOnWeb(uri: string): Promise<string> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      resolve(uri);
      return;
    }

    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        let targetWidth = img.naturalWidth || img.width || 800;
        let targetHeight = img.naturalHeight || img.height || 600;

        if (targetWidth > MAX_WEB_DIMENSION || targetHeight > MAX_WEB_DIMENSION) {
          const ratio = Math.min(MAX_WEB_DIMENSION / targetWidth, MAX_WEB_DIMENSION / targetHeight);
          targetWidth = Math.max(1, Math.round(targetWidth * ratio));
          targetHeight = Math.max(1, Math.round(targetHeight * ratio));
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(uri);
          return;
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        const compressed = canvas.toDataURL('image/jpeg', WEB_JPEG_QUALITY);
        resolve(compressed || uri);
      } catch {
        resolve(uri);
      }
    };
    img.onerror = () => {
      resolve(uri);
    };
    img.src = uri;
  });
}

export async function prepareImageForLocalStore(image: LocalImageInput): Promise<string> {
  if (Platform.OS === 'web') {
    return compressImageOnWeb(image.uri);
  }

  if (image.base64) {
    const mime = image.mimeType || 'image/jpeg';
    return `data:${mime};base64,${image.base64}`;
  }

  return image.uri;
}

export async function prepareImageBlobForUpload(
  image: LocalImageInput
): Promise<{ blob: Blob | ArrayBuffer; contentType: string; extension: string }> {
  const contentType = image.mimeType || 'image/jpeg';
  const extension = contentType.includes('png')
    ? 'png'
    : contentType.includes('webp')
      ? 'webp'
      : 'jpg';

  if (Platform.OS === 'web') {
    const compressedDataUrl = await compressImageOnWeb(image.uri);
    const response = await fetch(compressedDataUrl);
    const blob = await response.blob();
    return {
      blob,
      contentType: blob.type || 'image/jpeg',
      extension: (blob.type || '').includes('png') ? 'png' : 'jpg',
    };
  }

  const response = await fetch(image.uri);
  const arrayBuffer = await response.arrayBuffer();
  return {
    blob: arrayBuffer,
    contentType,
    extension,
  };
}
