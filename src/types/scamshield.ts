import type { SmsLabel } from './dataset';
import type { PredictionExplanation } from '../utils/naiveBayesExplain';

export enum ModelConnectionState {
  Uninitialized = 'uninitialized',
  Trained = 'trained',
}

export interface AnalysisNotice {
  message: string;
}

export type PredictionFeedbackState =
  | { kind: 'confirmed'; label: SmsLabel }
  | { kind: 'adapted'; targetLabel: SmsLabel }
  | { kind: 'reset' };

export interface PredictionResult {
  predictedLabel: SmsLabel;
  spamLogPosterior: number;
  hamLogPosterior: number;
  matchedTokenCount: number;
  totalInputTokenCount: number;
  analyzedText: string;
  explanation: PredictionExplanation;
}

export interface ClassificationSectionProps {
  modelState: ModelConnectionState;
  prediction: PredictionResult | null;
  localExamplesLearned: number;
  feedbackState: PredictionFeedbackState | null;
  onConfirmPrediction: () => void;
  onCorrectPrediction: (targetLabel: SmsLabel) => void;
  onResetModel: () => void;
}

export interface RecommendedActionsSectionProps {
  modelState: ModelConnectionState;
  prediction: PredictionResult | null;
}
