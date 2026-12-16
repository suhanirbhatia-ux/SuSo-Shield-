import { Component, useState } from 'react';
import { matchBackendDomain, parseUrlAnatomy } from '../utils/urlAnatomy';

const NOTE_MESSAGES = {
  USERINFO_PRESENT: 'Text before @ is not the website address.',
  IP_ADDRESS: 'This link uses an IP address.',
  HIDDEN_CHARS: 'Hidden characters shown as ⟦U+XXXX⟧.',
  UNUSUAL_CHARS: 'Contains unusual characters (such as backslash).',
  NOT_A_WEB_LINK: 'Not a web link.',
};

class AnatomyErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <code className="block break-all rounded bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-slate-300">
          {this.props.fallbackUrl || 'Unavailable'}
        </code>
      );
    }
    return this.props.children;
  }
}

function SegmentChip({ value, caption, description, highlightTag }) {
  const [focused, setFocused] = useState(false);

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <span
        tabIndex={0}
        title={description}
        aria-label={`${caption}: ${value}. ${description}`}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className={`rounded border px-2 py-0.5 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
          highlightTag === 'Reported by analysis'
            ? 'border-amber-400/60 bg-amber-500/15 text-amber-200 underline decoration-2 underline-offset-4'
            : 'border-slate-700 bg-slate-900 text-slate-200'
        }`}
      >
        {value}
      </span>
      <span className="text-[10px] text-slate-400">{caption}</span>
      {highlightTag && (
        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
          {highlightTag}
        </span>
      )}
      {focused && (
        <span className="text-[10px] text-indigo-300">{description}</span>
      )}
    </div>
  );
}

function renderEvidenceHighlightedRaw(raw, evidenceRange) {
  if (!evidenceRange) {
    return <span>{raw}</span>;
  }
  const before = raw.slice(0, evidenceRange.start);
  const match = raw.slice(evidenceRange.start, evidenceRange.end);
  const after = raw.slice(evidenceRange.end);

  return (
    <>
      <span>{before}</span>
      <span className="underline decoration-dotted decoration-2 underline-offset-4 text-rose-200">
        {match}
      </span>
      <span className="ml-1.5 inline-block rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-rose-200">
        Evidence
      </span>
      <span>{after}</span>
    </>
  );
}

