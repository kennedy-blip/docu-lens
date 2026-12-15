import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyOcrConfidence, summarizeOcrQuality, getOcrReviewWords } from './OcrQuality.js';

test('classifies confidence conservatively and treats invalid values as unknown', () => {
  assert.equal(classifyOcrConfidence(95), 'high');
  assert.equal(classifyOcrConfidence(70), 'review');
  assert.equal(classifyOcrConfidence(59.9), 'low');
  for (const value of [null, NaN, -1, 101, '90']) assert.equal(classifyOcrConfidence(value), 'unknown');
});

test('summarizes recognized words without dropping uncertain words', () => {
  const summary = summarizeOcrQuality([
    { text: 'clear', confidence: 96 }, { text: 'maybe', confidence: 72 },
    { text: 'unclear', confidence: 22 }, { text: 'legacy', confidence: null },
    { text: '   ', confidence: 1 }
  ]);
  assert.deepEqual(summary, { total: 4, low: 1, review: 1, high: 1, unknown: 1, needsReview: 3 });
});

test('returns low, medium, and unknown words for human review', () => {
  const words = [{ text: 'sure', confidence: 99 }, { text: 'check', confidence: 80 }, { text: 'bad', confidence: 10 }, { text: 'old', confidence: null }];
  assert.deepEqual(getOcrReviewWords(words).map(word => [word.text, word.quality]), [
    ['check', 'review'], ['bad', 'low'], ['old', 'unknown']
  ]);
});
