import type { ParsedDatasetRow, SmsLabel } from '../types/dataset';
import { preprocessSmsText } from './textPreprocessing';

export interface StratifiedSplit {
  seed: number;
  trainRows: ParsedDatasetRow[];
  testRows: ParsedDatasetRow[];
  trainCounts: Record<SmsLabel, number>;
  testCounts: Record<SmsLabel, number>;
}

export interface TrainedNaiveBayesModel {
  seed: number;
  trainCount: number;
  testCount: number;
  trainCounts: Record<SmsLabel, number>;
  testCounts: Record<SmsLabel, number>;
  vocabularySize: number;
  vocabulary: Set<string>;
  wordCounts: Record<SmsLabel, Map<string, number>>;
  totalWordsInClass: Record<SmsLabel, number>;
  logPriors: Record<SmsLabel, number>;
  logLikelihoods: Record<SmsLabel, Map<string, number>>;
  localExamplesLearned: number;
}

export interface NaiveBayesPrediction {
  predictedLabel: SmsLabel;
  spamLogPosterior: number;
  hamLogPosterior: number;
  matchedTokenCount: number;
  totalInputTokenCount: number;
}

export const DEFAULT_SPLIT_SEED = 42;

/**
 * Deterministic 32-bit seeded PRNG (Mulberry32) so stratified train/test splits
 * are 100% reproducible across runs.
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deterministicShuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function splitClassGroup(
  rows: ParsedDatasetRow[],
  trainRatio: number,
  rng: () => number
): { train: ParsedDatasetRow[]; test: ParsedDatasetRow[] } {
  const shuffled = deterministicShuffle(rows, rng);
  if (shuffled.length <= 1) {
    return { train: shuffled, test: [] };
  }

  let trainSize = Math.round(shuffled.length * trainRatio);
  trainSize = Math.max(1, Math.min(shuffled.length - 1, trainSize));

  return {
    train: shuffled.slice(0, trainSize),
    test: shuffled.slice(trainSize),
  };
}

function computeModelProbabilities(
  vocabulary: Set<string>,
  wordCounts: Record<SmsLabel, Map<string, number>>,
  totalWordsInClass: Record<SmsLabel, number>,
  trainCounts: Record<SmsLabel, number>
): {
  logPriors: Record<SmsLabel, number>;
  logLikelihoods: Record<SmsLabel, Map<string, number>>;
} {
  const totalTrainDocs = trainCounts.spam + trainCounts.ham;
  const vocabularySize = vocabulary.size;

  const logPriors: Record<SmsLabel, number> = {
    spam: Math.log(trainCounts.spam / totalTrainDocs),
    ham: Math.log(trainCounts.ham / totalTrainDocs),
  };

  const logLikelihoods: Record<SmsLabel, Map<string, number>> = {
    spam: new Map<string, number>(),
    ham: new Map<string, number>(),
  };

  const spamDenom = totalWordsInClass.spam + vocabularySize;
  const hamDenom = totalWordsInClass.ham + vocabularySize;

  for (const token of vocabulary) {
    const spamTokenCount = wordCounts.spam.get(token) ?? 0;
    const hamTokenCount = wordCounts.ham.get(token) ?? 0;

    logLikelihoods.spam.set(token, Math.log((spamTokenCount + 1) / spamDenom));
    logLikelihoods.ham.set(token, Math.log((hamTokenCount + 1) / hamDenom));
  }

  return { logPriors, logLikelihoods };
}

export function stratifiedTrainTestSplit(
  cleanedRows: ParsedDatasetRow[],
  trainRatio = 0.8,
  seed = DEFAULT_SPLIT_SEED
): StratifiedSplit {
  const spamRows = cleanedRows.filter((row) => row.label === 'spam');
  const hamRows = cleanedRows.filter((row) => row.label === 'ham');

  if (spamRows.length === 0 || hamRows.length === 0) {
    throw new Error(
      'Training requires both "spam" and "ham" examples in the cleaned dataset.'
    );
  }

  const rng = createSeededRng(seed);
  const spamSplit = splitClassGroup(spamRows, trainRatio, rng);
  const hamSplit = splitClassGroup(hamRows, trainRatio, rng);

  const trainRows = deterministicShuffle(
    [...spamSplit.train, ...hamSplit.train],
    rng
  );
  const testRows = deterministicShuffle(
    [...spamSplit.test, ...hamSplit.test],
    rng
  );

  return {
    seed,
    trainRows,
    testRows,
    trainCounts: {
      spam: spamSplit.train.length,
      ham: hamSplit.train.length,
    },
    testCounts: {
      spam: spamSplit.test.length,
      ham: hamSplit.test.length,
    },
  };
}

export function trainNaiveBayes(
  cleanedRows: ParsedDatasetRow[],
  seed = DEFAULT_SPLIT_SEED
): { split: StratifiedSplit; model: TrainedNaiveBayesModel } {
  const split = stratifiedTrainTestSplit(cleanedRows, 0.8, seed);
  const { trainRows, testRows, trainCounts, testCounts } = split;

  // Build Bag of Words vocabulary strictly from the 80% training split ONLY.
  const vocabulary = new Set<string>();
  const wordCounts: Record<SmsLabel, Map<string, number>> = {
    spam: new Map<string, number>(),
    ham: new Map<string, number>(),
  };
  const totalWordsInClass: Record<SmsLabel, number> = {
    spam: 0,
    ham: 0,
  };

  for (const row of trainRows) {
    const classMap = wordCounts[row.label];
    for (const token of row.tokens) {
      vocabulary.add(token);
      classMap.set(token, (classMap.get(token) ?? 0) + 1);
      totalWordsInClass[row.label] += 1;
    }
  }

  const vocabularySize = vocabulary.size;
  if (vocabularySize === 0) {
    throw new Error(
      'No valid word tokens were found in the training split to build a vocabulary.'
    );
  }

  const { logPriors, logLikelihoods } = computeModelProbabilities(
    vocabulary,
    wordCounts,
    totalWordsInClass,
    trainCounts
  );

  return {
    split,
    model: {
      seed,
      trainCount: trainRows.length,
      testCount: testRows.length,
      trainCounts,
      testCounts,
      vocabularySize,
      vocabulary,
      wordCounts,
      totalWordsInClass,
      logPriors,
      logLikelihoods,
      localExamplesLearned: 0,
    },
  };
}

/**
 * Incrementally updates the Multinomial Naive Bayes frequency tables in memory
 * using the exact preprocessing pipeline, expanding the vocabulary for any
 * newly seen tokens and recomputing priors and Laplace-smoothed log-likelihoods.
 */
