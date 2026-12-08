import { AlertTriangle, ShieldAlert, ShieldCheck } from 'lucide-react';
import { ModelConnectionState, type RecommendedActionsSectionProps } from '../types/scamshield';
import { UNINITIALIZED_ACTIONS_MESSAGE } from '../utils/smsInput';

const SPAM_SAFETY_RULES = [
  'Do not tap links, download attachments, or call phone numbers embedded in the SMS.',
  'Independently verify unexpected parcel notices, OTP requests, university bursar alerts, or bank/government messages using official apps, manually typed websites, or verified hotline numbers.',
  'Never share passwords, TAC/OTP verification codes, MyKad/student IDs, or banking credentials over SMS.',
  'Report the message to your university IT security office or official bank fraud desk, then block the sender.',
];

const HAM_SAFETY_RULES = [
  'Treat this statistical result as one signal only—never as proof that an unexpected request is safe.',
  'Always independently verify unexpected links, OTP/TAC requests, parcel delivery fees, or bank, government, and university alerts through official apps, official websites, or verified hotline numbers rather than replying or clicking SMS links.',
  'Be extra cautious with localized Malaysian scams (such as fake Pos Laju/J&T parcel fees, LHDN/JPJ notices, DuitNow/bank TAC alerts, or local campus impersonation) that may not appear in historical datasets.',
];

export function RecommendedActionsSection({
  modelState,
  prediction,
}: RecommendedActionsSectionProps) {
  const isTrained = modelState === ModelConnectionState.Trained;
  const statusLabel = !isTrained || !prediction ? 'Awaiting analysis' : 'Rule-based guidance';

  return (
    <section
      aria-labelledby="recommended-actions-heading"
      data-model-state={modelState}
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2
            id="recommended-actions-heading"
            className="text-lg font-semibold tracking-tight text-slate-900"
          >
            Rule-Based Safety Recommendations
          </h2>
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
            {statusLabel}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-slate-500">
          Human-authored safety rules separate from statistical ML scoring
        </p>
      </div>

      {!prediction ? (
        <div className="mt-4 rounded-lg bg-slate-50 p-5">
          <div className="flex items-start gap-3.5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 ring-1 ring-slate-200/80"
              aria-hidden="true"
            >
              <ShieldCheck className="h-4 w-4" />
            </div>
            <p className="text-sm leading-relaxed text-slate-600">
              {UNINITIALIZED_ACTIONS_MESSAGE}
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {prediction.predictedLabel === 'ham' && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/80 p-3.5 text-xs leading-relaxed text-amber-950">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <p>
                <span className="font-semibold">Important Non-Spam Warning: </span>
                A &ldquo;Non-Spam (Ham)&rdquo; prediction does <span className="font-semibold">not</span>{' '}
                guarantee a message is safe or legitimate—especially against novel scams or
                localized Malaysian scams not represented in the historical UCI dataset.
              </p>
            </div>
          )}

          <div className="rounded-lg bg-slate-50 p-5">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-900">
              {prediction.predictedLabel === 'spam' ? (
                <ShieldAlert className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
              )}
              <span>
                {prediction.predictedLabel === 'spam'
                  ? 'Immediate Safety Steps for Suspected Spam'
                  : 'Independent Verification Rules'}
              </span>
            </div>

            <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-relaxed text-slate-700">
              {(prediction.predictedLabel === 'spam'
                ? SPAM_SAFETY_RULES
                : HAM_SAFETY_RULES
              ).map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
