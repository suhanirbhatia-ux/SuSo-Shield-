import { useEffect, useState } from 'react';
import { PLAIN } from '../data/plainLanguage';

export function arcGeometry(score) {
  const radius = 56;
  const circumference = Math.PI * radius; // semicircle
  const isFiniteNum =
    typeof score === 'number' && Number.isFinite(score);

  if (!isFiniteNum) {
    return {
      valid: false,
      clamped: 0,
      radius,
      circumference,
      dashOffset: circumference,
    };
  }

  const clamped = Math.max(0, Math.min(100, score));
  const dashOffset = circumference * (1 - clamped / 100);
  return {
    valid: true,
    clamped,
    radius,
    circumference,
    dashOffset,
  };
}

export function getBadgeColor(riskLevel) {
  switch (riskLevel) {
    case 'CRITICAL':
      return 'bg-chip-critical-bg text-level-critical border-level-critical';
    case 'HIGH':
      return 'bg-chip-high-bg text-level-high border-level-high';
    case 'MEDIUM':
      return 'bg-chip-medium-bg text-level-medium border-level-medium';
    case 'LOW':
    default:
      return 'bg-chip-low-bg text-level-low border-level-low';
  }
}

const LEVEL_STROKE_CLASS = {
  LOW: 'stroke-level-low',
  MEDIUM: 'stroke-level-medium',
  HIGH: 'stroke-level-high',
  CRITICAL: 'stroke-level-critical',
};

function LevelIcon({ level }) {
  const common = 'w-5 h-5 shrink-0 forced-icon';
  if (level === 'CRITICAL') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={common} aria-hidden="true">
        <polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <circle cx="12" cy="16" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (level === 'HIGH') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={common} aria-hidden="true">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <circle cx="12" cy="17" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (level === 'MEDIUM') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={common} aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="11" x2="12" y2="16" />
        <circle cx="12" cy="8" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={common} aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

function displayField(value) {
  return value === null || value === undefined || value === ''
    ? 'Unavailable'
    : value;
}

export default function RiskSummary({
  result,
  noResultCount = 0,
  advanced = false,
}) {
  const riskLevel = result?.risk_level || 'LOW';
  const badgeClasses = getBadgeColor(riskLevel);
  const strokeClass = LEVEL_STROKE_CLASS[riskLevel] || 'stroke-level-low';
  const email = result?.email || {};

  const geom = arcGeometry(result?.risk_score);
  const [animatedOffset, setAnimatedOffset] = useState(geom.circumference);

  useEffect(() => {
    setAnimatedOffset(geom.circumference);
    const id = requestAnimationFrame(() => {
      setAnimatedOffset(geom.dashOffset);
    });
    return () => cancelAnimationFrame(id);
  }, [result?.analysis_id, geom.circumference, geom.dashOffset]);

  const ariaLabel = geom.valid
    ? `Risk score ${geom.clamped} out of 100, level ${riskLevel}`
    : `Risk score unavailable, level ${riskLevel}`;

  return (
    <section className="rounded-2xl border border-app-border bg-app-surface p-6 space-y-5 forced-border">
      <div className="flex flex-wrap items-center justify-between gap-6">
        <div
          role="img"
          aria-label={ariaLabel}
          className="flex flex-wrap items-center gap-5"
        >
          <svg
            viewBox="0 0 140 82"
            className="w-36 h-22 overflow-visible"
            aria-hidden="true"
          >
            {/* Background track */}
            <path
              d="M 14 70 A 56 56 0 0 1 126 70"
              fill="none"
              stroke="currentColor"
              strokeWidth="12"
              strokeLinecap="round"
              className="text-app-border"
            />
            {/* Animated value arc */}
            {geom.valid && (
              <path
                d="M 14 70 A 56 56 0 0 1 126 70"
                fill="none"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={geom.circumference}
                strokeDashoffset={animatedOffset}
                className={`gauge-arc transition-[stroke-dashoffset] duration-800 ease-out motion-reduce:transition-none ${strokeClass}`}
              />
            )}
          </svg>

          <div className="space-y-1.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-base font-bold forced-border ${badgeClasses}`}
            >
              <LevelIcon level={riskLevel} />
              <span>{riskLevel}</span>
            </span>
            <p className="text-xs text-app-muted">
              {geom.valid
                ? `Risk score: ${result.risk_score} / 100`
                : 'Score unavailable'}
            </p>
          </div>
        </div>

        <div className="text-right text-xs text-app-muted space-y-1">
          <p>
            ID:{' '}
            <code className="rounded border border-app-border bg-app-bg px-1.5 py-0.5 font-mono text-app-text">
              {displayField(result?.analysis_id)}
            </code>
          </p>
          <p>Analyzed: {displayField(result?.created_at)}</p>
        </div>
      </div>

      {advanced ? (
        <p className="text-sm text-app-text leading-relaxed">
          {displayField(result?.summary)}
        </p>
      ) : (
        <div className="space-y-2">
          <p className="text-base font-semibold text-app-text leading-snug">
            {PLAIN.en.headlines[riskLevel] || PLAIN.en.headlines.LOW}
          </p>
          {noResultCount > 0 && (
            <p className="text-xs text-app-muted">
              {PLAIN.en.noResultLine(noResultCount)}
            </p>
          )}
          <p className="text-xs text-app-muted">{PLAIN.en.notProofLine}</p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-app-border bg-app-bg p-4 text-xs forced-border">
        <div>
          <span className="text-app-muted">From: </span>
          <span className="text-app-text font-medium break-all">
            {displayField(email.sender)}
          </span>
        </div>
        <div>
          <span className="text-app-muted">To: </span>
          <span className="text-app-text font-medium break-all">
            {displayField(email.recipient)}
          </span>
        </div>
        <div>
          <span className="text-app-muted">Subject: </span>
          <span className="text-app-text font-medium">
            {displayField(email.subject)}
          </span>
        </div>
        <div>
          <span className="text-app-muted">Date: </span>
          <span className="text-app-text font-medium">
            {displayField(email.date)}
          </span>
        </div>
      </div>
    </section>
  );
}
