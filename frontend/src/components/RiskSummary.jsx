const RISK_LEVEL_STYLES = {
  LOW: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  MEDIUM: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  HIGH: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
  CRITICAL: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
};

function displayField(value) {
  return value === null || value === undefined || value === ''
    ? 'Unavailable'
    : value;
}

export default function RiskSummary({ result }) {
  const riskLevel = result?.risk_level || 'LOW';
  const badgeStyle =
    RISK_LEVEL_STYLES[riskLevel] ||
    'bg-slate-700/40 text-slate-200 border-slate-600';
  const email = result?.email || {};

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Overall Risk Assessment
          </p>
          <div className="flex items-baseline gap-3">
            <span className="text-4xl font-bold text-white">
              {result?.risk_score ?? 0}
            </span>
            <span className="text-sm text-slate-400">/ 100</span>
            <span
              className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold ${badgeStyle}`}
            >
              {riskLevel}
            </span>
          </div>
        </div>

        <div className="text-right text-xs text-slate-400 space-y-1">
          <p>
            ID:{' '}
            <code className="rounded bg-slate-950 px-1.5 py-0.5 text-slate-300">
              {displayField(result?.analysis_id)}
            </code>
          </p>
          <p>Analyzed: {displayField(result?.created_at)}</p>
        </div>
      </div>

      <p className="text-sm text-slate-200 leading-relaxed">
        {displayField(result?.summary)}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs">
        <div>
          <span className="text-slate-400">From: </span>
          <span className="text-slate-200 font-medium break-all">
            {displayField(email.sender)}
          </span>
        </div>
        <div>
          <span className="text-slate-400">To: </span>
          <span className="text-slate-200 font-medium break-all">
            {displayField(email.recipient)}
          </span>
        </div>
        <div>
          <span className="text-slate-400">Subject: </span>
          <span className="text-slate-200 font-medium">
            {displayField(email.subject)}
          </span>
        </div>
        <div>
          <span className="text-slate-400">Date: </span>
          <span className="text-slate-200 font-medium">
            {displayField(email.date)}
          </span>
        </div>
      </div>
    </section>
  );
}
