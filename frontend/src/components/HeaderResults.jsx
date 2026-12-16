import { useState } from 'react';
import { PLAIN } from '../data/plainLanguage';

const AUTH_STATUS_STYLES = {
  PASS: 'bg-chip-low-bg text-level-low border-level-low',
  FAIL: 'bg-chip-critical-bg text-level-critical border-level-critical',
  NOT_FOUND: 'bg-app-surface text-app-muted border-app-border',
  NOT_VERIFIED: 'bg-chip-medium-bg text-level-medium border-level-medium',
  ERROR: 'bg-chip-critical-bg text-level-critical border-level-critical',
  NORMAL: 'bg-chip-low-bg text-level-low border-level-low',
  REVIEW: 'bg-chip-medium-bg text-level-medium border-level-medium',
};

function StatusBadge({ status }) {
  const style =
    AUTH_STATUS_STYLES[status] ||
    'bg-app-surface text-app-muted border-app-border';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold forced-border ${style}`}
    >
      {status || 'UNAVAILABLE'}
    </span>
  );
}

export default function HeaderResults({
  headers,
  headerProblems = [],
  advanced = false,
}) {
  const [showDetails, setShowDetails] = useState(false);

  if (!advanced) {
    return (
      <section className="rounded-2xl border border-app-border bg-app-surface p-6 space-y-4 forced-border">
        <h3 className="text-base font-semibold text-app-text">
          Sender &amp; Path Checks ({headerProblems.length})
        </h3>
        {headerProblems.length === 0 ? (
          <p className="text-xs text-app-muted">
            {PLAIN.en.emptyStates.section}
          </p>
        ) : (
          <div className="space-y-3">
            {headerProblems.map((prob, idx) => {
              const copy =
                PLAIN.en.headerProblems[prob.kind] || PLAIN.en.fallback;
              return (
                <div
                  key={`${prob.protocol}-${idx}`}
                  className="rounded-xl border border-app-border bg-app-bg p-4 space-y-2 forced-border"
                >
                  <p className="text-sm font-semibold text-app-text">
                    {copy.title}
                  </p>
                  <div className="space-y-1 text-xs">
                    <p className="font-semibold text-app-muted">
                      {PLAIN.en.labels.whatThisMeans}
                    </p>
                    <p className="text-app-text">{copy.what}</p>
                  </div>
                  <div className="space-y-1 text-xs">
                    <p className="font-semibold text-app-muted">
                      {PLAIN.en.labels.whatYouCanDo}
                    </p>
                    <p className="text-app-text">{copy.todo}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    );
  }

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
    <section className="rounded-2xl border border-app-border bg-app-surface p-6 space-y-4 forced-border">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-semibold text-app-text">
          Header &amp; Authentication Checks
        </h3>
        <button
          type="button"
          onClick={() => setShowDetails((prev) => !prev)}
          className="rounded-lg border border-app-border bg-app-bg px-3 py-1.5 text-xs font-medium text-app-text transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-focus forced-border forced-focus"
        >
          {showDetails ? 'Hide Header Details' : 'View Header Details'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {authProtocols.map(({ key, label, data }) => (
          <div
            key={key}
            className="rounded-xl border border-app-border bg-app-bg p-4 space-y-2 forced-border"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-app-text">
                {label}
              </span>
              <StatusBadge status={data?.status} />
            </div>
            <p className="text-xs text-app-muted">
              Source:{' '}
              <span className="text-app-text">
                {data?.source || 'UNAVAILABLE'}
              </span>
            </p>
            {showDetails && (
              <p className="text-xs text-app-text border-t border-app-border pt-2">
                {data?.details || 'No additional details.'}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-app-border bg-app-bg p-4 space-y-2 forced-border">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-app-text">Routing</span>
          <StatusBadge status={routing.status} />
        </div>
        {showDetails && (
          <div className="space-y-2 border-t border-app-border pt-2 text-xs text-app-text">
            <p>{routing.details || 'No routing details.'}</p>
            {routingFindings.length > 0 && (
              <ul className="list-disc pl-5 space-y-1 text-app-muted">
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
