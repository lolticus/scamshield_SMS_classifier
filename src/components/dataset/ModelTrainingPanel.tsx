import { useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, Play } from 'lucide-react';
import type { TrainedNaiveBayesModel } from '../../utils/naiveBayes';

interface ModelTrainingPanelProps {
  hasDataset: boolean;
  trainedModel: TrainedNaiveBayesModel | null;
  trainingError: string | null;
  onTrainModel: () => void;
}

export function ModelTrainingPanel({
  hasDataset,
  trainedModel,
  trainingError,
  onTrainModel,
}: ModelTrainingPanelProps) {
  const [showTransparency, setShowTransparency] = useState(false);
  const numberFormatter = new Intl.NumberFormat('en-US');

  return (
    <div className="mt-6 space-y-4 border-t border-slate-200 pt-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Multinomial Naive Bayes Training
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
            {hasDataset
              ? 'Creates a reproducible 80/20 stratified split and trains the classifier locally in your browser using the 80% training split only.'
              : 'Upload a valid labelled SMS dataset above to enable model training.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onTrainModel}
          disabled={!hasDataset}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap shrink-0"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          <span>{trainedModel ? 'Retrain Model' : 'Train Model'}</span>
        </button>
      </div>

      {trainingError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
          <p className="leading-relaxed">{trainingError}</p>
        </div>
      )}

      {trainedModel && (
        <div className="space-y-4">
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2.5 text-sm font-medium text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            <span>
              Model trained on {numberFormatter.format(trainedModel.trainCount)} messages. Message
              analysis is now enabled below.
            </span>
          </div>

          <div className="grid grid-cols-1 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-slate-50/60 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            <div className="p-4">
              <p className="text-xs font-medium text-slate-500">
                Training Set (80% · Seed {trainedModel.seed})
              </p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                {numberFormatter.format(trainedModel.trainCount)}
              </p>
              <p className="mt-1 font-mono text-xs tabular-nums text-slate-600">
                {numberFormatter.format(trainedModel.trainCounts.spam)} spam ·{' '}
                {numberFormatter.format(trainedModel.trainCounts.ham)} ham
              </p>
            </div>

            <div className="border-slate-200 p-4 sm:border-t lg:border-t-0">
              <p className="text-xs font-medium text-slate-500">Held-Out Test Set (20%)</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                {numberFormatter.format(trainedModel.testCount)}
              </p>
              <p className="mt-1 font-mono text-xs tabular-nums text-slate-600">
                {numberFormatter.format(trainedModel.testCounts.spam)} spam ·{' '}
                {numberFormatter.format(trainedModel.testCounts.ham)} ham
              </p>
            </div>

            <div className="border-slate-200 p-4 sm:border-t lg:border-t-0">
              <p className="text-xs font-medium text-slate-500">
                Training Vocabulary |V|
              </p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                {numberFormatter.format(trainedModel.vocabularySize)}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Built strictly from training split
              </p>
            </div>

            <div className="border-slate-200 p-4 sm:border-t lg:border-t-0">
              <p className="text-xs font-medium text-slate-500">Class Log-Priors</p>
              <div className="mt-1.5 space-y-1 font-mono text-xs tabular-nums text-slate-700">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-red-700">log P(spam)</span>
                  <span className="font-semibold text-slate-900">
                    {trainedModel.logPriors.spam.toFixed(4)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-emerald-700">log P(ham)</span>
                  <span className="font-semibold text-slate-900">
                    {trainedModel.logPriors.ham.toFixed(4)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-slate-50/50">
        <button
          type="button"
          onClick={() => setShowTransparency((prev) => !prev)}
          aria-expanded={showTransparency}
          aria-controls="model-transparency-content"
          className="flex min-h-[44px] w-full items-center justify-between gap-4 px-4 py-3 text-left text-sm font-medium text-slate-900 transition-colors hover:bg-slate-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg"
        >
          <span>How the Model Learns (Under the Hood)</span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 ${
              showTransparency ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {showTransparency && (
          <div
            id="model-transparency-content"
            className="space-y-3 border-t border-slate-200 px-4 py-4 text-xs leading-relaxed text-slate-600"
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <p>
                  <span className="font-semibold text-slate-900">1. Bayes&apos; Theorem &amp; Class Priors: </span>
                  For each class <span className="font-mono">c</span> (<span className="font-mono">spam</span> or{' '}
                  <span className="font-mono">ham</span>), the model computes the baseline class prior{' '}
                  <span className="font-mono text-slate-800">log P(c) = log(N_c / N_total)</span> using
                  only the 80% stratified training set.
                </p>
                <p>
                  <span className="font-semibold text-slate-900">2. Laplace (Add-1) Smoothing: </span>
                  Each training word&apos;s conditional likelihood is computed as{' '}
                  <span className="font-mono text-slate-800">
                    log P(w | c) = log((count(w, c) + 1) / (total_words_in_c + |V|))
                  </span>
                  . Adding <span className="font-mono">1</span> ensures a word missing from one class
                  never multiplies the probability to zero.
                </p>
              </div>

              <div className="space-y-2">
                <p>
                  <span className="font-semibold text-slate-900">3. Log-Space Inference: </span>
                  Multiplying many small word probabilities can underflow in floating-point math.
                  Instead, prediction sums{' '}
                  <span className="font-mono text-slate-800">log P(c) + sum(log P(w | c))</span> across
                  known training tokens and selects the class with the higher log-posterior score. Words
                  not in the training vocabulary <span className="font-mono">|V|</span> are ignored to
                  prevent data leakage.
                </p>
                <p>
                  <span className="font-semibold text-slate-900">4. TypeScript Implementation: </span>
                  Implemented locally in{' '}
                  <span className="font-mono text-slate-800">src/utils/naiveBayes.ts</span> using{' '}
                  <span className="font-mono text-slate-800">stratifiedTrainTestSplit</span>,{' '}
                  <span className="font-mono text-slate-800">trainNaiveBayes</span> (training), and{' '}
                  <span className="font-mono text-slate-800">predictMessage</span> (inference).
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
