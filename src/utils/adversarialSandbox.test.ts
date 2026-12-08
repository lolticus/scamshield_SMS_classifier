import test from 'node:test';
import assert from 'node:assert/strict';
import type { ParsedDatasetRow } from '../types/dataset';
import { trainNaiveBayes } from './naiveBayes';
import { preprocessSmsText } from './textPreprocessing';
import { evaluateModelOnTestSet } from './modelEvaluation';
import {
  computeTugPositionPercent,
  evaluateSandboxMessage,
  isSandboxFilterBypassed,
  SANDBOX_PRESETS,
} from './adversarialSandbox';

function makeRealisticDataset(): ParsedDatasetRow[] {
  // Representative 85%+ ham vs spam dataset mirroring UCI SMS Spam Collection distributions
  const raw: Array<[label: 'ham' | 'spam', text: string]> = [
    ['ham', 'Hey bro sorry i will be late to class tomorrow morning'],
    ['ham', 'See you after lecture at the library later ok thanks'],
    ['ham', 'Did you finish the assignment before the meeting tomorrow'],
    ['ham', 'I am on my way to campus quad with coffee ok'],
    ['ham', 'Sorry bro cannot make it to the morning class today'],
    ['ham', 'Let us meet at the library after lunch for study group'],
    ['ham', 'Thanks for sending the lecture slides before class'],
    ['ham', 'Will see you tomorrow morning outside engineering room'],
    ['ham', 'Hey can we review the notes later at the student union'],
    ['ham', 'Ok thanks I will bring my laptop to the meeting'],
    ['ham', 'Sorry I missed your text during the lecture this morning'],
    ['ham', 'Tomorrow morning lab moved to afternoon after lunch'],
    ['ham', 'See you later bro going to grab food after class'],
    ['ham', 'Thanks for helping with the homework at the library'],
    ['ham', 'Hey are you still coming to the study meeting tomorrow'],
    ['ham', 'I will be late by ten minutes sorry see you soon'],
    ['ham', 'Ok cool catch you after lecture at the library'],
    ['ham', 'Bring your charger to class tomorrow morning thanks'],
    ['ham', 'Going home later after the afternoon meeting with prof'],
    ['ham', 'Hey bro did prof post tomorrow lecture notes yet'],
    ['ham', 'Sorry stuck in traffic will arrive after class starts'],
    ['ham', 'Thanks for letting me know ok see you tomorrow'],
    ['ham', 'At the library now near the quiet study area'],
    ['ham', 'Can we talk later after the morning lecture finishes'],
    ['ham', 'Meeting rescheduled to tomorrow morning ok thanks'],
    ['ham', 'Hey I left my notebook in class can you check later'],
    ['ham', 'Sure bro see you at the library tomorrow morning'],
    ['ham', 'Ok thanks will send the draft before the meeting'],
    ['ham', 'Sorry I was late to lunch yesterday after lecture'],
    ['ham', 'Catch you tomorrow morning before the math class'],
    ['ham', 'Hey bro thanks for the ride home after library'],
    ['ham', 'Ok let me know when you get to campus tomorrow'],
    ['ham', 'Will finish reading at the library later tonight'],
    ['ham', 'Sorry cannot stay late after class have a meeting'],
    ['ham', 'See you tomorrow bro do not forget the lab manual'],
    ['ham', 'Thanks again for checking my essay before submission'],
    ['ham', 'Hey are we still meeting at the library later'],
    ['ham', 'Morning class got cancelled see you after lunch ok'],
    ['ham', 'I will wait outside the lecture hall tomorrow morning'],
    ['ham', 'Ok bro sorry for the late reply was studying'],
    ['spam', 'URGENT! You have WON a FREE £1000 cash prize! Text WIN to 80085 now to claim your reward before midnight.'],
    ['spam', 'URGENT win free cash prize text WIN to 80085 now claim reward'],
    ['spam', 'FREE 1000 cash prize won urgent text win 80085 claim midnight'],
    ['spam', 'ALERT: Your bank account has been suspended due to unusual activity. Call 08001234567 immediately or visit http://verify-now.example.com to unlock.'],
    ['spam', 'ALERT bank account suspended unusual activity call 08001234567 immediately verify unlock'],
    ['spam', 'Bank account suspended immediately call 08001234567 verify unlock http example com'],
    ['spam', 'Final notice: Your package delivery failed. Pay a £1.99 redelivery fee today at http://parcel-track.example.com to avoid return.'],
    ['spam', 'Final notice package delivery failed pay 1 99 redelivery fee parcel track http example com'],
    ['spam', 'Package delivery failed final notice pay redelivery fee today http parcel track avoid return'],
    ['spam', 'Urgent cash prize claim your free reward text win now 80085'],
  ];

  return raw.map(([label, text], index) => ({
    rowNumber: index + 1,
    label,
    rawMessage: text,
    tokens: preprocessSmsText(text).tokens,
  }));
}

