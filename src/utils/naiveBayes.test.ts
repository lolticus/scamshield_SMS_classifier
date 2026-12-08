import test from 'node:test';
import assert from 'node:assert/strict';
import type { ParsedDatasetRow } from '../types/dataset';
import {
  predictMessage,
  stratifiedTrainTestSplit,
  trainNaiveBayes,
  updateNaiveBayesModel,
} from './naiveBayes';
import { preprocessSmsText } from './textPreprocessing';

function makeRows(): ParsedDatasetRow[] {
  const raw: Array<[label: 'ham' | 'spam', text: string]> = [
    ['ham', 'See you at the university library at 3pm'],
    ['ham', 'Did you finish the calculus assignment yet'],
    ['ham', 'Meeting in engineering room 204 after lunch'],
    ['ham', 'Thanks for sending the lecture slides over'],
    ['ham', 'Can we study together for tomorrow quiz'],
    ['ham', 'Grabbing coffee near campus quad if you want one'],
    ['ham', 'Prof moved the lab session to Thursday morning'],
    ['ham', 'Bring your laptop charger to the study group'],
    ['ham', 'I left my notebook at the student union'],
    ['ham', 'Library closes at midnight during finals week'],
    ['spam', 'URGENT win free cash prize claim voucher now'],
    ['spam', 'Free entry win £500 gift card reply WIN now'],
    ['spam', 'Claim your urgent prize cash reward click link'],
    ['spam', 'Congratulations you won free tuition cash bonus'],
    ['spam', 'Reply WIN now for urgent free prize transfer'],
  ];

  return raw.map(([label, text], index) => ({
    rowNumber: index + 1,
    label,
    rawMessage: text,
    tokens: preprocessSmsText(text).tokens,
  }));
}

test('stratifiedTrainTestSplit is deterministic and preserves 80/20 class ratios', () => {
  const rows = makeRows();
  const splitA = stratifiedTrainTestSplit(rows, 0.8, 42);
  const splitB = stratifiedTrainTestSplit(rows, 0.8, 42);

  assert.deepEqual(
    splitA.trainRows.map((r) => r.rowNumber),
    splitB.trainRows.map((r) => r.rowNumber)
  );
  assert.deepEqual(
    splitA.testRows.map((r) => r.rowNumber),
    splitB.testRows.map((r) => r.rowNumber)
  );

  // 10 ham -> 8 train, 2 test; 5 spam -> 4 train, 1 test
  assert.equal(splitA.trainCounts.ham, 8);
  assert.equal(splitA.testCounts.ham, 2);
  assert.equal(splitA.trainCounts.spam, 4);
  assert.equal(splitA.testCounts.spam, 1);
});

test('trainNaiveBayes builds vocabulary strictly from training split and computes exact log math', () => {
  const rows = makeRows();
  const { split, model } = trainNaiveBayes(rows, 42);

  const testOnlyTokens = new Set<string>();
  const trainTokenSet = new Set<string>();
  for (const r of split.trainRows) {
    for (const t of r.tokens) trainTokenSet.add(t);
  }
  for (const r of split.testRows) {
    for (const t of r.tokens) {
      if (!trainTokenSet.has(t)) testOnlyTokens.add(t);
    }
  }

  for (const leakedToken of testOnlyTokens) {
    assert.equal(model.vocabulary.has(leakedToken), false);
  }

  // Verify priors: 4 spam / 12 train, 8 ham / 12 train
  assert.ok(Math.abs(model.logPriors.spam - Math.log(4 / 12)) < 1e-12);
  assert.ok(Math.abs(model.logPriors.ham - Math.log(8 / 12)) < 1e-12);

  // Verify Laplace smoothing for an unseen token in ham (e.g., "prize" if present in train)
  if (model.vocabulary.has('prize')) {
    const expectedHamPrize = Math.log(
      (0 + 1) / (model.totalWordsInClass.ham + model.vocabularySize)
    );
    assert.ok(
      Math.abs((model.logLikelihoods.ham.get('prize') ?? 0) - expectedHamPrize) < 1e-12
    );
  }
});

test('predictMessage ignores OOV words and classifies spam vs ham correctly', () => {
  const rows = makeRows();
  const { model } = trainNaiveBayes(rows, 42);

  const spamPred = predictMessage(
    model,
    'Claim free cash prize win now xyzzyunseentoken'
  );
  assert.equal(spamPred.predictedLabel, 'spam');
  assert.ok(spamPred.spamLogPosterior > spamPred.hamLogPosterior);
  assert.equal(spamPred.totalInputTokenCount, 7);
  assert.ok(spamPred.matchedTokenCount < spamPred.totalInputTokenCount);

  const hamPred = predictMessage(
    model,
    'See you at the university library after lunch'
  );
  assert.equal(hamPred.predictedLabel, 'ham');
  assert.ok(hamPred.hamLogPosterior > hamPred.spamLogPosterior);
});

test('updateNaiveBayesModel incrementally updates vocabulary, priors, and Laplace likelihoods without mutating base model', () => {
  const rows = makeRows();
  const { model: baseModel } = trainNaiveBayes(rows, 42);
  const novelLocalScam = 'PosLaju DuitNow TAC verify parcel fee at library';

  // Before learning, PosLaju/DuitNow/TAC/parcel/fee are OOV and "at library" biases toward ham
  const initialPred = predictMessage(baseModel, novelLocalScam);
  assert.equal(initialPred.predictedLabel, 'ham');
  assert.equal(baseModel.vocabulary.has('poslaju'), false);

  const updatedModel = updateNaiveBayesModel(baseModel, novelLocalScam, 'spam');

  // Base model must remain strictly immutable so reset restores exact original weights
  assert.equal(baseModel.localExamplesLearned, 0);
  assert.equal(baseModel.trainCount, 12);
  assert.equal(baseModel.vocabulary.has('poslaju'), false);

  // Updated model increments counts, adds newly seen tokens, and recomputes priors & Laplace likelihoods
  assert.equal(updatedModel.localExamplesLearned, 1);
  assert.equal(updatedModel.trainCount, 13);
  assert.equal(updatedModel.trainCounts.spam, 5);
  assert.equal(updatedModel.trainCounts.ham, 8);
  assert.equal(updatedModel.vocabulary.has('poslaju'), true);
  assert.equal(updatedModel.vocabulary.has('duitnow'), true);
  assert.ok(Math.abs(updatedModel.logPriors.spam - Math.log(5 / 13)) < 1e-12);

  const expectedPosLajuSpamLogLikelihood = Math.log(
    (1 + 1) / (updatedModel.totalWordsInClass.spam + updatedModel.vocabularySize)
  );
  assert.ok(
    Math.abs(
      (updatedModel.logLikelihoods.spam.get('poslaju') ?? 0) -
        expectedPosLajuSpamLogLikelihood
    ) < 1e-12
  );

  const reevaluated = predictMessage(updatedModel, novelLocalScam);
  const initialMargin = initialPred.spamLogPosterior - initialPred.hamLogPosterior;
  const updatedMargin = reevaluated.spamLogPosterior - reevaluated.hamLogPosterior;
  assert.ok(updatedMargin > initialMargin);
  assert.equal(reevaluated.predictedLabel, 'spam');
  assert.equal(reevaluated.matchedTokenCount, reevaluated.totalInputTokenCount);
});
