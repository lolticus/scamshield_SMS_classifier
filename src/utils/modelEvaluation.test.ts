import test from 'node:test';
import assert from 'node:assert/strict';
import type { ParsedDatasetRow } from '../types/dataset';
import { evaluateModelOnTestSet } from './modelEvaluation';
import { trainNaiveBayes } from './naiveBayes';
import { preprocessSmsText } from './textPreprocessing';

function buildRows(pairs: Array<['ham' | 'spam', string]>): ParsedDatasetRow[] {
  return pairs.map(([label, rawMessage], idx) => ({
    rowNumber: idx + 1,
    label,
    rawMessage,
    tokens: preprocessSmsText(rawMessage).tokens,
  }));
}

test('evaluateModelOnTestSet computes exact TP, TN, FP, FN and classification metrics', () => {
  const trainDataset = buildRows([
    ['ham', 'library study group at campus quad'],
    ['ham', 'calculus lecture notes for tomorrow'],
    ['ham', 'meeting at engineering hall'],
    ['ham', 'coffee near student union'],
    ['spam', 'urgent free cash prize claim now'],
    ['spam', 'win voucher prize reply now'],
    ['spam', 'free tuition cash bonus claim'],
    ['spam', 'reply win urgent cash prize'],
  ]);

  const { model } = trainNaiveBayes(trainDataset, 42);

  // Hand-crafted held-out test rows that induce 1 TP, 1 TN, 1 FP, 1 FN
  const customTestRows = buildRows([
    ['spam', 'urgent free cash prize claim now'], // TP
    ['ham', 'campus library study group'], // TN
    ['ham', 'urgent free cash prize claim now'], // FP (ham text with spam tokens)
    ['spam', 'library study group meeting'], // FN (spam text with ham tokens)
  ]);

  const evalResult = evaluateModelOnTestSet(model, customTestRows);
  assert.equal(evalResult.totalTestCount, 4);
  assert.equal(evalResult.confusion.truePositives, 1);
  assert.equal(evalResult.confusion.trueNegatives, 1);
  assert.equal(evalResult.confusion.falsePositives, 1);
  assert.equal(evalResult.confusion.falseNegatives, 1);
  assert.equal(evalResult.accuracy, 0.5);
  assert.equal(evalResult.precision, 0.5);
  assert.equal(evalResult.recall, 0.5);
  assert.equal(evalResult.f1Score, 0.5);
  assert.equal(evalResult.misclassified.length, 2);
  assert.equal(evalResult.misclassified[0].errorType, 'False Positive');
  assert.equal(evalResult.misclassified[1].errorType, 'False Negative');
});

test('evaluateModelOnTestSet handles zero denominators safely without NaN', () => {
  const trainDataset = buildRows([
    ['ham', 'library study group'],
    ['ham', 'calculus lecture notes'],
    ['spam', 'urgent free cash prize'],
    ['spam', 'win voucher reply now'],
  ]);

  const { model } = trainNaiveBayes(trainDataset, 42);
  const onlyHamTest = buildRows([['ham', 'library study group']]);
  const evalResult = evaluateModelOnTestSet(model, onlyHamTest);

  assert.equal(evalResult.confusion.truePositives, 0);
  assert.equal(evalResult.confusion.falsePositives, 0);
  assert.equal(evalResult.confusion.falseNegatives, 0);
  assert.equal(evalResult.precisionDefined, false);
  assert.equal(evalResult.recallDefined, false);
  assert.equal(evalResult.f1Defined, false);
  assert.equal(evalResult.precision, 0);
  assert.equal(evalResult.recall, 0);
  assert.equal(evalResult.f1Score, 0);
});
