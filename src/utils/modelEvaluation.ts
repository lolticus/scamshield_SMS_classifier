import type { ParsedDatasetRow, SmsLabel } from '../types/dataset';
import { predictMessage, type TrainedNaiveBayesModel } from './naiveBayes';

export type ErrorType = 'False Positive' | 'False Negative';

export interface MisclassifiedExample {
  rowNumber: number;
  actualLabel: SmsLabel;
  predictedLabel: SmsLabel;
  errorType: ErrorType;
  rawMessage: string;
}

export interface ConfusionCounts {
  truePositives: number;
  trueNegatives: number;
  falsePositives: number;
  falseNegatives: number;
  truePositiveRatePct: number;
  trueNegativeRatePct: number;
  falsePositiveRatePct: number;
  falseNegativeRatePct: number;
}

export interface ModelEvaluationResult {
  totalTestCount: number;
  confusion: ConfusionCounts;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  precisionDefined: boolean;
  recallDefined: boolean;
  f1Defined: boolean;
  misclassified: MisclassifiedExample[];
}

function toPercentage(part: number, total: number): number {
  if (total === 0) {
    return 0;
  }
  return Number(((part / total) * 100).toFixed(1));
}

export function evaluateModelOnTestSet(
  model: TrainedNaiveBayesModel,
  testRows: ParsedDatasetRow[]
): ModelEvaluationResult {
  let truePositives = 0;
  let trueNegatives = 0;
  let falsePositives = 0;
  let falseNegatives = 0;
  const misclassified: MisclassifiedExample[] = [];

  for (const row of testRows) {
    const prediction = predictMessage(model, row.rawMessage);
    const predicted = prediction.predictedLabel;

    if (row.label === 'spam' && predicted === 'spam') {
      truePositives += 1;
    } else if (row.label === 'ham' && predicted === 'ham') {
      trueNegatives += 1;
    } else if (row.label === 'ham' && predicted === 'spam') {
      falsePositives += 1;
      misclassified.push({
        rowNumber: row.rowNumber,
        actualLabel: row.label,
        predictedLabel: predicted,
        errorType: 'False Positive',
        rawMessage: row.rawMessage,
      });
    } else if (row.label === 'spam' && predicted === 'ham') {
      falseNegatives += 1;
      misclassified.push({
        rowNumber: row.rowNumber,
        actualLabel: row.label,
        predictedLabel: predicted,
        errorType: 'False Negative',
        rawMessage: row.rawMessage,
      });
    }
  }

  const totalTestCount = testRows.length;
  const accuracy =
    totalTestCount > 0 ? (truePositives + trueNegatives) / totalTestCount : 0;

  const precisionDenom = truePositives + falsePositives;
  const precisionDefined = precisionDenom > 0;
  const precision = precisionDefined ? truePositives / precisionDenom : 0;

  const recallDenom = truePositives + falseNegatives;
  const recallDefined = recallDenom > 0;
  const recall = recallDefined ? truePositives / recallDenom : 0;

  const f1Denom = precision + recall;
  const f1Defined = precisionDefined && recallDefined && f1Denom > 0;
  const f1Score = f1Defined ? (2 * precision * recall) / f1Denom : 0;

  return {
    totalTestCount,
    confusion: {
      truePositives,
      trueNegatives,
      falsePositives,
      falseNegatives,
      truePositiveRatePct: toPercentage(truePositives, totalTestCount),
      trueNegativeRatePct: toPercentage(trueNegatives, totalTestCount),
      falsePositiveRatePct: toPercentage(falsePositives, totalTestCount),
      falseNegativeRatePct: toPercentage(falseNegatives, totalTestCount),
    },
    accuracy,
    precision,
    recall,
    f1Score,
    precisionDefined,
    recallDefined,
    f1Defined,
    misclassified,
  };
}
