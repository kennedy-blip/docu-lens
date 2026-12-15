import { aHash64 } from './DocumentAuditMirror.js';

export async function fingerprintPage(blob) {
  if (!(blob instanceof Blob) || !blob.size) throw new Error('A non-empty page image is required');
  const bitmap = await createImageBitmap(blob);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 8;
    canvas.height = 8;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Canvas pixel access is unavailable');
    context.drawImage(bitmap, 0, 0, 8, 8);
    const pixels = context.getImageData(0, 0, 8, 8).data;
    const luma = [];
    for (let i = 0; i < pixels.length; i += 4) luma.push(Math.round(0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]));
    return aHash64(luma);
  } finally {
    bitmap.close();
  }
}
