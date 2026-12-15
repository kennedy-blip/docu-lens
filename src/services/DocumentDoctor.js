import { normalizeRectPpm, rectsIntersectPpm } from './DocumentAuditMirror.js';
export function auditDocument(pages) {
  const issues = [], seen = new Set();
  if (!Array.isArray(pages)) return [{ rule_id: 'DOCUMENT_PAGES_INVALID', severity: 'CRITICAL', description: 'Document pages must be an array.' }];
  if (!pages.length) issues.push({ rule_id: 'DOCUMENT_EMPTY', severity: 'WARNING', description: 'The document has no pages.' });
  for (const page of pages) {
    const id = String(page?.id ?? 'unknown');
    if (seen.has(id)) issues.push({ rule_id: 'PAGE_ID_DUPLICATE', severity: 'CRITICAL', page_id: id, description: 'Page identifiers must be unique.' });
    seen.add(id);
    if (!Number.isSafeInteger(page?.width) || !Number.isSafeInteger(page?.height) || page.width < 1 || page.height < 1) {
      issues.push({ rule_id: 'PAGE_GEOMETRY_INVALID', severity: 'CRITICAL', page_id: id, description: 'Page dimensions must be positive safe integers.' });
    }
    if (!page?.blob || typeof page.blob.size !== 'number' || page.blob.size <= 0) {
      issues.push({ rule_id: 'PAGE_IMAGE_MISSING', severity: 'CRITICAL', page_id: id, description: 'The page image is missing or empty.' });
    }
    for (const item of page?.redactions || []) {
      try { const q = item.rect; if (!q || !['x0','y0','x1','y1'].every(k => Number.isSafeInteger(q[k]) && q[k] >= 0 && q[k] <= 1000000)) throw new Error('out of bounds'); normalizeRectPpm(q); }
      catch { issues.push({ rule_id: 'REDACTION_GEOMETRY_INVALID', severity: 'CRITICAL', page_id: id, subject_id: String(item?.id ?? ''), description: 'A redaction region has invalid or out-of-bounds geometry.' }); }
    }
    for (const word of page?.ocrWords || []) {
      try { const q = word.rect; if (!q || !['x0','y0','x1','y1'].every(k => Number.isSafeInteger(q[k]) && q[k] >= 0 && q[k] <= 1000000)) throw new Error('out of bounds'); normalizeRectPpm(q); }
      catch { issues.push({ rule_id: 'OCR_WORD_GEOMETRY_INVALID', severity: 'CRITICAL', page_id: id, subject_id: String(word?.id ?? ''), description: 'An OCR word has invalid geometry.' }); continue; }
      if (word.includeInTextLayer) {
        for (const redaction of page?.redactions || []) {
          try {
            if (rectsIntersectPpm(word.rect, redaction.rect)) issues.push({ rule_id: 'OCR_REDACTION_COLLISION', severity: 'CRITICAL', page_id: id, subject_id: String(word.id ?? ''), description: 'An OCR word selected for the text layer intersects a redaction.' });
          } catch {}
        }
      }
    }
    if (page?.ocrStatus === 'stale') issues.push({ rule_id: 'OCR_STALE', severity: 'WARNING', page_id: id, description: 'OCR results may no longer match the edited page image.' });
  }
  const rank = { CRITICAL: 0, WARNING: 1, INFO: 2 };
  return issues.sort((a,b) => (rank[a.severity] - rank[b.severity]) || [a.rule_id,a.page_id || '',a.subject_id || ''].join('|').localeCompare([b.rule_id,b.page_id || '',b.subject_id || ''].join('|')));
}
