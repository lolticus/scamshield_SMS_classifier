import { Info, RotateCcw, SearchCheck } from 'lucide-react';
import type { AnalysisNotice } from '../types/scamshield';
import { getCharacterCount, hasSmsContent } from '../utils/smsInput';

interface SmsInputSectionProps {
  messageText: string;
  isModelTrained: boolean;
  hasPrediction: boolean;
  onMessageChange: (value: string) => void;
  onClear: () => void;
  onAnalyse: () => void;
  notice: AnalysisNotice | null;
}

export function SmsInputSection({
  messageText,
  isModelTrained,
  hasPrediction,
  onMessageChange,
  onClear,
  onAnalyse,
  notice,
}: SmsInputSectionProps) {
  const charCount = getCharacterCount(messageText);
  const canClear = hasSmsContent(messageText) || notice !== null || hasPrediction;

  return (
    <section
      aria-labelledby="sms-input-heading"
      className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
    >
      <div className="flex flex-col gap-1">
        <h2
          id="sms-input-heading"
          className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl"
        >
          SMS Message Input
        </h2>
        <p className="text-sm leading-relaxed text-slate-600">
          Paste or type the full text of the SMS message you want to inspect.
        </p>
      </div>

      <div className="mt-5">
        <label
          htmlFor="sms-message-input"
          className="block text-sm font-medium text-slate-800"
        >
          Suspicious SMS text
        </label>
        <textarea
          id="sms-message-input"
          name="smsMessage"
          rows={7}
          value={messageText}
          onChange={(event) => onMessageChange(event.target.value)}
          placeholder="Paste an SMS message here (for example: 'University Bursar: Your semester tuition hold requires urgent verification at...')"
          className="mt-2 block w-full resize-y rounded-lg border border-slate-300 bg-white px-4 py-3 text-base leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/20"
        />

        <div className="mt-2 flex items-center justify-between gap-4 text-xs text-slate-500">
          <span>Include sender details or links if present in the original text.</span>
          <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
            {charCount} {charCount === 1 ? 'char' : 'chars'}
          </span>
        </div>
      </div>

      {!isModelTrained && (
        <div
          role="status"
          className="mt-5 flex items-start gap-3 rounded-lg bg-slate-50 px-4 py-3 text-xs text-slate-600"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          <p className="leading-relaxed">
            Upload a labelled dataset and click <span className="font-medium text-slate-800">Train Model</span> above to enable message analysis.
          </p>
        </div>
      )}

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="mt-5 flex items-start gap-3 rounded-lg bg-slate-50 px-4 py-3.5 text-sm text-slate-700"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
          <p className="leading-relaxed">{notice.message}</p>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
        <button
          type="button"
          onClick={onClear}
          disabled={!canClear}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Clear</span>
        </button>

        <button
          type="button"
          onClick={onAnalyse}
          disabled={!isModelTrained}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap shrink-0"
        >
          <SearchCheck className="h-4 w-4" aria-hidden="true" />
          <span>Analyse Message</span>
        </button>
      </div>
    </section>
  );
}