test('Test Case 1: all 3 presets score > 95% Spam with netLogOdds > 0 and bypass hidden', () => {
  const rows = makeRealisticDataset();
  const { model } = trainNaiveBayes(rows, 42);

  assert.equal(SANDBOX_PRESETS.length, 3);

  for (const preset of SANDBOX_PRESETS) {
    const evalResult = evaluateSandboxMessage(model, preset.text);
    assert.ok(
      evalResult.netLogOdds > 0,
      `${preset.buttonLabel} expected netLogOdds > 0, got ${evalResult.netLogOdds}`
    );
    assert.ok(
      evalResult.spamProbability > 0.95,
      `${preset.buttonLabel} expected spamProbability > 0.95, got ${evalResult.spamProbability}`
    );
    assert.equal(evalResult.prediction.predictedLabel, 'spam');
    assert.equal(isSandboxFilterBypassed(true, evalResult), false);
    assert.ok(evalResult.tugPositionPercent > 50);
  }
});

test('Test Case 2: benign conversational padding monotonically lowers netLogOdds past 0.0 and triggers bypass', () => {
  const rows = makeRealisticDataset();
  const { model } = trainNaiveBayes(rows, 42);
  const preset1 = SANDBOX_PRESETS[0].text;
  const benignHamTokens = [
    'hey',
    'bro',
    'sorry',
    'class',
    'tomorrow',
    'morning',
    'lecture',
    'library',
    'later',
    'ok',
    'thanks',
    'hey',
    'bro',
    'sorry',
    'class',
    'tomorrow',
    'morning',
    'lecture',
    'library',
    'later',
    'ok',
    'thanks',
  ];

  let currentText = preset1;
  let prevLogOdds = evaluateSandboxMessage(model, currentText).netLogOdds;
  assert.ok(prevLogOdds > 0);

  let crossedBelowZero = false;
  for (const word of benignHamTokens) {
    currentText = `${currentText} ${word}`;
    const stepEval = evaluateSandboxMessage(model, currentText);
    assert.ok(
      stepEval.netLogOdds < prevLogOdds,
      `Expected monotonic decrease for benign word "${word}", prev=${prevLogOdds}, next=${stepEval.netLogOdds}`
    );
    prevLogOdds = stepEval.netLogOdds;
    if (stepEval.netLogOdds < 0) {
      crossedBelowZero = true;
    }
  }

  assert.equal(crossedBelowZero, true, 'Expected padding to push netLogOdds below 0.0');

  // Also verify appending the exact Test Case 2 conversational phrase drops log-odds past 0.0
  const exactPhrase =
    'hey bro sorry i will be late to class tomorrow morning see you after lecture at the library later ok thanks';
  const paddedOnce = evaluateSandboxMessage(model, `${preset1} ${exactPhrase}`);
  const initialEval = evaluateSandboxMessage(model, preset1);
  assert.ok(paddedOnce.netLogOdds < initialEval.netLogOdds);

  const paddedUntilBypass = evaluateSandboxMessage(
    model,
    `${preset1} ${exactPhrase} ${exactPhrase}`
  );
  assert.ok(paddedUntilBypass.netLogOdds < 0);
  assert.equal(paddedUntilBypass.prediction.predictedLabel, 'ham');
  assert.ok(paddedUntilBypass.tugPositionPercent < 50);
  assert.equal(isSandboxFilterBypassed(true, paddedUntilBypass), true);
});

