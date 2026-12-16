import { useState } from 'react';
import { downloadReport } from '../services/api';
import ContentResults from './ContentResults';
import HeaderResults from './HeaderResults';
import Limitations from './Limitations';
import ReasonsList from './ReasonsList';
import RiskSummary from './RiskSummary';
import UrlResults from './UrlResults';

export default function Results({ result, onReset }) {
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState('');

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
          {isDownloadingPdf ? 'Downloading PDF...' : 'Download PDF Report'}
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

      <RiskSummary result={result} />
      <HeaderResults headers={result.headers} />
      <UrlResults urls={result.urls} />
      <ContentResults contentFindings={result.content_findings} />
      <ReasonsList reasons={result.reasons} />
      <Limitations limitations={result.limitations} />
    </div>
  );
}