function UrlAnatomyInner({ url, domain, evidence }) {
  const [showFull, setShowFull] = useState(false);

  const parsed = parseUrlAnatomy(url);
  const match = matchBackendDomain(parsed, { domain, evidence });

  const isLong = parsed.raw.length > 200;
  const displayedRaw =
    isLong && !showFull ? `${parsed.raw.slice(0, 200)}…` : parsed.raw;

  if (!parsed.parseable) {
    return (
      <div className="mt-3 rounded-lg border border-slate-800 bg-slate-900/70 p-3 space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Link Anatomy
        </p>
        <code className="block break-all rounded bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-200">
          {displayedRaw || 'Unavailable'}
        </code>
        {isLong && (
          <button
            type="button"
            onClick={() => setShowFull((p) => !p)}
            className="text-[11px] font-medium text-indigo-300 hover:underline"
          >
            {showFull ? 'Show less' : 'Show full'}
          </button>
        )}
        {parsed.notes.length > 0 && (
          <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-300">
            {parsed.notes.map((code) => (
              <li key={code}>{NOTE_MESSAGES[code] || code}</li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  return (
    <div className="mt-3 rounded-lg border border-slate-800 bg-slate-900/70 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Link Anatomy (Display Only)
        </p>
        {isLong && (
          <button
            type="button"
            onClick={() => setShowFull((p) => !p)}
            className="text-[11px] font-medium text-indigo-300 hover:underline"
          >
            {showFull ? 'Show less' : 'Show full'}
          </button>
        )}
      </div>

      {match.evidenceRange && (
        <div className="rounded bg-slate-950 p-2.5 font-mono text-xs break-all text-slate-200">
          {renderEvidenceHighlightedRaw(
            displayedRaw,
            !isLong || showFull ? match.evidenceRange : null
          )}
        </div>
      )}

      {/* Segment bar */}
      <div className="flex flex-wrap items-start gap-2">
        <SegmentChip
          value={parsed.scheme ? `${parsed.scheme}://` : 'not given'}
          caption="scheme"
          description="Protocol scheme (e.g., https)."
        />

        {parsed.userinfo !== null && (
          <SegmentChip
            value={`${parsed.userinfo}@`}
            caption="userinfo@"
            description="Text before @ is not the website address."
          />
        )}

        {parsed.labels.map((label, idx) => {
          const isHighlighted = match.highlightedIndices.includes(idx);
          return (
            <SegmentChip
              key={`${label}-${idx}`}
              value={label}
              caption={`host[${idx}]`}
              description={
                parsed.hostKind === 'punycode' &&
                label.toLowerCase().startsWith('xn--')
                  ? 'Punycode label (xn--).'
                  : 'Host label.'
              }
              highlightTag={isHighlighted ? 'Reported by analysis' : null}
            />
          );
        })}

        {parsed.port && (
          <SegmentChip
            value={`:${parsed.port}`}
            caption="port"
            description="Network port number."
          />
        )}

        {parsed.path && (
          <SegmentChip
            value={parsed.path}
            caption="path"
            description="URL path."
          />
        )}

        {parsed.query.length > 0 && (
          <SegmentChip
            value={`?${parsed.query.map((q) => `${q.name}=${q.value}`).join('&')}`}
            caption="query"
            description="Query string parameters."
          />
        )}

        {parsed.fragment !== null && (
          <SegmentChip
            value={`#${parsed.fragment}`}
            caption="fragment"
            description="Page fragment identifier."
          />
        )}
      </div>

      {match.message && (
        <p className="text-xs text-slate-300">{match.message}</p>
      )}

      {/* Accessible Parts list */}
      <div className="space-y-1">
        <p className="text-[11px] font-semibold text-slate-400">Parts</p>
        <ul className="list-disc pl-5 space-y-0.5 text-xs text-slate-300">
          <li>Scheme: {parsed.scheme || 'not given'}</li>
          {parsed.userinfo !== null && <li>Userinfo: {parsed.userinfo}</li>}
          <li>
            Host ({parsed.hostKind}): {parsed.host || 'none'}
          </li>
          {parsed.port && <li>Port: {parsed.port}</li>}
          {parsed.path && <li>Path: {parsed.path}</li>}
          {parsed.fragment !== null && <li>Fragment: {parsed.fragment}</li>}
        </ul>
      </div>

      {parsed.pathDecoded && (
        <p className="text-xs text-slate-300">
          <span className="text-slate-400">Decoded path (display only): </span>
          <code className="font-mono text-slate-200">{parsed.pathDecoded}</code>
        </p>
      )}

      {parsed.query.length > 0 && (
        <div className="space-y-1">
          <p className="text-[11px] font-semibold text-slate-400">
            Query Parameters
          </p>
          <ul className="list-disc pl-5 space-y-0.5 font-mono text-xs text-slate-300">
            {parsed.query.map((q, idx) => (
              <li key={idx}>
                {q.name}={q.value}
              </li>
            ))}
          </ul>
        </div>
      )}

      {parsed.notes.length > 0 && (
        <ul className="list-disc pl-5 space-y-0.5 text-xs text-amber-200/90">
          {parsed.notes.map((code) => (
            <li key={code}>{NOTE_MESSAGES[code] || code}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function UrlAnatomy({ url, domain, evidence }) {
  return (
    <AnatomyErrorBoundary fallbackUrl={url}>
      <UrlAnatomyInner url={url} domain={domain} evidence={evidence} />
    </AnatomyErrorBoundary>
  );
}