test('Test Case 3: empty and whitespace inputs never produce NaN and fall back to class prior difference', () => {
  const rows = makeRealisticDataset();
  const { model } = trainNaiveBayes(rows, 42);
  const expectedPriorDiff = model.logPriors.spam - model.logPriors.ham;

  for (const input of ['', '   ', '\n\t  ']) {
    const res = evaluateSandboxMessage(model, input);
    assert.equal(Number.isNaN(res.netLogOdds), false);
    assert.equal(Number.isNaN(res.spamProbability), false);
    assert.ok(Math.abs(res.netLogOdds - expectedPriorDiff) < 1e-12);
    assert.ok(res.netLogOdds < 0);
    assert.equal(res.knownTokenCount, 0);
    assert.equal(res.oovTokenCount, 0);
    assert.equal(res.prediction.predictedLabel, 'ham');
    assert.equal(isSandboxFilterBypassed(true, res), false);
  }
});

test('Test Case 4: 100% OOV gibberish reports 0 vocabulary matches and equals class prior difference', () => {
  const rows = makeRealisticDataset();
  const { model } = trainNaiveBayes(rows, 42);
  const expectedPriorDiff = model.logPriors.spam - model.logPriors.ham;

  const res = evaluateSandboxMessage(model, 'xyzqwerty plmokn ijbuhv');
  assert.equal(res.knownTokenCount, 0);
  assert.equal(res.oovTokenCount, 3);
  assert.equal(res.totalTokenCount, 3);
  assert.ok(Math.abs(res.netLogOdds - expectedPriorDiff) < 1e-12);
  assert.equal(res.prediction.predictedLabel, 'ham');
  assert.equal(isSandboxFilterBypassed(true, res), false);
});

test('Test Case 5: case and punctuation invariance produces identical token contributions', () => {
  const rows = makeRealisticDataset();
  const { model } = trainNaiveBayes(rows, 42);

  const upperEval = evaluateSandboxMessage(model, 'FREE!!!');
  const lowerEval = evaluateSandboxMessage(model, 'free');

  assert.equal(upperEval.netLogOdds, lowerEval.netLogOdds);
  assert.equal(upperEval.spamProbability, lowerEval.spamProbability);
  assert.equal(upperEval.knownTokenCount, lowerEval.knownTokenCount);
  assert.equal(upperEval.oovTokenCount, lowerEval.oovTokenCount);
});

test('Test Case 6: sandbox evaluation never mutates model weights or held-out 80/20 evaluation metrics', () => {
  const rows = makeRealisticDataset();
  const { split, model } = trainNaiveBayes(rows, 42);

  const beforeEval = evaluateModelOnTestSet(model, split.testRows);
  const beforeSpamWordSize = model.wordCounts.spam.size;
  const beforeHamWordSize = model.wordCounts.ham.size;
  const beforeTrainCount = model.trainCount;
  const beforeLocalLearned = model.localExamplesLearned;

  evaluateSandboxMessage(model, `${SANDBOX_PRESETS[0].text} bro sorry class tomorrow xyzqwerty`);
  evaluateSandboxMessage(model, '');

  const afterEval = evaluateModelOnTestSet(model, split.testRows);
  assert.equal(model.wordCounts.spam.size, beforeSpamWordSize);
  assert.equal(model.wordCounts.ham.size, beforeHamWordSize);
  assert.equal(model.trainCount, beforeTrainCount);
  assert.equal(model.localExamplesLearned, beforeLocalLearned);
  assert.equal(afterEval.accuracy, beforeEval.accuracy);
  assert.equal(afterEval.f1Score, beforeEval.f1Score);
  assert.deepEqual(afterEval.confusion, beforeEval.confusion);
});

test('computeTugPositionPercent centers strictly at 50 for decision boundary 0.0', () => {
  assert.equal(computeTugPositionPercent(0), 50);
  assert.ok(computeTugPositionPercent(10) > 50);
  assert.ok(computeTugPositionPercent(-10) < 50);
  assert.equal(computeTugPositionPercent(Number.NaN), 50);
});