export function updateNaiveBayesModel(
  model: TrainedNaiveBayesModel,
  rawText: string,
  targetLabel: SmsLabel
): TrainedNaiveBayesModel {
  const { tokens } = preprocessSmsText(rawText);

  const vocabulary = new Set(model.vocabulary);
  const wordCounts: Record<SmsLabel, Map<string, number>> = {
    spam: new Map(model.wordCounts.spam),
    ham: new Map(model.wordCounts.ham),
  };
  const totalWordsInClass: Record<SmsLabel, number> = {
    spam: model.totalWordsInClass.spam,
    ham: model.totalWordsInClass.ham,
  };
  const trainCounts: Record<SmsLabel, number> = {
    spam: model.trainCounts.spam,
    ham: model.trainCounts.ham,
  };

  trainCounts[targetLabel] += 1;

  const targetWordMap = wordCounts[targetLabel];
  for (const token of tokens) {
    vocabulary.add(token);
    targetWordMap.set(token, (targetWordMap.get(token) ?? 0) + 1);
    totalWordsInClass[targetLabel] += 1;
  }

  const { logPriors, logLikelihoods } = computeModelProbabilities(
    vocabulary,
    wordCounts,
    totalWordsInClass,
    trainCounts
  );

  return {
    seed: model.seed,
    trainCount: trainCounts.spam + trainCounts.ham,
    testCount: model.testCount,
    trainCounts,
    testCounts: model.testCounts,
    vocabularySize: vocabulary.size,
    vocabulary,
    wordCounts,
    totalWordsInClass,
    logPriors,
    logLikelihoods,
    localExamplesLearned: model.localExamplesLearned + 1,
  };
}

export function predictMessage(
  model: TrainedNaiveBayesModel,
  rawText: string
): NaiveBayesPrediction {
  const { tokens } = preprocessSmsText(rawText);

  let spamLogPosterior = model.logPriors.spam;
  let hamLogPosterior = model.logPriors.ham;
  let matchedTokenCount = 0;

  for (const token of tokens) {
    // Ignore out-of-vocabulary words not present in the training split.
    if (!model.vocabulary.has(token)) {
      continue;
    }
    matchedTokenCount += 1;
    spamLogPosterior += model.logLikelihoods.spam.get(token) ?? 0;
    hamLogPosterior += model.logLikelihoods.ham.get(token) ?? 0;
  }

  const predictedLabel: SmsLabel =
    spamLogPosterior > hamLogPosterior ? 'spam' : 'ham';

  return {
    predictedLabel,
    spamLogPosterior,
    hamLogPosterior,
    matchedTokenCount,
    totalInputTokenCount: tokens.length,
  };
}
