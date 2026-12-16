import { useState } from 'react';
import { isAdvancedMode, PLAIN } from '../data/plainLanguage';
import { downloadReport } from '../services/api';
import { classifyResult } from '../utils/problems';
import ContentResults from './ContentResults';
import HeaderResults from './HeaderResults';
import Limitations from './Limitations';
import ReasonsList from './ReasonsList';
import RiskSummary from './RiskSummary';
import UrlResults from './UrlResults';

export default function Results({ result, onReset }) {
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const [activeSection, setActiveSection] = useState('all');

  const advanced = isAdvancedMode();
  const classified = classifyResult(result);

  async function handleDownloadReport(analysisId) {
    setIsDownloadingPdf(true);
    setPdfError('');

    try {
      await downloadReport(analysisId);
    } catch (error) {
      setPdfError(
        error instanceof Error
          ? error.message
          : 'Failed to download PDF report.'
      );
    } finally {
      setIsDownloadingPdf(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => handleDownloadReport(result.analysis_id)}
          disabled={isDownloadingPdf}
          className="rounded-lg border border-level-low bg-chip-low-bg px-4 py-2 text-sm font-semibold text-level-low transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-focus forced-border forced-focus"
        >
          {isDownloadingPdf
            ? 'Downloading PDF...'
            : advanced
              ? 'Download PDF Report'
              : PLAIN.en.labels.downloadPdf}
        </button>

        <button
          type="button"
          onClick={onReset}
          className="rounded-lg border border-app-border bg-app-surface px-4 py-2 text-sm font-medium text-app-text transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-focus forced-border forced-focus"
        >
          Run Another Analysis
        </button>
      </div>

      {pdfError && (
        <div
          role="alert"
          className="rounded-xl border border-level-critical bg-chip-critical-bg px-4 py-3 text-xs font-medium text-level-critical forced-border"
        >
          {pdfError}
        </div>
      )}

      <RiskSummary
        result={result}
        noResultCount={classified.noResultCount}
        advanced={advanced}
      />

      {advanced ? (
        <>
          <HeaderResults headers={result.headers} advanced />
          <UrlResults urls={result.urls} advanced />
          <ContentResults contentFindings={result.content_findings} advanced />
          <ReasonsList reasons={result.reasons} />
          <Limitations limitations={result.limitations} />
        </>
      ) : (
        <>
          <div
            role="tablist"
            aria-label="Problem sections"
            className="flex flex-wrap gap-2 border-b border-app-border pb-2"
          >
            {[
              { id: 'all', label: `All (${classified.totalProblems})` },
              {
                id: 'headers',
                label: `Headers (${classified.headerProblems.length})`,
              },
              { id: 'urls', label: `URLs (${classified.urlProblems.length})` },
              {
                id: 'content',
                label: `Content (${classified.contentProblems.length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeSection === tab.id}
                onClick={() => setActiveSection(tab.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-focus forced-border forced-focus ${
                  activeSection === tab.id
                    ? 'border-app-focus bg-app-surface text-app-text font-semibold'
                    : 'border-app-border bg-app-bg text-app-muted hover:text-app-text'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {(activeSection === 'all' || activeSection === 'headers') && (
            <HeaderResults
              headers={result.headers}
              headerProblems={classified.headerProblems}
              advanced={false}
            />
          )}

          {(activeSection === 'all' || activeSection === 'urls') && (
            <UrlResults urls={classified.urlProblems} advanced={false} />
          )}

          {(activeSection === 'all' || activeSection === 'content') && (
            <ContentResults
              contentFindings={classified.contentProblems}
              advanced={false}
            />
          )}

          <p className="text-xs text-app-muted">{PLAIN.en.fullReportLine}</p>
        </>
      )}
    </div>
  );
}
