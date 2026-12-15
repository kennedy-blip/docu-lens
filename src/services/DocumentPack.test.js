import { test } from 'node:test';
import assert from 'node:assert/strict';
import { packDocument, unpackDocument } from './DocumentPack.js';

test('document pack round-trips page images and redactions', async () => {
  const source = { title: 'Field notes', pages: [{ id: 'page_1', name: 'Receipt', width: 2, height: 1, blob: new Blob([new Uint8Array([1,2,3])], { type: 'image/png' }), redactions: [{ id: 'redact_1', rect: { x0: 100, y0: 200, x1: 900000, y1: 800000 } }], ocrText: 'Recognized receipt text', ocrStatus: 'complete', ocrWords: [{ id: 'ocr-0', text: 'Receipt', confidence: 99, rect: { x0: 100, y0: 200, x1: 900000, y1: 800000 }, includeInTextLayer: false }] }] };
  const bytes = await packDocument(source);
  const restored = await unpackDocument(bytes);
  assert.equal(restored.title, 'Field notes');
  assert.equal(restored.pages.length, 1);
  assert.equal(restored.pages[0].name, 'Receipt');
  assert.equal(restored.pages[0].blob.type, 'image/png');
  assert.deepEqual([...new Uint8Array(await restored.pages[0].blob.arrayBuffer())], [1,2,3]);
  assert.deepEqual(restored.pages[0].redactions, source.pages[0].redactions);
  assert.equal(restored.pages[0].ocrText, 'Recognized receipt text');
  assert.equal(restored.pages[0].ocrWords[0].text, 'Receipt');
});

test('document pack rejects invalid geometry and unsupported assets', async () => {
  const base = { id: 'p1', width: 10, height: 10, blob: new Blob(['x'], { type: 'image/png' }) };
  await assert.rejects(packDocument({ pages: [{ ...base, redactions: [{ id: 'r1', rect: { x0: 10, y0: 10, x1: 9, y1: 20 } }] }] }), /geometry/);
  await assert.rejects(packDocument({ pages: [{ ...base, blob: new Blob(['x'], { type: 'text/plain' }) }] }), /Unsupported/);
});

test('document pack rejects damaged archives and invalid format manifests', async () => {
  await assert.rejects(unpackDocument(new Uint8Array([1,2,3])), /damaged|invalid/i);
});
