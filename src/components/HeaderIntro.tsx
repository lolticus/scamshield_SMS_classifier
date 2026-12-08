import { Shield } from 'lucide-react';

export function HeaderIntro() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-white"
            aria-hidden="true"
          >
            <Shield className="h-5 w-5" strokeWidth={2} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
            ScamShield
          </h1>
        </div>

        <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
          A straightforward inspection workspace built to help university students review
          potentially suspicious SMS messages—such as unexpected tuition payment alerts,
          scholarship notices, or unfamiliar delivery links—before taking action.
        </p>
      </div>
    </header>
  );
}
