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
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isDownloadingPdf ? 'Downloading PDF...' : 'Download PDF Report'}
        </button>

        <button
          type="button"
          onClick={onReset}
          className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
        >
          Run Another Analysis
        </button>
      </div>

      {pdfError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-xs font-medium text-rose-300"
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
