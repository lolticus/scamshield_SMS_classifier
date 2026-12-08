import type { BagOfWordsSummary, ParsedDatasetRow } from '../../types/dataset';
import { computeDocumentBowVector } from '../../utils/bagOfWords';
import { preprocessSmsText } from '../../utils/textPreprocessing';

interface BagOfWordsDemoProps {
  previewRows: ParsedDatasetRow[];
  selectedRow: ParsedDatasetRow;
  onSelectRow: (rowNumber: number) => void;
  bagOfWords: BagOfWordsSummary;
}

export function BagOfWordsDemo({
  previewRows,
  selectedRow,
  onSelectRow,
  bagOfWords,
}: BagOfWordsDemoProps) {
  const trace = preprocessSmsText(selectedRow.rawMessage);
  const vectorEntries = computeDocumentBowVector(
    selectedRow.tokens,
    bagOfWords.topTokens
  );

  return (
    <div className="space-y-6 border-t border-slate-200 pt-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Why Preprocessing Is Required
          </h3>
          <dl className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-600">
            <div>
              <dt className="inline font-medium text-slate-900">Lowercasing: </dt>
              <dd className="inline">
                Merges words like <span className="font-mono text-xs">FREE</span> and{' '}
                <span className="font-mono text-xs">free</span> so capitalization changes do not
                fragment vocabulary counts.
              </dd>
            </div>
            <div>
              <dt className="inline font-medium text-slate-900">Punctuation Removal: </dt>
              <dd className="inline">
                Strips symbols and extra punctuation (<span className="font-mono text-xs">!!!</span>,{' '}
                <span className="font-mono text-xs">£</span>, dashes) so noisy characters do not
                obscure base words.
              </dd>
            </div>
            <div>
              <dt className="inline font-medium text-slate-900">Deduplication: </dt>
              <dd className="inline">
                Drops repeated identical messages so copied templates cannot artificially inflate
                token frequencies before training.
              </dd>
            </div>
            <div>
              <dt className="inline font-medium text-slate-900">Tokenization: </dt>
              <dd className="inline">
                Splits normalized SMS text into clean individual words that can be counted
                consistently.
              </dd>
            </div>
          </dl>
        </div>

        <div>
          <h3 className="text-base font-semibold text-slate-900">
            How Bag of Words (BoW) Works
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Machine learning models require numeric inputs rather than raw strings. Bag of Words
            collects every unique token across your cleaned dataset into a shared vocabulary
            (currently{' '}
            <span className="font-mono font-medium tabular-nums text-slate-900">
              {bagOfWords.vocabularySize.toLocaleString('en-US')}
            </span>{' '}
            unique tokens across{' '}
            <span className="font-mono font-medium tabular-nums text-slate-900">
              {bagOfWords.totalTokenCount.toLocaleString('en-US')}
            </span>{' '}
            total occurrences), then represents each SMS as a vector counting how often each
            vocabulary word appears in that message.
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h4 className="text-sm font-semibold text-slate-900">
              Bag of Words Vector Preview (Top {vectorEntries.length} Dataset Tokens)
            </h4>
            <p className="mt-0.5 text-xs text-slate-600">
              Select a cleaned message from the preview to inspect its preprocessing output and
              numerical frequency vector.
            </p>
          </div>

          <div className="shrink-0">
            <label htmlFor="bow-row-selector" className="sr-only">
              Select message for Bag of Words preview
            </label>
            <select
              id="bow-row-selector"
              value={selectedRow.rowNumber}
              onChange={(event) => onSelectRow(Number(event.target.value))}
              className="min-h-[40px] max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/20"
            >
              {previewRows.map((row) => (
                <option key={row.rowNumber} value={row.rowNumber}>
                  Row #{row.rowNumber} ({row.label}):{' '}
                  {row.rawMessage.length > 36
                    ? `${row.rawMessage.slice(0, 36)}...`
                    : row.rawMessage}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-200/80 pt-4 md:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Selected SMS (#{selectedRow.rowNumber} · {selectedRow.label})
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-800 break-words">
              {selectedRow.rawMessage}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">
              Normalized &amp; Tokenized ({trace.tokens.length} tokens)
            </p>
            <p className="mt-1 font-mono text-xs leading-relaxed text-slate-700 break-words">
              {trace.tokens.length > 0 ? trace.tokens.join(' · ') : '—'}
            </p>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium whitespace-nowrap">
                  Vocabulary Token
                </th>
                {vectorEntries.map((entry) => (
                  <th
                    key={entry.token}
                    scope="col"
                    className="px-3 py-2 text-center font-mono font-medium text-slate-800 whitespace-nowrap"
                  >
                    {entry.token}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <th
                  scope="row"
                  className="px-3 py-2 font-medium text-slate-700 whitespace-nowrap"
                >
                  Count in Selected SMS
                </th>
                {vectorEntries.map((entry) => (
                  <td
                    key={entry.token}
                    className={`px-3 py-2 text-center font-mono tabular-nums ${
                      entry.documentFrequency > 0
                        ? 'bg-blue-50 font-semibold text-blue-800'
                        : 'text-slate-400'
                    }`}
                  >
                    {entry.documentFrequency}
                  </td>
                ))}
              </tr>
              <tr>
                <th
                  scope="row"
                  className="px-3 py-2 font-medium text-slate-500 whitespace-nowrap"
                >
                  Total in Uploaded Dataset
                </th>
                {vectorEntries.map((entry) => (
                  <td
                    key={entry.token}
                    className="px-3 py-2 text-center font-mono tabular-nums text-slate-600"
                  >
                    {entry.datasetTotalFrequency.toLocaleString('en-US')}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="font-medium text-slate-700">Numerical Vector:</span>
          <code className="font-mono text-slate-800">
            [{vectorEntries.map((entry) => entry.documentFrequency).join(', ')}]
          </code>
        </div>
      </div>
    </div>
  );
}
