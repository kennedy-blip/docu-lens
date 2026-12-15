import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ocrWordToPpm } from './OcrGeometry.js';

test('OCR word bounding boxes map to normalized page coordinates', () => {
  assert.deepEqual(ocrWordToPpm({ text: 'hello', confidence: 95, bbox: { x0: 10, y0: 20, x1: 110, y1: 220 } }, 200, 400, 3), { id: 'ocr-3', text: 'hello', confidence: 95, rect: { x0: 50000, y0: 50000, x1: 550000, y1: 550000 }, includeInTextLayer: false });
});

test('OCR geometry rejects invalid dimensions and drops empty boxes', () => {
  assert.throws(() => ocrWordToPpm({ bbox: { x0: 0, y0: 0, x1: 1, y1: 1 } }, 0, 1), /dimensions/);
  assert.equal(ocrWordToPpm({ bbox: { x0: 5, y0: 5, x1: 5, y1: 8 } }, 100, 100), null);
  assert.equal(ocrWordToPpm({ text: 'none' }, 100, 100), null);
});
