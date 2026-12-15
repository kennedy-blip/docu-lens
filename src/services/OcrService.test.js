import test from 'node:test';
import assert from 'node:assert/strict';
import { OCR_LANGUAGES, recognizePage } from './OcrService.js';

test('exposes only bundled OCR language codes', () => {
  assert.deepEqual(OCR_LANGUAGES, { eng: 'English', deu: 'German', fra: 'French', spa: 'Spanish', swa: 'Swahili' });
});

test('rejects an unsupported OCR language before starting a worker', async () => {
  await assert.rejects(recognizePage(new Blob(['image']), 10, 10, () => {}, 'ita'), /Unsupported OCR language/);
});
