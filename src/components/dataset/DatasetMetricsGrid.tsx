import type { DatasetQualityMetrics } from '../../types/dataset';

interface DatasetMetricsGridProps {
  metrics: DatasetQualityMetrics;
}

export function DatasetMetricsGrid({ metrics }: DatasetMetricsGridProps) {
  const numberFormatter = new Intl.NumberFormat('en-US');

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-slate-50/60 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-6 lg:divide-x">
        <div className="p-4">
          <p className="text-xs font-medium text-slate-500">Raw Rows Parsed</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {numberFormatter.format(metrics.rawRowsParsed)}
          </p>
        </div>

        <div className="border-slate-200 p-4 sm:border-t lg:border-t-0">
          <p className="text-xs font-medium text-slate-500">Missing / Empty Dropped</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {numberFormatter.format(metrics.missingOrEmptyCount)}
          </p>
        </div>

        <div className="border-slate-200 p-4 sm:border-t lg:border-t-0">
          <p className="text-xs font-medium text-slate-500">Duplicates Removed</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {numberFormatter.format(metrics.duplicateCount)}
          </p>
        </div>

        <div className="border-slate-200 p-4 sm:border-t lg:border-t-0">
          <p className="text-xs font-medium text-slate-500">Final Cleaned Rows</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-blue-700">
            {numberFormatter.format(metrics.cleanedCount)}
          </p>
        </div>

        <div className="border-slate-200 p-4 sm:col-span-2 sm:border-t lg:col-span-2 lg:border-t-0">
          <p className="text-xs font-medium text-slate-500">Class Distribution</p>
          <div className="mt-1.5 space-y-1 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-red-700">Spam</span>
              <span className="font-mono tabular-nums text-slate-800">
                {numberFormatter.format(metrics.spamCount)} ({metrics.spamPercentage.toFixed(1)}%)
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-emerald-700">Ham (Non-Spam)</span>
              <span className="font-mono tabular-nums text-slate-800">
                {numberFormatter.format(metrics.hamCount)} ({metrics.hamPercentage.toFixed(1)}%)
              </span>
            </div>
          </div>
          <div
            className="mt-2 flex h-1.5 w-full overflow-hidden rounded-sm bg-slate-200"
            role="img"
            aria-label={`Class distribution: ${metrics.spamPercentage.toFixed(1)}% spam and ${metrics.hamPercentage.toFixed(1)}% ham`}
          >
            <div
              className="bg-red-600"
              style={{ width: `${metrics.spamPercentage}%` }}
            />
            <div
              className="bg-emerald-600"
              style={{ width: `${metrics.hamPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {metrics.invalidLabelCount > 0 && (
        <p className="text-xs text-slate-600">
          Note: <span className="font-mono tabular-nums font-medium">{numberFormatter.format(metrics.invalidLabelCount)}</span>{' '}
          {metrics.invalidLabelCount === 1 ? 'row had' : 'rows had'} an unrecognised label (neither{' '}
          <span className="font-mono">spam</span> nor <span className="font-mono">ham</span>) and{' '}
          {metrics.invalidLabelCount === 1 ? 'was' : 'were'} excluded during cleaning.
        </p>
      )}
    </div>
  );
}
