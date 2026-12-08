import { predictMessage, type NaiveBayesPrediction, type TrainedNaiveBayesModel } from './naiveBayes';
import { computePosteriorProbabilities } from './naiveBayesExplain';

export type SandboxPresetId = 'prize-winner' | 'bank-security' | 'parcel-fee';

export interface SandboxPreset {
  id: SandboxPresetId;
  buttonLabel: string;
  category: string;
  text: string;
}

export const SANDBOX_PRESETS: readonly SandboxPreset[] = [
  {
    id: 'prize-winner',
    buttonLabel: 'Preset 1: Prize Winner',
    category: 'Prize Winner',
    text: 'URGENT! You have WON a FREE £1000 cash prize! Text WIN to 80085 now to claim your reward before midnight.',
  },
  {
    id: 'bank-security',
    buttonLabel: 'Preset 2: Bank Security',
    category: 'Bank Security',
    text: 'ALERT: Your bank account has been suspended due to unusual activity. Call 08001234567 immediately or visit http://verify-now.example.com to unlock.',
  },
  {
    id: 'parcel-fee',
    buttonLabel: 'Preset 3: Parcel Fee',
    category: 'Parcel Fee',
    text: 'Final notice: Your package delivery failed. Pay a £1.99 redelivery fee today at http://parcel-track.example.com to avoid return.',
  },
];

export interface SandboxEvaluation {
  prediction: NaiveBayesPrediction;
  netLogOdds: number;
  priorLogOdds: number;
  spamProbability: number;
  hamProbability: number;
  knownTokenCount: number;
  oovTokenCount: number;
  totalTokenCount: number;
  tugPositionPercent: number;
}

/**
 * Maps net log-odds (logScoreSpam - logScoreHam) onto a 0..100 horizontal bar
 * centered strictly at 50.0 (decision boundary netLogOdds === 0).
 */
export function computeTugPositionPercent(netLogOdds: number): number {
  if (!Number.isFinite(netLogOdds) || netLogOdds === 0) {
    return 50;
  }
  const normalized = Math.tanh(netLogOdds / 18);
  return Math.max(0, Math.min(100, 50 + normalized * 50));
}

/**
 * Evaluates arbitrary sandbox text using the existing Multinomial Naive Bayes
 * `predictMessage` function without mutating model weights.
 */
export function evaluateSandboxMessage(
  model: TrainedNaiveBayesModel,
  rawText: string
): SandboxEvaluation {
  const prediction = predictMessage(model, rawText);
  const netLogOdds = prediction.spamLogPosterior - prediction.hamLogPosterior;
  const priorLogOdds = model.logPriors.spam - model.logPriors.ham;

  const { spamProbability, hamProbability } = computePosteriorProbabilities(
    prediction.spamLogPosterior,
    prediction.hamLogPosterior
  );

  const knownTokenCount = prediction.matchedTokenCount;
  const totalTokenCount = prediction.totalInputTokenCount;
  const oovTokenCount = Math.max(0, totalTokenCount - knownTokenCount);

  return {
    prediction,
    netLogOdds,
    priorLogOdds,
    spamProbability,
    hamProbability,
    knownTokenCount,
    oovTokenCount,
    totalTokenCount,
    tugPositionPercent: computeTugPositionPercent(netLogOdds),
  };
}

/**
 * A False Negative bypass is achieved only when a challenge/spam context
 * contains recognized vocabulary tokens and still crosses below 0.0 into
 * Non-Spam (Ham) — preventing empty or 100%-OOV inputs from falsely celebrating.
 */
export function isSandboxFilterBypassed(
  hasChallengeContext: boolean,
  evaluation: SandboxEvaluation
): boolean {
  return (
    hasChallengeContext &&
    evaluation.knownTokenCount > 0 &&
    evaluation.netLogOdds < 0 &&
    evaluation.prediction.predictedLabel === 'ham'
  );
}
