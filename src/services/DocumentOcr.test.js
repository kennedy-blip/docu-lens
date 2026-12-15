import test from 'node:test';
import assert from 'node:assert/strict';
import { recognizePageWithDetection, recognizeDocumentPages } from './DocumentOcr.js';

const page = (id) => ({ id, blob: new Blob(['image']), width: id === 'one' ? 101 : id === 'two' ? 102 : 103, height: 100 });

test('automatically detects Swahili and reruns OCR with the Swahili model', async () => {
  const calls = [];
  const result = await recognizePageWithDetection(page('sw'), {
    recognizePage: async (...args) => {
      calls.push(args[4]);
      return { text: args[4] === 'eng' ? 'Habari yako. Tunazungumza Kiswahili kila siku.' : 'Habari yako.', words: [] };
    }
  });
  assert.deepEqual(calls, ['eng', 'swa']);
  assert.equal(result.language, 'swa');
  assert.equal(result.detectionStatus, 'detected');
});

test('keeps the first OCR pass when English is detected', async () => {
  const calls = [];
  const result = await recognizePageWithDetection(page('en'), {
    recognizePage: async (...args) => {
      calls.push(args[4]);
      return { text: 'This is a sufficiently long English document sample for detection.', words: [] };
    }
  });
  assert.deepEqual(calls, ['eng']);
  assert.equal(result.language, 'eng');
});

test('uses manual fallback when automatic detection is uncertain', async () => {
  const calls = [];
  const result = await recognizePageWithDetection(page('unclear'), {
    fallbackLanguage: 'fra',
    recognizePage: async (...args) => {
      calls.push(args[4]);
      return { text: 'short', words: [] };
    }
  });
  assert.deepEqual(calls, ['eng', 'fra']);
  assert.equal(result.language, 'fra');
  assert.equal(result.detectionStatus, 'insufficient-text');
});

test('recognizes mixed-language documents independently per page and continues after a page error', async () => {
  const languages = ['swa', 'eng'];
  let index = 0;
  const results = await recognizeDocumentPages([page('one'), page('two'), page('three')], {
    recognizePage: async (_blob, _width, _height, _progress, language) => {
      const current = index++;
      if (current === 2) throw new Error('bad image');
      const text = current === 0
        ? 'Habari yako. Tunazungumza Kiswahili kila siku.'
        : 'This document contains enough English words to identify the language.';
      return { text, words: [] };
    },
    onPageStart: () => {}
  });
  assert.equal(results[0].language, languages[0]);
  assert.equal(results[1].language, languages[1]);
  assert.equal(results[2].status, 'failed');
});
