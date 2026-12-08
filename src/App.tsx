import { useState } from 'react';
import { AdversarialSandboxSection } from './components/AdversarialSandboxSection';
import { ClassificationResultSection } from './components/ClassificationResultSection';
import { DatasetPreprocessingSection } from './components/DatasetPreprocessingSection';
import { HeaderIntro } from './components/HeaderIntro';
import { HowItWorksSection } from './components/HowItWorksSection';
import { ModelPerformanceSection } from './components/ModelPerformanceSection';
import { RecommendedActionsSection } from './components/RecommendedActionsSection';
import { SmsInputSection } from './components/SmsInputSection';
import type { ProcessedDataset, SmsLabel } from './types/dataset';
import {
  ModelConnectionState,
  type AnalysisNotice,
  type PredictionFeedbackState,
  type PredictionResult,
} from './types/scamshield';
import {
  evaluateModelOnTestSet,
  type ModelEvaluationResult,
} from './utils/modelEvaluation';
import {
  predictMessage,
  trainNaiveBayes,
  updateNaiveBayesModel,
  type TrainedNaiveBayesModel,
} from './utils/naiveBayes';
import { explainMessagePrediction } from './utils/naiveBayesExplain';
import { hasSmsContent } from './utils/smsInput';

function runAnnotatedPrediction(
  model: TrainedNaiveBayesModel,
  smsText: string
): PredictionResult {
  const result = predictMessage(model, smsText);
  const explanation = explainMessagePrediction(
    model,
    smsText,
    result.spamLogPosterior,
    result.hamLogPosterior
  );
  return {
    ...result,
    analyzedText: smsText,
    explanation,
  };
}

export default function App() {
  const [dataset, setDataset] = useState<ProcessedDataset | null>(null);
  const [baseModel, setBaseModel] = useState<TrainedNaiveBayesModel | null>(null);
  const [trainedModel, setTrainedModel] = useState<TrainedNaiveBayesModel | null>(null);
  const [evaluation, setEvaluation] = useState<ModelEvaluationResult | null>(null);
  const [trainingError, setTrainingError] = useState<string | null>(null);

  const [messageText, setMessageText] = useState('');
  const [notice, setNotice] = useState<AnalysisNotice | null>(null);
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [feedbackState, setFeedbackState] = useState<PredictionFeedbackState | null>(null);

  const modelState = trainedModel
    ? ModelConnectionState.Trained
    : ModelConnectionState.Uninitialized;

  const handleDatasetLoaded = (parsed: ProcessedDataset) => {
    setDataset(parsed);
    setBaseModel(null);
    setTrainedModel(null);
    setEvaluation(null);
    setTrainingError(null);
    setPrediction(null);
    setFeedbackState(null);
    setNotice(null);
  };

  const handleDatasetRemoved = () => {
    setDataset(null);
    setBaseModel(null);
    setTrainedModel(null);
    setEvaluation(null);
    setTrainingError(null);
    setPrediction(null);
    setFeedbackState(null);
    setNotice(null);
  };

  const handleTrainModel = () => {
    if (!dataset) {
      return;
    }

    try {
      const { split, model } = trainNaiveBayes(dataset.cleanedRows);
      // Lock Model Performance evaluation strictly to the original 80/20 split.
      const testEvaluation = evaluateModelOnTestSet(model, split.testRows);
      setBaseModel(model);
      setTrainedModel(model);
      setEvaluation(testEvaluation);
      setTrainingError(null);
      setPrediction(null);
      setFeedbackState(null);
      setNotice(null);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to train the Naive Bayes model on the uploaded dataset.';
      setBaseModel(null);
      setTrainedModel(null);
      setEvaluation(null);
      setTrainingError(message);
    }
  };

  const handleMessageChange = (value: string) => {
    setMessageText(value);
    if (notice) {
      setNotice(null);
    }
  };

  const handleClear = () => {
    setMessageText('');
    setNotice(null);
    setPrediction(null);
    setFeedbackState(null);
  };

  const handleAnalyse = () => {
    if (!trainedModel) {
      return;
    }

    if (!hasSmsContent(messageText)) {
      setNotice({
        message: 'Paste or type an SMS message above before analysing.',
      });
      setPrediction(null);
      setFeedbackState(null);
      return;
    }

    setNotice(null);
    setFeedbackState(null);
    setPrediction(runAnnotatedPrediction(trainedModel, messageText));
  };

  const handleConfirmPrediction = () => {
    if (!prediction) {
      return;
    }
    setFeedbackState({
      kind: 'confirmed',
      label: prediction.predictedLabel,
    });
  };

  const handleCorrectPrediction = (targetLabel: SmsLabel) => {
    if (!trainedModel || !prediction) {
      return;
    }

    const updatedModel = updateNaiveBayesModel(
      trainedModel,
      prediction.analyzedText,
      targetLabel
    );
    setTrainedModel(updatedModel);
    setPrediction(runAnnotatedPrediction(updatedModel, prediction.analyzedText));
    setFeedbackState({
      kind: 'adapted',
      targetLabel,
    });
  };

  const handleResetModel = () => {
    if (!baseModel) {
      return;
    }

    setTrainedModel(baseModel);
    if (prediction) {
      setPrediction(runAnnotatedPrediction(baseModel, prediction.analyzedText));
      setFeedbackState({ kind: 'reset' });
    } else {
      setFeedbackState(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <HeaderIntro />

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <DatasetPreprocessingSection
          dataset={dataset}
          trainedModel={baseModel}
          trainingError={trainingError}
          onDatasetLoaded={handleDatasetLoaded}
          onDatasetRemoved={handleDatasetRemoved}
          onTrainModel={handleTrainModel}
        />

        <ModelPerformanceSection evaluation={evaluation} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
          <div className="lg:col-span-7">
            <SmsInputSection
              messageText={messageText}
              isModelTrained={trainedModel !== null}
              hasPrediction={prediction !== null}
              onMessageChange={handleMessageChange}
              onClear={handleClear}
              onAnalyse={handleAnalyse}
              notice={notice}
            />
          </div>

          <div className="flex flex-col gap-6 lg:col-span-5">
            <ClassificationResultSection
              modelState={modelState}
              prediction={prediction}
              localExamplesLearned={trainedModel?.localExamplesLearned ?? 0}
              feedbackState={feedbackState}
              onConfirmPrediction={handleConfirmPrediction}
              onCorrectPrediction={handleCorrectPrediction}
              onResetModel={handleResetModel}
            />
            <RecommendedActionsSection
              modelState={modelState}
              prediction={prediction}
            />
          </div>
        </div>

        <AdversarialSandboxSection trainedModel={trainedModel} />

        <HowItWorksSection />
      </main>
    </div>
  );
}
