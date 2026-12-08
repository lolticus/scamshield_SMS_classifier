import test from 'node:test';
import assert from 'node:assert/strict';
import type { ParsedDatasetRow } from '../types/dataset';
import { predictMessage, trainNaiveBayes } from './naiveBayes';
import {
  computePosteriorProbabilities,
  explainMessagePrediction,
} from './naiveBayesExplain';
import { preprocessSmsText } from './textPreprocessing';

function buildRows(): ParsedDatasetRow[] {
  const pairs: Array<['ham' | 'spam', string]> = [
    ['ham', 'See you at the university library at 3pm'],
    ['ham', 'Meeting in engineering room 204 after lunch'],
    ['ham', 'Thanks for sending the lecture slides over'],
    ['ham', 'Grabbing coffee near campus quad if you want one'],
    ['ham', 'Bring your laptop charger to the study group'],
    ['spam', 'URGENT win free cash prize claim voucher now'],
    ['spam', 'Free entry win £500 gift card reply WIN now'],
    ['spam', 'Claim your urgent prize cash reward click link'],
    ['spam', 'Congratulations you won free tuition cash bonus'],
    ['spam', 'Reply WIN now for urgent free prize transfer'],
  ];

  return pairs.map(([label, rawMessage], idx) => ({
    rowNumber: idx + 1,
    label,
    rawMessage,
    tokens: preprocessSmsText(rawMessage).tokens,
  }));
}

test('computePosteriorProbabilities normalizes log-posteriors stably', () => {
  const equal = computePosteriorProbabilities(-10, -10);
  assert.ok(Math.abs(equal.spamProbability - 0.5) < 1e-12);
  assert.ok(Math.abs(equal.hamProbability - 0.5) < 1e-12);

  const highSpam = computePosteriorProbabilities(-20, -30);
  const expected = 1 / (1 + Math.exp(-30 - -20));
  assert.ok(Math.abs(highSpam.spamProbability - expected) < 1e-12);
  assert.ok(Math.abs(highSpam.spamProbability + highSpam.hamProbability - 1) < 1e-12);

  const extremeUnderflow = computePosteriorProbabilities(-5000, -1000);
  assert.equal(extremeUnderflow.spamProbability, 0);
  assert.equal(extremeUnderflow.hamProbability, 1);
});

test('explainMessagePrediction computes exact log P(w|spam) - log P(w|ham) and marks OOV words', () => {
  const { model } = trainNaiveBayes(buildRows(), 42);
  const sample = 'URGENT free prize at library unseenmalaysiantoken!';
  const pred = predictMessage(model, sample);
  const explanation = explainMessagePrediction(
    model,
    sample,
    pred.spamLogPosterior,
    pred.hamLogPosterior
  );

  const oovSeg = explanation.segments.find(
    (s) => s.normalizedToken === 'unseenmalaysiantoken'
  );
  assert.equal(oovSeg?.inVocabulary, false);
  assert.equal(oovSeg?.direction, 'oov');
  assert.equal(oovSeg?.logLikelihoodRatio, null);
  const expectedOovCount = preprocessSmsText(sample).tokens.filter(
    (t) => !model.vocabulary.has(t)
  ).length;
  assert.equal(explanation.oovTokenCount, expectedOovCount);
  assert.ok(explanation.oovTokenCount >= 1);

  const freeSeg = explanation.segments.find((s) => s.normalizedToken === 'free');
  if (freeSeg && freeSeg.inVocabulary) {
    const expectedRatio =
      (model.logLikelihoods.spam.get('free') ?? 0) -
      (model.logLikelihoods.ham.get('free') ?? 0);
    assert.ok(Math.abs((freeSeg.logLikelihoodRatio ?? 0) - expectedRatio) < 1e-12);
    assert.equal(freeSeg.direction, expectedRatio > 0 ? 'spam' : 'ham');
  }

  assert.ok(explanation.topContributingTokens.length > 0);
});
