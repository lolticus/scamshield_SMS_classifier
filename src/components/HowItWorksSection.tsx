const WORKFLOW_STAGES = [
  {
    step: '01',
    title: 'Dataset Collection & Limitations',
    description:
      'Starts with a labelled SMS dataset (such as the UCI SMS Spam Collection). Historical datasets reflect past English-language spam patterns and may under-represent newer social engineering or localized Malaysian scams (for example, fake parcel delivery fees, LHDN/government alerts, or local bank TAC phishing).',
  },
  {
    step: '02',
    title: 'Text Cleaning & Tokenization',
    description:
      'Drops missing or empty rows, removes duplicate message templates, converts text to lowercase, strips punctuation and special characters, normalizes whitespace, and splits each SMS into clean word tokens.',
  },
  {
    step: '03',
    title: 'Bag of Words Feature Extraction',
    description:
      'Builds a vocabulary strictly from the 80% training split—never from test or user inputs—to prevent data leakage, representing each SMS as numerical word-frequency counts.',
  },
  {
    step: '04',
    title: 'Multinomial Naive Bayes Training & Evaluation',
    description:
      'Uses a seeded 80/20 stratified split, computes class log-priors and Laplace (add-1) smoothed word likelihoods in log space, and audits generalization on the held-out 20% test set with Accuracy, Precision, Recall, F1-Score, and a 2×2 Confusion Matrix.',
  },
  {
    step: '05',
    title: 'Decision Support',
    description:
      'Pairs statistical ML output—an uncalibrated relative probability estimate and word-level log-likelihood highlights—with separate human-authored, rule-based safety recommendations so students always verify unexpected requests independently.',
  },
];

export function HowItWorksSection() {
  return (
    <section
      aria-labelledby="how-it-works-heading"
      className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
    >
      <div>
        <h2
          id="how-it-works-heading"
          className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl"
        >
          How It Works
        </h2>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">
          An overview of the end-to-end 5-stage pipeline powering ScamShield—from raw SMS dataset
          auditing to transparent decision support.
        </p>
      </div>

      <ol className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
        {WORKFLOW_STAGES.map((stage) => (
          <li
            key={stage.step}
            className="flex flex-col rounded-lg border border-slate-200 bg-slate-50/60 p-4"
          >
            <span className="font-mono text-xs font-semibold tabular-nums text-blue-700">
              {stage.step}
            </span>
            <h3 className="mt-1.5 text-sm font-semibold text-slate-900">
              {stage.title}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {stage.description}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
