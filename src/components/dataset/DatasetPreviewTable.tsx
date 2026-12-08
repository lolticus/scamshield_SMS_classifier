import type { ParsedDatasetRow } from '../../types/dataset';

interface DatasetPreviewTableProps {
  rows: ParsedDatasetRow[];
  totalCleanedCount: number;
  selectedRowNumber: number;
  onSelectRow: (rowNumber: number) => void;
}

export function DatasetPreviewTable({
  rows,
  totalCleanedCount,
  selectedRowNumber,
  onSelectRow,
}: DatasetPreviewTableProps) {
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900">
          Cleaned Dataset Preview
        </h3>
        <span className="font-mono text-xs tabular-nums text-slate-500">
          Showing first {rows.length} of {totalCleanedCount.toLocaleString('en-US')} cleaned rows
        </span>
      </div>

      <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-medium text-slate-600">
            <tr>
              <th scope="col" className="px-3.5 py-2.5 whitespace-nowrap">
                Row
              </th>
              <th scope="col" className="px-3.5 py-2.5 whitespace-nowrap">
                Label
              </th>
              <th scope="col" className="px-3.5 py-2.5 min-w-[220px]">
                Raw Message
              </th>
              <th scope="col" className="px-3.5 py-2.5 min-w-[240px]">
                Preprocessed Tokens
              </th>
              <th scope="col" className="px-3.5 py-2.5 text-right whitespace-nowrap">
                BoW
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            {rows.map((row) => {
              const isSelected = row.rowNumber === selectedRowNumber;
              return (
                <tr
                  key={row.rowNumber}
                  className={
                    isSelected
                      ? 'bg-blue-50/50 transition-colors'
                      : 'hover:bg-slate-50/80 transition-colors'
                  }
                >
                  <td className="px-3.5 py-3 align-top font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                    #{row.rowNumber}
                  </td>
                  <td className="px-3.5 py-3 align-top whitespace-nowrap">
                    <span
                      className={
                        row.label === 'spam'
                          ? 'font-mono text-xs font-semibold text-red-700'
                          : 'font-mono text-xs font-semibold text-emerald-700'
                      }
                    >
                      {row.label}
                    </span>
                  </td>
                  <td className="px-3.5 py-3 align-top text-xs leading-relaxed text-slate-800 max-w-md break-words">
                    {row.rawMessage}
                  </td>
                  <td className="px-3.5 py-3 align-top font-mono text-xs leading-relaxed text-slate-600 max-w-md break-words">
                    {row.tokens.length > 0 ? row.tokens.join(' · ') : '—'}
                  </td>
                  <td className="px-3.5 py-3 align-top text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onSelectRow(row.rowNumber)}
                      aria-pressed={isSelected}
                      className={`min-h-[36px] rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        isSelected
                          ? 'bg-blue-700 text-white'
                          : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Inspect'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
