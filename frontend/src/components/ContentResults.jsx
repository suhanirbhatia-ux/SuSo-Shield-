import { useState } from 'react';

const SEVERITY_STYLES = {
  LOW: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  MEDIUM: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  HIGH: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
};

export default function ContentResults({ contentFindings = [] }) {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <section className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-semibold text-white">
          Content Findings ({contentFindings.length})
        </h3>
        <button
          type="button"
          onClick={() => setShowDetails((prev) => !prev)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
        >
          {showDetails ? 'Hide Content Details' : 'View Content Details'}
        </button>
      </div>

      {contentFindings.length === 0 ? (
        <p className="text-xs text-slate-400">
          No suspicious content findings were flagged.
        </p>
      ) : (
        <div className="space-y-3">
          {contentFindings.map((item, index) => {
            const severityStyle =
              SEVERITY_STYLES[item.severity] ||
              'bg-slate-700/40 text-slate-300 border-slate-600';
            return (
              <div
                key={item.finding_id || index}
                className="min-w-0 rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-200">
                    {item.finding_type || 'Content Finding'}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${severityStyle}`}
                  >
                    {item.severity || 'LOW'}
                  </span>
                </div>

                <p className="text-xs text-slate-300">
                  {item.description || 'No description provided.'}
                </p>

                {showDetails && item.evidence && (
                  <p className="border-t border-slate-800 pt-2 text-xs text-slate-400">
                    Evidence:{' '}
                    <span className="break-all font-mono text-slate-300">
                      {item.evidence}
                    </span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
