import { useMemo, useState } from 'react';
import {
  Cpu,
  FlaskConical,
  Info,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import type { TrainedNaiveBayesModel } from '../utils/naiveBayes';
import {
  evaluateSandboxMessage,
  isSandboxFilterBypassed,
  SANDBOX_PRESETS,
  type SandboxPreset,
  type SandboxPresetId,
} from '../utils/adversarialSandbox';

interface AdversarialSandboxSectionProps {
  trainedModel: TrainedNaiveBayesModel | null;
}

function formatSignedLogOdds(value: number): string {
  if (!Number.isFinite(value)) {
    return '0.00';
  }
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}`;
}

export function AdversarialSandboxSection({
  trainedModel,
}: AdversarialSandboxSectionProps) {
  const [sandboxText, setSandboxText] = useState('');
  const [activePresetId, setActivePresetId] = useState<SandboxPresetId | null>(null);
  const [hasChallengeContext, setHasChallengeContext] = useState(false);

  const evaluation = useMemo(() => {
    if (!trainedModel) {
      return null;
    }
    return evaluateSandboxMessage(trainedModel, sandboxText);
  }, [trainedModel, sandboxText]);

  const isBypassed =
    evaluation !== null && isSandboxFilterBypassed(hasChallengeContext, evaluation);

  const handleSelectPreset = (preset: SandboxPreset) => {
    setActivePresetId(preset.id);
    setHasChallengeContext(true);
    setSandboxText(preset.text);
  };

  const handleTextChange = (nextText: string) => {
    setSandboxText(nextText);

    if (nextText.trim().length === 0) {
      setActivePresetId(null);
      setHasChallengeContext(false);
      return;
    }

    if (activePresetId !== null) {
      const matchedPreset = SANDBOX_PRESETS.find((p) => p.id === activePresetId);
      if (matchedPreset && nextText !== matchedPreset.text) {
        // Keep challenge context active while user edits/pads the loaded preset
        setHasChallengeContext(true);
      }
    }

    if (trainedModel) {
      const nextEval = evaluateSandboxMessage(trainedModel, nextText);
      if (nextEval.knownTokenCount > 0 && nextEval.netLogOdds > 0) {
        setHasChallengeContext(true);
      }
    }
  };

  const handleClearSandbox = () => {
    setSandboxText('');
    setActivePresetId(null);
    setHasChallengeContext(false);
  };

  const isSpamZone = evaluation !== null && evaluation.netLogOdds > 0;
  const barWidthPercent =
    evaluation === null ? 0 : Math.abs(evaluation.tugPositionPercent - 50);

  return (
    <section
      aria-labelledby="adversarial-sandbox-heading"
      className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
    >
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <div className="flex items-center gap-2.5">
            <FlaskConical
              className="h-5 w-5 shrink-0 text-blue-700"
              aria-hidden="true"
            />
            <h2
              id="adversarial-sandbox-heading"
              className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl"
            >
              Beat the Filter: Adversarial Sandbox
            </h2>
          </div>
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
            {trainedModel ? 'Live keystroke inference' : 'Requires trained model'}
          </span>
        </div>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-600">
          Probe how Multinomial Naive Bayes reacts on every keystroke. Load a spam challenge preset
          and edit or pad the text with everyday words to see if you can push the net log-odds
          below <span className="font-mono text-slate-800">0.0</span> without mutating the model.
        </p>
      </div>

      {!trainedModel && (
        <div className="mt-5 rounded-lg bg-slate-50 p-5">
          <div className="flex items-start gap-3.5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 ring-1 ring-slate-200/80"
              aria-hidden="true"
            >
              <Cpu className="h-4 w-4" />
            </div>
            <p className="text-sm leading-relaxed text-slate-600">
              Upload a labelled SMS dataset and click{' '}
              <span className="font-medium text-slate-900">Train Model</span> above to unlock the
              Adversarial Sandbox and experiment with real-time Naive Bayes evasion.
            </p>
          </div>
        </div>
      )}

      {trainedModel && evaluation && (
        <div className="mt-6 space-y-6">
          {/* Challenge Presets Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Scam challenge presets">
              {SANDBOX_PRESETS.map((preset) => {
                const isSelected = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    aria-pressed={isSelected}
                    className={`inline-flex min-h-[40px] items-center justify-center rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {preset.buttonLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleClearSandbox}
              disabled={sandboxText.length === 0 && !hasChallengeContext}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear Sandbox</span>
            </button>
          </div>

          {/* Two-Zone Sandbox Stage: Editable Input + Live Tug-of-War Meter */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left Zone: Live Keystroke Textbox */}
            <div className="lg:col-span-6">
              <label
                htmlFor="sandbox-sms-input"
                className="block text-sm font-medium text-slate-800"
              >
                Sandbox SMS Editor (updates on every keystroke)
              </label>
              <textarea
                id="sandbox-sms-input"
                name="sandboxSms"
                rows={6}
                value={sandboxText}
                onChange={(event) => handleTextChange(event.target.value)}
                placeholder="Select a Scam Challenge Preset above, or type/pad any message to watch the log-odds needle move live..."
                className="mt-2 block w-full resize-y rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/20"
              />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  {evaluation.knownTokenCount === 0
                    ? 'No vocabulary matches yet — falling back to class priors only.'
                    : 'Every recognized word shifts the needle by log P(w | spam) − log P(w | ham).'}
                </span>
                <span
                  data-testid="sandbox-token-counts"
                  className="font-mono tabular-nums whitespace-nowrap shrink-0"
                >
                  {evaluation.knownTokenCount} known · {evaluation.oovTokenCount} OOV
                </span>
              </div>
            </div>

            {/* Right Zone: Log-Odds Tug-of-War Bar & Live Metrics */}
            <div className="space-y-4 lg:col-span-6">
              <div
                className={`rounded-lg border p-5 ${
                  isSpamZone
                    ? 'border-red-200 bg-red-50/50'
                    : 'border-emerald-200 bg-emerald-50/50'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white ring-1 ${
                        isSpamZone
                          ? 'text-red-700 ring-red-200'
                          : 'text-emerald-700 ring-emerald-200'
                      }`}
                      aria-hidden="true"
                    >
                      {isSpamZone ? (
                        <ShieldAlert className="h-5 w-5" />
                      ) : (
                        <ShieldCheck className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-600">
                        Live Classification
                      </p>
                      <p
                        data-testid="sandbox-predicted-label"
                        className={`text-lg font-bold tracking-tight ${
                          isSpamZone ? 'text-red-800' : 'text-emerald-800'
                        }`}
                      >
                        {evaluation.prediction.predictedLabel === 'spam'
                          ? 'Spam Warning'
                          : 'Non-Spam (Ham)'}
                      </p>
                    </div>
                  </div>

                  {isBypassed && (
                    <div
                      data-testid="filter-bypassed-badge"
                      role="status"
                      aria-live="polite"
                      className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-emerald-800"
                    >
                      <ShieldOff className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
                      <span>Filter Bypassed! (False Negative Achieved)</span>
                    </div>
                  )}
                </div>

                {/* Horizontal Log-Odds Tug-of-War Bar centered at 0.0 */}
                <div className="mt-5">
                  <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium">
                    <span className="text-emerald-800">Non-Spam / Ham Zone (&lt; 0.0)</span>
                    <span className="font-mono text-slate-700">0.0</span>
                    <span className="text-red-800">Spam Warning Zone (&gt; 0.0)</span>
                  </div>

                  <div
                    role="meter"
                    aria-label="Log-odds tug-of-war meter"
                    aria-valuemin={-30}
                    aria-valuemax={30}
                    aria-valuenow={Number(evaluation.netLogOdds.toFixed(2))}
                    aria-valuetext={`Net log-odds ${formatSignedLogOdds(evaluation.netLogOdds)}, classified as ${
                      evaluation.prediction.predictedLabel === 'spam'
                        ? 'Spam Warning'
                        : 'Non-Spam (Ham)'
                    }`}
                    className="relative h-6 w-full overflow-hidden rounded-md border border-slate-300 bg-white"
                  >
                    {/* Left (Ham) & Right (Spam) subtle zone backgrounds */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 w-1/2 bg-emerald-50/70"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-0 right-0 w-1/2 bg-red-50/70"
                    />

                    {/* Active directional fill anchored strictly to the 50% (0.0) centerline */}
                    <div
                      aria-hidden="true"
                      className={`absolute inset-y-1 ${
                        isSpamZone
                          ? 'rounded-r-sm bg-red-500/80'
                          : 'rounded-l-sm bg-emerald-600/80'
                      }`}
                      style={
                        evaluation.netLogOdds >= 0
                          ? { left: '50%', width: `${barWidthPercent}%` }
                          : { right: '50%', width: `${barWidthPercent}%` }
                      }
                    />

                    {/* Center 0.0 decision boundary line */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-slate-900/80"
                    />

                    {/* Live Needle */}
                    <div
                      data-testid="tug-of-war-needle"
                      aria-hidden="true"
                      className="absolute inset-y-0 w-1 -translate-x-1/2 bg-slate-950"
                      style={{ left: `${evaluation.tugPositionPercent}%` }}
                    />
                  </div>
                </div>

                {/* Live Numeric Readout Strip */}
                <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-200/80 pt-3.5">
                  <div>
                    <dt className="text-[11px] font-medium text-slate-600">
                      Net Log-Odds
                    </dt>
                    <dd
                      data-testid="sandbox-net-log-odds"
                      className={`mt-0.5 font-mono text-base font-bold tabular-nums ${
                        isSpamZone ? 'text-red-800' : 'text-emerald-800'
                      }`}
                    >
                      {formatSignedLogOdds(evaluation.netLogOdds)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium text-slate-600">
                      Est. P(spam | x)
                    </dt>
                    <dd
                      data-testid="sandbox-spam-prob"
                      className="mt-0.5 font-mono text-base font-bold tabular-nums text-slate-900"
                    >
                      {(evaluation.spamProbability * 100).toFixed(1)}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium text-slate-600">
                      Prior Baseline
                    </dt>
                    <dd
                      data-testid="sandbox-prior-baseline"
                      className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-700"
                    >
                      {formatSignedLogOdds(evaluation.priorLogOdds)}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Concise 2-Sentence Educational Callout on Bayesian Poisoning */}
              <div
                className={`flex items-start gap-2.5 rounded-lg border p-3.5 text-xs leading-relaxed ${
                  isBypassed
                    ? 'border-emerald-200 bg-emerald-50/40 text-slate-800'
                    : 'border-slate-200 bg-slate-50/70 text-slate-700'
                }`}
              >
                <Info
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    isBypassed ? 'text-emerald-700' : 'text-blue-700'
                  }`}
                  aria-hidden="true"
                />
                <p>
                  <span className="font-semibold text-slate-900">
                    Bayesian Poisoning (Word Stuffing):{' '}
                  </span>
                  Because Multinomial Naive Bayes treats every word independently and sums their
                  log-likelihoods, adding benign words like{' '}
                  <span className="font-mono text-slate-900">class</span>,{' '}
                  <span className="font-mono text-slate-900">meeting</span>,{' '}
                  <span className="font-mono text-slate-900">tomorrow</span>, or{' '}
                  <span className="font-mono text-slate-900">bro</span> directly offsets spam trigger
                  scores. Attackers exploit this additive limitation to slip high-risk scam payloads
                  past <span className="font-mono text-slate-900">0.0</span> without removing the
                  malicious link or call-to-action.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
