import test from 'node:test';
import assert from 'node:assert/strict';
import { wordIntersectsRedaction, wordToPdfPlacement } from './PdfTextLayer.js';

test('OCR word overlapping a redaction is excluded from searchable text', () => {
  const word = { rect: { x0: 100, y0: 100, x1: 300, y1: 250 } };
  assert.equal(wordIntersectsRedaction(word, [{ rect: { x0: 250, y0: 120, x1: 500, y1: 400 } }]), true);
  assert.equal(wordIntersectsRedaction(word, [{ rect: { x0: 301, y0: 120, x1: 500, y1: 400 } }]), false);
});

test('malformed OCR or redaction geometry fails closed', () => {
  assert.equal(wordIntersectsRedaction({ text: 'secret' }, []), true);
  assert.equal(wordIntersectsRedaction({ rect: { x0: 0, y0: 0, x1: 10, y1: 10 } }, [{ rect: {} }]), true);
  assert.equal(wordToPdfPlacement({ rect: { x0: -1, y0: 0, x1: 10, y1: 10 } }, 600, 800), null);
});

test('OCR geometry maps top-left image coordinates into PDF coordinates', () => {
  assert.deepEqual(wordToPdfPlacement({ rect: { x0: 100000, y0: 200000, x1: 300000, y1: 250000 } }, 600, 800), {
    x: 60, y: 600, size: 46
  });
});
