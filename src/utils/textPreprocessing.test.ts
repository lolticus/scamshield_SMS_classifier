import test from 'node:test';
import assert from 'node:assert/strict';
import { preprocessSmsText } from './textPreprocessing';
import { computeDocumentBowVector, summarizeBagOfWords } from './bagOfWords';
import type { ParsedDatasetRow } from '../types/dataset';

test('preprocessSmsText lowercases, strips punctuation, normalizes whitespace, and tokenizes', () => {
  const trace = preprocessSmsText('  URGENT!! Call 0800-123-456 NOW, win £500!  ');
  assert.equal(trace.lowercased, '  urgent!! call 0800-123-456 now, win £500!  ');
  assert.deepEqual(trace.tokens, ['urgent', 'call', '0800', '123', '456', 'now', 'win', '500']);
});

test('summarizeBagOfWords computes exact vocabulary size and token frequencies', () => {
  const rows: ParsedDatasetRow[] = [
    { rowNumber: 1, label: 'spam', rawMessage: 'Win free cash now', tokens: ['win', 'free', 'cash', 'now'] },
    { rowNumber: 2, label: 'ham', rawMessage: 'See you now at library', tokens: ['see', 'you', 'now', 'at', 'library'] },
    { rowNumber: 3, label: 'spam', rawMessage: 'Free entry free cash', tokens: ['free', 'entry', 'free', 'cash'] },
  ];

  const bow = summarizeBagOfWords(rows, 5);
  assert.equal(bow.vocabularySize, 9);
  assert.equal(bow.totalTokenCount, 13);
  assert.equal(bow.topTokens[0].token, 'free');
  assert.equal(bow.topTokens[0].totalCount, 3);
  assert.equal(bow.topTokens[0].spamCount, 3);
  assert.equal(bow.topTokens[0].hamCount, 0);

  const vector = computeDocumentBowVector(rows[2].tokens, bow.topTokens);
  const freeEntry = vector.find((entry) => entry.token === 'free');
  assert.equal(freeEntry?.documentFrequency, 2);
  assert.equal(freeEntry?.datasetTotalFrequency, 3);
});
