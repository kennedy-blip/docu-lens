import { test } from 'node:test';
import assert from 'node:assert/strict';
import { auditDocument } from './DocumentDoctor.js';

test('document doctor identifies duplicate ids, invalid dimensions, and missing images', () => {
  const page = { id: 'same', width: 0, height: 12, blob: null, redactions: [] };
  const issues = auditDocument([page, { ...page }]);
  assert.ok(issues.some(x => x.rule_id === 'PAGE_ID_DUPLICATE'));
  assert.ok(issues.some(x => x.rule_id === 'PAGE_GEOMETRY_INVALID'));
  assert.ok(issues.some(x => x.rule_id === 'PAGE_IMAGE_MISSING'));
  assert.equal(issues[0].severity, 'CRITICAL');
});

test('document doctor blocks invalid redaction and OCR geometry', () => {
  const page = { id: 'p1', width: 100, height: 100, blob: { size: 10 }, redactions: [{ id: 'r1', rect: { x0: 5, y0: 5, x1: 4, y1: 8 } }], ocrWords: [{ id: 'w1', rect: { x0: 100, y0: 100, x1: 100, y1: 100 }, includeInTextLayer: true }] };
  const ids = auditDocument([page]).map(x => x.rule_id);
  assert.ok(ids.includes('REDACTION_GEOMETRY_INVALID'));
  assert.ok(ids.includes('OCR_WORD_GEOMETRY_INVALID'));
});

test('document doctor reports stale OCR and empty documents', () => {
  assert.equal(auditDocument([])[0].rule_id, 'DOCUMENT_EMPTY');
  const page = { id: 'p1', width: 10, height: 10, blob: { size: 1 }, ocrStatus: 'stale' };
  assert.ok(auditDocument([page]).some(x => x.rule_id === 'OCR_STALE'));
});

test('document doctor detects OCR words crossing redaction regions', () => {
  const page = { id: 'p1', width: 10, height: 10, blob: { size: 1 }, redactions: [{ id: 'r1', rect: { x0: 100000, y0: 100000, x1: 500000, y1: 500000 } }], ocrWords: [{ id: 'w1', rect: { x0: 400000, y0: 400000, x1: 600000, y1: 600000 }, includeInTextLayer: true }] };
  assert.ok(auditDocument([page]).some(x => x.rule_id === 'OCR_REDACTION_COLLISION'));
});
