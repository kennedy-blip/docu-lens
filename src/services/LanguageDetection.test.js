import test from 'node:test';
import assert from 'node:assert/strict';
import { detectDocumentLanguage } from './LanguageDetection.js';

test('detects Swahili text and maps it to the Tesseract swa model', () => {
  const result = detectDocumentLanguage('Habari yako? Ninapenda kusoma vitabu na kujifunza lugha ya Kiswahili. Tunaishi Kenya na tunazungumza Kiswahili kila siku.');
  assert.equal(result.language, 'swa');
  assert.equal(result.name, 'Swahili');
  assert.equal(result.status, 'detected');
});

test('detects English text', () => {
  const result = detectDocumentLanguage('This document contains several sentences written in English. The reader can review the information and save the final document.');
  assert.equal(result.language, 'eng');
});

test('does not guess when there is too little text', () => {
  const result = detectDocumentLanguage('Habari');
  assert.equal(result.language, null);
  assert.equal(result.status, 'insufficient-text');
});
