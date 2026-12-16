import { useState } from 'react';
import { PLAIN, plainFor } from '../data/plainLanguage';

const SEVERITY_CHIP_CLASSES = {
  LOW: 'bg-chip-low-bg text-level-low border-level-low',
  MEDIUM: 'bg-chip-medium-bg text-level-medium border-level-medium',
  HIGH: 'bg-chip-high-bg text-level-high border-level-high',
};

function SeverityIcon({ severity }) {
  const cls = 'w-3.5 h-3.5 shrink-0 forced-icon';
  if (severity === 'HIGH') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls} aria-hidden="true">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <circle cx="12" cy="17" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (severity === 'MEDIUM') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls} aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="11" x2="12" y2="16" />
        <circle cx="12" cy="8" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={cls} aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

export default function ContentResults({
  contentFindings = [],
  advanced = false,
}) {
  const [showDetails, setShowDetails] = useState(false);
  const [expandedEvidence, setExpandedEvidence] = useState({});

  function toggleEvidence(key) {
    setExpandedEvidence((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <section className="rounded-2xl border border-app-border bg-app-surface p-6 space-y-4 forced-border">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-semibold text-app-text">
          {advanced
            ? `Content Findings (${contentFindings.length})`
            : `Email Message (${contentFindings.length})`}
        </h3>
        {advanced && (
          <button
            type="button"
            onClick={() => setShowDetails((prev) => !prev)}
            className="rounded-lg border border-app-border bg-app-bg px-3 py-1.5 text-xs font-medium text-app-text transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-focus forced-border forced-focus"
          >
            {showDetails ? 'Hide Content Details' : 'View Content Details'}
          </button>
        )}
      </div>

      {contentFindings.length === 0 ? (
        <p className="text-xs text-app-muted">
          {advanced
            ? 'No suspicious content findings were flagged.'
            : PLAIN.en.emptyStates.section}
        </p>
      ) : (
        <div className="space-y-3">
          {contentFindings.map((item, index) => {
            const key = item.finding_id || index;
            const severity = item.severity || 'LOW';
            const severityStyle =
              SEVERITY_CHIP_CLASSES[severity] || SEVERITY_CHIP_CLASSES.LOW;
            const evidenceText = item.evidence || '';
            const isLongEvidence = evidenceText.length > 160;
            const isExpanded = !!expandedEvidence[key];
            const plain = plainFor(item.finding_type);

            return (
              <div
                key={key}
                className="rounded-xl border border-app-border bg-app-bg p-4 space-y-3 forced-border"
              >
                {evidenceText && (
                  <div className="border-l-2 border-app-focus bg-app-surface px-3 py-2 rounded-r text-xs space-y-1">
                    {!advanced && (
                      <p className="text-[11px] font-semibold text-app-muted">
                        {PLAIN.en.labels.fromEmail}
                      </p>
                    )}
                    <div>
                      <span className="evidence-quote font-mono text-app-text break-all">
                        {isLongEvidence && !isExpanded
                          ? `${evidenceText.slice(0, 160)}…`
                          : evidenceText}
                      </span>
                      {isLongEvidence && (
                        <button
                          type="button"
                          onClick={() => toggleEvidence(key)}
                          className="ml-2 text-xs font-medium text-app-focus underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-focus forced-focus"
                        >
                          {isExpanded ? 'Show less' : 'Show full'}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-app-text">
                    {advanced
                      ? item.finding_type || 'Content Finding'
                      : plain.title}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold forced-border ${severityStyle}`}
                  >
                    <SeverityIcon severity={severity} />
                    <span>{severity}</span>
                  </span>
                </div>

                {advanced ? (
                  <p className="text-xs text-app-text">
                    {item.description || 'No description provided.'}
                  </p>
                ) : (
                  <div className="space-y-2 text-xs">
                    <div>
                      <p className="font-semibold text-app-muted">
                        {PLAIN.en.labels.whatThisMeans}
                      </p>
                      <p className="text-app-text">{plain.what}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-app-muted">
                        {PLAIN.en.labels.whatYouCanDo}
                      </p>
                      <p className="text-app-text">{plain.todo}</p>
                    </div>
                  </div>
                )}

                {advanced && showDetails && (
                  <div className="border-t border-app-border pt-2 text-xs text-app-muted">
                    Finding ID:{' '}
                    <span className="font-mono text-app-text">
                      {item.finding_id || 'Unavailable'}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
