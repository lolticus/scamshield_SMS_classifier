import { useState } from 'react';
import { BarChart3, CheckCircle2 } from 'lucide-react';
import type { ErrorType, ModelEvaluationResult } from '../utils/modelEvaluation';

interface ModelPerformanceSectionProps {
  evaluation: ModelEvaluationResult | null;
}

type ErrorFilter = 'all' | 'fp' | 'fn';

const ERROR_LIMIT = 8;

function formatPct(ratio: number, isDefined: boolean): string {
  if (!isDefined) {
    return 'N/A';
  }
  return `${(ratio * 100).toFixed(1)}%`;
}

export function ModelPerformanceSection({ evaluation }: ModelPerformanceSectionProps) {
  const [errorFilter, setErrorFilter] = useState<ErrorFilter>('all');
  const numberFormatter = new Intl.NumberFormat('en-US');

  if (!evaluation) {
    return (
      <section
        aria-labelledby="model-performance-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2
            id="model-performance-heading"
            className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl"
          >
            Model Performance
          </h2>
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
            Not evaluated
          </span>
        </div>

        <div className="mt-4 rounded-lg bg-slate-50 p-5">
          <div className="flex items-start gap-3.5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 ring-1 ring-slate-200/80"
              aria-hidden="true"
            >
              <BarChart3 className="h-4 w-4" />
            </div>
            <p className="text-sm leading-relaxed text-slate-600">
              Train the model on an uploaded dataset to view held-out test set metrics and the
              confusion matrix.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const { confusion, totalTestCount, misclassified } = evaluation;
  const filteredErrors = misclassified.filter((item) => {
    if (errorFilter === 'fp') {
      return item.errorType === ('False Positive' satisfies ErrorType);
    }
    if (errorFilter === 'fn') {
      return item.errorType === ('False Negative' satisfies ErrorType);
    }
    return true;
  });
  const displayedErrors = filteredErrors.slice(0, ERROR_LIMIT);

  return (
    <section
      aria-labelledby="model-performance-heading"
      className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div>
          <h2
            id="model-performance-heading"
            className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl"
          >
            Model Performance
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Evaluated on the held-out 20% testing split (
            <span className="font-mono font-medium tabular-nums text-slate-900">
              {numberFormatter.format(totalTestCount)}
            </span>{' '}
            unseen messages, treating <span className="font-mono text-xs">spam</span> as the
            Positive class and <span className="font-mono text-xs">ham</span> as the Negative class).
          </p>
        </div>
        <span className="text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
          Held-out test results
        </span>
      </div>

      {/* Classification Metrics Strip */}
      <div className="mt-6 grid grid-cols-2 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-slate-50/60 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">Accuracy</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {formatPct(evaluation.accuracy, totalTestCount > 0)}
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-slate-500">
            ({numberFormatter.format(confusion.truePositives + confusion.trueNegatives)} /{' '}
            {numberFormatter.format(totalTestCount)})
          </p>
        </div>

        <div className="border-l border-slate-200 p-4 sm:border-l-0">
          <p className="text-xs font-medium text-slate-500">Precision (Spam)</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {formatPct(evaluation.precision, evaluation.precisionDefined)}
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-slate-500">
            TP / (TP + FP): {numberFormatter.format(confusion.truePositives)} /{' '}
            {numberFormatter.format(confusion.truePositives + confusion.falsePositives)}
          </p>
        </div>

        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">Recall (Spam)</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {formatPct(evaluation.recall, evaluation.recallDefined)}
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-slate-500">
            TP / (TP + FN): {numberFormatter.format(confusion.truePositives)} /{' '}
            {numberFormatter.format(confusion.truePositives + confusion.falseNegatives)}
          </p>
        </div>

        <div className="border-l border-slate-200 p-4 sm:border-l-0">
          <p className="text-xs font-medium text-slate-500">F1-Score</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-blue-700">
            {formatPct(evaluation.f1Score, evaluation.f1Defined)}
          </p>
          <p className="mt-1 font-mono text-xs text-slate-500">
            2 · (P · R) / (P + R)
          </p>
        </div>
      </div>

      {/* 2x2 Confusion Matrix + Trade-Off Explanation */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h3 className="text-base font-semibold text-slate-900">
            2×2 Confusion Matrix
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            Exact counts and share of the {numberFormatter.format(totalTestCount)} held-out test
            messages across actual vs. predicted labels.
          </p>

          <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full border-collapse text-sm">
              <thead className="bg-slate-50 text-xs font-medium text-slate-600">
                <tr>
                  <th
                    scope="col"
                    className="border-b border-r border-slate-200 px-4 py-3 text-left"
                  >
                    Actual \ Predicted
                  </th>
                  <th
                    scope="col"
                    className="border-b border-r border-slate-200 px-4 py-3 text-left"
                  >
                    Predicted Spam
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-4 py-3 text-left"
                  >
                    Predicted Non-Spam (Ham)
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th
                    scope="row"
                    className="border-b border-r border-slate-200 bg-slate-50/70 px-4 py-4 text-left text-xs font-semibold text-slate-800 whitespace-nowrap"
                  >
                    Actual Spam (Positive)
                  </th>
                  <td className="border-b border-r border-slate-200 bg-emerald-50/60 px-4 py-4 align-top">
                    <p className="text-xs font-semibold text-emerald-800">
                      True Positive (TP)
                    </p>
                    <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                      {numberFormatter.format(confusion.truePositives)}
                    </p>
                    <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-600">
                      {confusion.truePositiveRatePct.toFixed(1)}% of test set
                    </p>
                  </td>
                  <td className="border-b border-slate-200 bg-red-50/60 px-4 py-4 align-top">
                    <p className="text-xs font-semibold text-red-800">
                      False Negative (FN)
                    </p>
                    <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                      {numberFormatter.format(confusion.falseNegatives)}
                    </p>
                    <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-600">
                      {confusion.falseNegativeRatePct.toFixed(1)}% of test set
                    </p>
                  </td>
                </tr>
                <tr>
                  <th
                    scope="row"
                    className="border-r border-slate-200 bg-slate-50/70 px-4 py-4 text-left text-xs font-semibold text-slate-800 whitespace-nowrap"
                  >
                    Actual Non-Spam (Ham)
                  </th>
                  <td className="border-r border-slate-200 bg-amber-50/60 px-4 py-4 align-top">
                    <p className="text-xs font-semibold text-amber-800">
                      False Positive (FP)
                    </p>
                    <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                      {numberFormatter.format(confusion.falsePositives)}
                    </p>
                    <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-600">
                      {confusion.falsePositiveRatePct.toFixed(1)}% of test set
                    </p>
                  </td>
                  <td className="bg-emerald-50/60 px-4 py-4 align-top">
                    <p className="text-xs font-semibold text-emerald-800">
                      True Negative (TN)
                    </p>
                    <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                      {numberFormatter.format(confusion.trueNegatives)}
                    </p>
                    <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-600">
                      {confusion.trueNegativeRatePct.toFixed(1)}% of test set
                    </p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5">
          <h3 className="text-base font-semibold text-slate-900">
            Understanding the Error Trade-Off
          </h3>
          <div className="mt-3 space-y-3 rounded-lg border border-slate-200 bg-slate-50/60 p-4 text-xs leading-relaxed text-slate-600">
            <div>
              <p className="font-semibold text-amber-900">
                False Positives (Legitimate SMS flagged as Spam)
              </p>
              <p className="mt-1">
                Happens when a real message—such as a professor&apos;s room change, campus security
                update, or bursar receipt—contains urgent wording or numbers that look spam-like.
                Too many false positives cause frustration and missed important alerts.
              </p>
            </div>
            <div className="border-t border-slate-200 pt-3">
              <p className="font-semibold text-red-900">
                False Negatives (Scam SMS missed as Non-Spam)
              </p>
              <p className="mt-1">
                Happens when a real scam or phishing text slips past the filter undetected. In a
                university setting, false negatives carry higher risk because a single missed scam
                can expose students to phishing links, stolen campus logins, or financial loss.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Misclassified Test Examples */}
      <div className="mt-6 border-t border-slate-200 pt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Misclassified Held-Out Test Messages
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              {misclassified.length === 0
                ? 'Every message in the held-out 20% test split was classified correctly.'
                : `Showing ${displayedErrors.length} of ${filteredErrors.length} matching misclassified test messages (capped at ${ERROR_LIMIT} examples).`}
            </p>
          </div>

          {misclassified.length > 0 && (
            <div
              role="group"
              aria-label="Filter misclassified test messages"
              className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start sm:self-auto"
            >
              <button
                type="button"
                onClick={() => setErrorFilter('all')}
                aria-pressed={errorFilter === 'all'}
                className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  errorFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({misclassified.length})
              </button>
              <button
                type="button"
                onClick={() => setErrorFilter('fp')}
                aria-pressed={errorFilter === 'fp'}
                className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  errorFilter === 'fp'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                False Positives ({confusion.falsePositives})
              </button>
              <button
                type="button"
                onClick={() => setErrorFilter('fn')}
                aria-pressed={errorFilter === 'fn'}
                className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  errorFilter === 'fn'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                False Negatives ({confusion.falseNegatives})
              </button>
            </div>
          )}
        </div>

        {misclassified.length === 0 ? (
          <div className="mt-3 flex items-center gap-3 rounded-lg bg-slate-50 px-4 py-4 text-sm text-slate-700">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            <p>
              0 misclassified messages found in this held-out test split.
            </p>
          </div>
        ) : displayedErrors.length === 0 ? (
          <div className="mt-3 rounded-lg bg-slate-50 px-4 py-4 text-sm text-slate-600">
            No {errorFilter === 'fp' ? 'False Positive' : 'False Negative'} examples occurred in this
            held-out test split.
          </div>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-medium text-slate-600">
                <tr>
                  <th scope="col" className="px-3.5 py-2.5 whitespace-nowrap">
                    Row
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 whitespace-nowrap">
                    Error Type
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 whitespace-nowrap">
                    Actual
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 whitespace-nowrap">
                    Predicted
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 min-w-[260px]">
                    SMS Message
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {displayedErrors.map((item) => (
                  <tr key={`${item.rowNumber}-${item.errorType}`} className="hover:bg-slate-50/70">
                    <td className="px-3.5 py-3 align-top font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                      #{item.rowNumber}
                    </td>
                    <td className="px-3.5 py-3 align-top whitespace-nowrap">
                      <span
                        className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${
                          item.errorType === 'False Positive'
                            ? 'border-amber-200 bg-amber-50 text-amber-900'
                            : 'border-red-200 bg-red-50 text-red-900'
                        }`}
                      >
                        {item.errorType}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 align-top font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                      {item.actualLabel}
                    </td>
                    <td className="px-3.5 py-3 align-top font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                      {item.predictedLabel}
                    </td>
                    <td className="px-3.5 py-3 align-top text-xs leading-relaxed text-slate-800 break-words">
                      {item.rawMessage}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
