import { useState } from 'react';

const AUTH_STATUS_STYLES = {
  PASS: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  FAIL: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  NOT_FOUND: 'bg-slate-700/40 text-slate-300 border-slate-600',
  NOT_VERIFIED: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  ERROR: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  NORMAL: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  REVIEW: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
};

function StatusBadge({ status }) {
  const style =
    AUTH_STATUS_STYLES[status] ||
    'bg-slate-700/40 text-slate-300 border-slate-600';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style}`}
    >
      {status || 'UNAVAILABLE'}
    </span>
  );
}

export default function HeaderResults({ headers }) {
  const [showDetails, setShowDetails] = useState(false);

  const authProtocols = [
    { key: 'spf', label: 'SPF', data: headers?.spf },
    { key: 'dkim', label: 'DKIM', data: headers?.dkim },
    { key: 'dmarc', label: 'DMARC', data: headers?.dmarc },
  ];

  const routing = headers?.routing || {};
  const routingFindings = Array.isArray(routing.findings)
    ? routing.findings
    : [];

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-semibold text-white">
          Header &amp; Authentication Checks
        </h3>
        <button
          type="button"
          onClick={() => setShowDetails((prev) => !prev)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
        >
          {showDetails ? 'Hide Header Details' : 'View Header Details'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {authProtocols.map(({ key, label, data }) => (
          <div
            key={key}
            className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-white">{label}</span>
              <StatusBadge status={data?.status} />
            </div>
            <p className="text-[11px] text-slate-400">
              Source:{' '}
              <span className="text-slate-300">
                {data?.source || 'UNAVAILABLE'}
              </span>
            </p>
            {showDetails && (
              <p className="text-xs text-slate-300 border-t border-slate-800 pt-2">
                {data?.details || 'No additional details.'}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-white">Routing</span>
          <StatusBadge status={routing.status} />
        </div>
        {showDetails && (
          <div className="space-y-2 border-t border-slate-800 pt-2 text-xs text-slate-300">
            <p>{routing.details || 'No routing details.'}</p>
            {routingFindings.length > 0 && (
              <ul className="list-disc pl-5 space-y-1 text-slate-400">
                {routingFindings.map((item, idx) => (
                  <li key={idx}>
                    {typeof item === 'string' ? item : JSON.stringify(item)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
