export const OCR_LOW_CONFIDENCE_THRESHOLD = 60;
export const OCR_REVIEW_CONFIDENCE_THRESHOLD = 85;

export function classifyOcrConfidence(value) {
  if (!Number.isFinite(value) || value < 0 || value > 100) return 'unknown';
  if (value < OCR_LOW_CONFIDENCE_THRESHOLD) return 'low';
  if (value < OCR_REVIEW_CONFIDENCE_THRESHOLD) return 'review';
  return 'high';
}

export function summarizeOcrQuality(words = []) {
  const summary = { total: 0, low: 0, review: 0, high: 0, unknown: 0 };
  for (const word of words) {
    if (!String(word?.text || '').trim()) continue;
    summary.total += 1;
    summary[classifyOcrConfidence(word.confidence)] += 1;
  }
  summary.needsReview = summary.low + summary.review + summary.unknown;
  return summary;
}

export function getOcrReviewWords(words = []) {
  return words.filter(word => {
    const quality = classifyOcrConfidence(word?.confidence);
    return quality === 'low' || quality === 'review' || quality === 'unknown';
  }).map(word => ({ ...word, quality: classifyOcrConfidence(word?.confidence) }));
}
