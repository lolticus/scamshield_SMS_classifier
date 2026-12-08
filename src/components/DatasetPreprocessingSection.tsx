import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { AlertCircle, FileSpreadsheet, Trash2, Upload } from 'lucide-react';
import type { ProcessedDataset } from '../types/dataset';
import { parseAndCleanDataset } from '../utils/datasetParser';
import type { TrainedNaiveBayesModel } from '../utils/naiveBayes';
import { BagOfWordsDemo } from './dataset/BagOfWordsDemo';
import { DatasetMetricsGrid } from './dataset/DatasetMetricsGrid';
import { DatasetPreviewTable } from './dataset/DatasetPreviewTable';
import { ModelTrainingPanel } from './dataset/ModelTrainingPanel';

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.csv', '.tsv', '.txt'];

interface DatasetPreprocessingSectionProps {
  dataset: ProcessedDataset | null;
  trainedModel: TrainedNaiveBayesModel | null;
  trainingError: string | null;
  onDatasetLoaded: (dataset: ProcessedDataset) => void;
  onDatasetRemoved: () => void;
  onTrainModel: () => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function hasSupportedExtension(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function DatasetPreprocessingSection({
  dataset,
  trainedModel,
  trainingError,
  onDatasetLoaded,
  onDatasetRemoved,
  onTrainModel,
}: DatasetPreprocessingSectionProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedRowNumber, setSelectedRowNumber] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const processFile = async (file: File) => {
    setErrorMessage(null);

    if (!hasSupportedExtension(file.name)) {
      setErrorMessage(
        'Unsupported file extension. Please upload a .csv, .tsv, or tab-separated .txt file.'
      );
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setErrorMessage(
        'The selected file exceeds the 15 MB browser inspection limit. Please upload a smaller dataset file.'
      );
      return;
    }

    try {
      const content = await file.text();
      const parsed = parseAndCleanDataset(content, file.name, file.size);
      onDatasetLoaded(parsed);
      setSelectedRowNumber(parsed.previewRows[0]?.rowNumber ?? null);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to parse the selected file. Check that it contains valid ham and spam rows.';
      setErrorMessage(message);
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      void processFile(file);
    }
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleRemoveDataset = () => {
    onDatasetRemoved();
    setSelectedRowNumber(null);
    setErrorMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const activePreviewRow =
    dataset?.previewRows.find((row) => row.rowNumber === selectedRowNumber) ??
    dataset?.previewRows[0] ??
    null;

  return (
    <section
      aria-labelledby="dataset-preprocessing-heading"
      className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2
            id="dataset-preprocessing-heading"
            className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl"
          >
            Dataset &amp; Preprocessing
          </h2>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">
            Upload a labelled SMS dataset in <span className="font-mono text-xs">.csv</span>,{' '}
            <span className="font-mono text-xs">.tsv</span>, or tab-separated{' '}
            <span className="font-mono text-xs">.txt</span> format to audit data quality, inspect
            cleaned tokens, and train the Naive Bayes model.
          </p>
        </div>

        {dataset && (
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <FileSpreadsheet className="h-4 w-4 text-blue-700 shrink-0" aria-hidden="true" />
              <span className="font-medium text-slate-900 max-w-[180px] truncate">
                {dataset.fileName}
              </span>
              <span aria-hidden="true">·</span>
              <span>{dataset.detectedFormat}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{formatFileSize(dataset.fileSizeBytes)}</span>
            </div>

            <button
              type="button"
              onClick={handleRemoveDataset}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Remove Dataset</span>
            </button>
          </div>
        )}
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`mt-5 rounded-lg border border-dashed px-5 py-6 transition-colors ${
          isDragging
            ? 'border-blue-600 bg-blue-50/40'
            : 'border-slate-300 bg-slate-50/60'
        }`}
      >
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-900">
              {dataset ? 'Replace uploaded SMS dataset' : 'Upload labelled SMS dataset'}
            </p>
            <p className="text-xs leading-relaxed text-slate-600">
              Supports header rows (<span className="font-mono">label,text</span> or{' '}
              <span className="font-mono">v1,v2</span>) or headerless UCI SMS Spam Collection files
              with <span className="font-mono">ham</span> / <span className="font-mono">spam</span>{' '}
              in column 1 and message text in column 2.
            </p>
          </div>

          <div className="shrink-0">
            <input
              ref={fileInputRef}
              id="sms-dataset-upload"
              type="file"
              tabIndex={-1}
              aria-hidden="true"
              accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
              onChange={handleFileChange}
              className="sr-only"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>{dataset ? 'Upload New File' : 'Choose Dataset File'}</span>
            </button>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
          <p className="leading-relaxed">{errorMessage}</p>
        </div>
      )}

      {dataset && (
        <div className="mt-6 space-y-6">
          <DatasetMetricsGrid metrics={dataset.metrics} />

          <DatasetPreviewTable
            rows={dataset.previewRows}
            totalCleanedCount={dataset.metrics.cleanedCount}
            selectedRowNumber={activePreviewRow?.rowNumber ?? dataset.previewRows[0].rowNumber}
            onSelectRow={setSelectedRowNumber}
          />

          {activePreviewRow && (
            <BagOfWordsDemo
              previewRows={dataset.previewRows}
              selectedRow={activePreviewRow}
              onSelectRow={setSelectedRowNumber}
              bagOfWords={dataset.bagOfWords}
            />
          )}
        </div>
      )}

      <ModelTrainingPanel
        hasDataset={dataset !== null}
        trainedModel={trainedModel}
        trainingError={trainingError}
        onTrainModel={onTrainModel}
      />
    </section>
  );
}
