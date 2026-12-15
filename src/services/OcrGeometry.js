export function ocrWordToPpm(word, width, height, index = 0) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0) throw new RangeError('Page dimensions must be positive safe integers');
  const box = word?.bbox;
  if (!box || !['x0','y0','x1','y1'].every(k => Number.isFinite(box[k]))) return null;
  const clamp = (v, max) => Math.max(0, Math.min(1000000, Math.round(v / max * 1000000)));
  const rect = { x0: clamp(box.x0, width), y0: clamp(box.y0, height), x1: clamp(box.x1, width), y1: clamp(box.y1, height) };
  if (rect.x1 <= rect.x0 || rect.y1 <= rect.y0) return null;
  return { id: 'ocr-' + index, text: String(word.text || ''), confidence: Number.isFinite(word.confidence) ? word.confidence : null, rect, includeInTextLayer: false };
}
