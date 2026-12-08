import type { AnalysisNotice } from '../types/scamshield';

export const UNINITIALIZED_MODEL_MESSAGE =
  'Model not trained yet. Prediction functionality will be enabled once the machine learning model is integrated.';

export const UNINITIALIZED_ACTIONS_MESSAGE =
  'Recommended safety actions will appear here once a message is analysed.';

export const MODEL_NOT_CONNECTED_REMINDER =
  'The machine learning model is not connected yet. Paste an SMS now to test the input box, or check back once the model is integrated.';

export const EMPTY_MESSAGE_REMINDER =
  'Paste or type an SMS message above first. Note that the machine learning model is not connected yet.';

export function hasSmsContent(text: string): boolean {
  return text.trim().length > 0;
}

export function getCharacterCount(text: string): number {
  return text.length;
}

export function buildAnalyseAttemptNotice(text: string): AnalysisNotice {
  if (!hasSmsContent(text)) {
    return { message: EMPTY_MESSAGE_REMINDER };
  }
  return { message: MODEL_NOT_CONNECTED_REMINDER };
}
