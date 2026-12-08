import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Cpu,
  GraduationCap,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { SmsLabel } from '../types/dataset';
import { ModelConnectionState, type ClassificationSectionProps } from '../types/scamshield';
import { UNINITIALIZED_MODEL_MESSAGE } from '../utils/smsInput';

function formatLogRatio(ratio: number): string {
  const sign = ratio > 0 ? '+' : '';
  return `${sign}${ratio.toFixed(2)}`;
}

export function ClassificationResultSection({
  modelState,
  prediction,
  localExamplesLearned,
  feedbackState,
  onConfirmPrediction,
  onCorrectPrediction,
  onResetModel,
}: ClassificationSectionProps) {
  const isTrained = modelState === ModelConnectionState.Trained;
  const statusText = !isTrained
    ? 'Not initialized'
    : prediction
      ? 'Statistical ML output'
      : 'Ready';

  const oppositeClass: SmsLabel | null = prediction
    ? prediction.predictedLabel === 'ham'
      ? 'spam'
      : 'ham'
    : null;

  const isConfirmed =
    feedbackState?.kind === 'confirmed' &&
    prediction !== null &&
    feedbackState.label === prediction.predictedLabel;

  return (
    <section
      aria-labelledby="classification-result-heading"
      data-model-state={modelState}
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2
            id="classification-result-heading"
            className="text-lg font-semibold tracking-tight text-slate-900"
          >
            Machine Learning Output
          </h2>
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
            {statusText}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-slate-500">
          Statistical Naive Bayes classification &amp; token likelihoods
        </p>
      </div>

      {isTrained && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
          <span
            data-testid="local-adaptation-counter"
            className="font-mono text-xs font-medium tabular-nums text-slate-700"
          >
            {localExamplesLearned}{' '}
            {localExamplesLearned === 1 ? 'local example' : 'local examples'} learned
          </span>

          <button
            type="button"
            onClick={onResetModel}
            disabled={localExamplesLearned === 0}
            className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Model</span>
          </button>
        </div>
      )}

      {!isTrained && (
        <div className="mt-4 rounded-lg bg-slate-50 p-5">
          <div className="flex items-start gap-3.5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 ring-1 ring-slate-200/80"
              aria-hidden="true"
            >
              <Cpu className="h-4 w-4" />
            </div>
            <p className="text-sm leading-relaxed text-slate-600">
              {UNINITIALIZED_MODEL_MESSAGE}
            </p>
          </div>
        </div>
      )}

      {isTrained && !prediction && (
        <div className="mt-4 rounded-lg bg-slate-50 p-5">
          <div className="flex items-start gap-3.5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-blue-700 ring-1 ring-slate-200/80"
              aria-hidden="true"
            >
              <Cpu className="h-4 w-4" />
            </div>
            <p className="text-sm leading-relaxed text-slate-600">
              Model trained and ready. Enter an SMS message and click{' '}
              <span className="font-medium text-slate-900">Analyse Message</span> to inspect the
              statistical prediction and word-level likelihoods.
            </p>
          </div>
        </div>
      )}

      {isTrained && prediction && oppositeClass && (
        <div className="mt-4 space-y-4">
          {/* Classification Label & Uncalibrated Posterior Percentage */}
          <div
            className={`rounded-lg border p-5 ${
              prediction.predictedLabel === 'spam'
                ? 'border-red-200 bg-red-50/70'
                : 'border-emerald-200 bg-emerald-50/70'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white ring-1 ${
                    prediction.predictedLabel === 'spam'
                      ? 'text-red-700 ring-red-200'
                      : 'text-emerald-700 ring-emerald-200'
                  }`}
                  aria-hidden="true"
                >
                  {prediction.predictedLabel === 'spam' ? (
                    <ShieldAlert className="h-5 w-5" />
                  ) : (
                    <ShieldCheck className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-600">Predicted Class</p>
                  <p
                    className={`text-lg font-bold tracking-tight ${
                      prediction.predictedLabel === 'spam'
                        ? 'text-red-800'
                        : 'text-emerald-800'
                    }`}
                  >
                    {prediction.predictedLabel === 'spam'
                      ? 'Spam Warning'
                      : 'Non-Spam (Ham)'}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className="text-xs font-medium text-slate-600">
                  Estimated Spam Score
                </p>
                <p className="font-mono text-xl font-bold tabular-nums text-slate-900">
                  {(prediction.explanation.estimatedSpamProbability * 100).toFixed(1)}%
                </p>
                <p className="font-mono text-[11px] tabular-nums text-slate-500">
                  Non-spam: {(prediction.explanation.estimatedHamProbability * 100).toFixed(1)}%
                </p>
              </div>
            </div>
          </div>

          {/* Incremental Online Learning Feedback Controls */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 space-y-3">
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Incremental Online Learning (Local Adaptation)
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                Help adapt the model to new or local scam phrasing during this session without
                re-uploading a dataset.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onConfirmPrediction}
                disabled={isConfirmed}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:cursor-default disabled:border-emerald-200 disabled:bg-emerald-50 disabled:text-emerald-800 whitespace-nowrap shrink-0"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isConfirmed ? 'Prediction Confirmed' : 'Confirm Prediction'}</span>
              </button>

              <button
                type="button"
                onClick={() => onCorrectPrediction(oppositeClass)}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0"
              >
                <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {oppositeClass === 'spam'
                    ? 'Incorrect? Teach Model as Spam'
                    : 'Incorrect? Teach Model as Ham'}
                </span>
              </button>
            </div>

            {feedbackState && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-start gap-2 text-xs text-slate-700"
              >
                <CheckCircle2
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700"
                  aria-hidden="true"
                />
                <span>
                  {feedbackState.kind === 'confirmed' &&
                    `Confirmed as ${
                      feedbackState.label === 'spam' ? 'Spam Warning' : 'Non-Spam (Ham)'
                    }. No weight changes applied.`}
                  {feedbackState.kind === 'adapted' &&
                    `Model updated with this message as ${
                      feedbackState.targetLabel === 'spam' ? 'Spam' : 'Ham'
                    }. Word frequencies, priors, and highlights have been recomputed above.`}
                  {feedbackState.kind === 'reset' &&
                    'Model restored to the original 80% training split weights.'}
                </span>
              </div>
            )}
          </div>

          {/* Uncalibrated Probability Caveat */}
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 text-xs leading-relaxed text-amber-950">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <p>
              <span className="font-semibold">Uncalibrated Score Caveat: </span>
              Multinomial Naive Bayes treats words as conditionally independent (the &ldquo;naive&rdquo;
              assumption) and is trained on a general historical dataset. This percentage reflects
              the model&apos;s uncalibrated relative score, not a calibrated real-world probability
              of fraud.
            </p>
          </div>

          {/* Inline Token-Level Likelihood Highlights */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-xs font-semibold text-slate-900">
                Token-Level Likelihood Breakdown
              </p>
              <span className="font-mono text-[11px] tabular-nums text-slate-500">
                {prediction.explanation.knownTokenCount} known ·{' '}
                {prediction.explanation.oovTokenCount} ignored (OOV)
              </span>
            </div>

            <div
              aria-label="Analysed SMS with word likelihood highlights"
              className="rounded-md border border-slate-200 bg-white p-3 text-sm leading-7 text-slate-800 break-words"
            >
              {prediction.explanation.segments.map((segment, index) => {
                if (!segment.isWord || !segment.inVocabulary) {
                  return (
                    <span
                      key={`${index}-${segment.text}`}
                      title={
                        segment.isWord
                          ? 'Out-of-vocabulary word (ignored by model)'
                          : undefined
                      }
                      className={segment.isWord ? 'text-slate-500' : undefined}
                    >
                      {segment.text}
                    </span>
                  );
                }

                if (segment.direction === 'spam') {
                  return (
                    <mark
                      key={`${index}-${segment.text}`}
                      title={`Pushed toward Spam (log-likelihood ratio ${formatLogRatio(segment.logLikelihoodRatio ?? 0)})`}
                      className="rounded bg-red-100 px-1 py-0.5 font-medium text-red-900"
                    >
                      {segment.text}
                    </mark>
                  );
                }

                if (segment.direction === 'ham') {
                  return (
                    <mark
                      key={`${index}-${segment.text}`}
                      title={`Pushed toward Non-Spam (log-likelihood ratio ${formatLogRatio(segment.logLikelihoodRatio ?? 0)})`}
                      className="rounded bg-sky-100 px-1 py-0.5 font-medium text-sky-900"
                    >
                      {segment.text}
                    </mark>
                  );
                }

                return (
                  <span key={`${index}-${segment.text}`}>{segment.text}</span>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
              <span>
                <span className="inline-block rounded bg-red-100 px-1.5 py-0.5 font-medium text-red-900">
                  Red highlight
                </span>{' '}
                = pushed toward Spam
              </span>
              <span>
                <span className="inline-block rounded bg-sky-100 px-1.5 py-0.5 font-medium text-sky-900">
                  Blue highlight
                </span>{' '}
                = pushed toward Ham
              </span>
              <span>Unhighlighted = ignored out-of-vocabulary word</span>
            </div>

            {prediction.explanation.topContributingTokens.length > 0 && (
              <div className="border-t border-slate-200 pt-3">
                <p className="text-[11px] font-medium text-slate-600">
                  Top Contributing Tokens: <span className="font-mono">log P(w | spam) − log P(w | ham)</span>
                </p>
                <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {prediction.explanation.topContributingTokens.map((item) => (
                    <div
                      key={item.token}
                      className="flex items-center justify-between gap-2 rounded bg-white px-2.5 py-1.5 text-xs ring-1 ring-slate-200/80"
                    >
                      <span className="font-mono text-slate-900 truncate">
                        {item.token}
                        {item.occurrencesInMessage > 1
                          ? ` ×${item.occurrencesInMessage}`
                          : ''}
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                          item.direction === 'spam'
                            ? 'text-red-700'
                            : item.direction === 'ham'
                              ? 'text-sky-700'
                              : 'text-slate-600'
                        }`}
                      >
                        {formatLogRatio(item.logLikelihoodRatio)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Log-Posterior Summary */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 text-xs">
            <p className="font-medium text-slate-700">Log-Posterior Comparison</p>
            <div className="mt-2 space-y-1.5 font-mono tabular-nums">
              <div className="flex items-center justify-between gap-2">
                <span className="text-red-700">Spam log-score</span>
                <span className="font-semibold text-slate-900">
                  {prediction.spamLogPosterior.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-emerald-700">Ham log-score</span>
                <span className="font-semibold text-slate-900">
                  {prediction.hamLogPosterior.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-1.5 text-slate-600">
                <span>Known training tokens matched</span>
                <span>
                  {prediction.matchedTokenCount} / {prediction.totalInputTokenCount}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
