import { useState } from 'react';
import AnalysisProgress from '../components/AnalysisProgress';
import EmailUpload from '../components/EmailUpload';
import PasteEmail from '../components/PasteEmail';
import Results from '../components/Results';
import { analyzeText, analyzeUpload, checkHealth } from '../services/api';

const STATUS_BADGES = {
  idle: {
    label: 'Not Checked',
    classes: 'bg-slate-100 text-slate-700 border-slate-300',
  },
  checking: {
    label: 'Checking...',
    classes: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  healthy: {
    label: 'Healthy',
    classes: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  unhealthy: {
    label: 'Unreachable / Error',
    classes: 'bg-rose-100 text-rose-800 border-rose-300',
  },
};

export default function Home() {
  const [healthStatus, setHealthStatus] = useState('idle');
  const [healthDetails, setHealthDetails] = useState(null);

  const [activeTab, setActiveTab] = useState('upload');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState('');
  const [analysisResult, setAnalysisResult] = useState(null);

  async function handleCheckHealth() {
    setHealthStatus('checking');
    setHealthDetails(null);

    try {
      const result = await checkHealth();
      if (result.ok) {
        setHealthStatus('healthy');
        setHealthDetails(`HTTP ${result.status}`);
      } else {
        setHealthStatus('unhealthy');
        setHealthDetails(result.error || `HTTP ${result.status}`);
      }
    } catch (error) {
      setHealthStatus('unhealthy');
      setHealthDetails(
        error instanceof Error ? error.message : 'Network error'
      );
    }
  }

  async function handleAnalyze(payload) {
    setIsAnalyzing(true);
    setAnalysisError('');
    setAnalysisResult(null);

    try {
      const data =
        payload.type === 'file'
          ? await analyzeUpload(payload.file)
          : await analyzeText(payload.rawText);
      setAnalysisResult(data);
    } catch (error) {
      setAnalysisError(
        error instanceof Error
          ? error.message
          : 'Analysis failed. Please check that the backend is running.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  function handleResetAnalysis() {
    setAnalysisResult(null);
    setAnalysisError('');
    setIsAnalyzing(false);
  }

  const badge = STATUS_BADGES[healthStatus];

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-10">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <header className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white">
                SuSo Shield
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Email Phishing &amp; Threat Analysis Workbench
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${badge.classes}`}
              >
                {badge.label}
              </span>
              <button
                type="button"
                onClick={handleCheckHealth}
                disabled={healthStatus === 'checking'}
                className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {healthStatus === 'checking'
                  ? 'Checking...'
                  : 'Check Backend Health'}
              </button>
              {healthDetails && (
                <span className="text-xs text-slate-400">{healthDetails}</span>
              )}
            </div>
          </div>
        </header>

        {!analysisResult && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl space-y-5">
            <div className="flex border-b border-slate-800 gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('upload');
                  setAnalysisError('');
                }}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
                  activeTab === 'upload'
                    ? 'border-indigo-500 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Upload Email
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('paste');
                  setAnalysisError('');
                }}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
                  activeTab === 'paste'
                    ? 'border-indigo-500 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Paste Email
              </button>
            </div>

            {analysisError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-xs font-medium text-rose-300"
              >
                {analysisError}
              </div>
            )}

            {isAnalyzing ? (
              <AnalysisProgress />
            ) : activeTab === 'upload' ? (
              <EmailUpload onAnalyze={handleAnalyze} disabled={isAnalyzing} />
            ) : (
              <PasteEmail onAnalyze={handleAnalyze} disabled={isAnalyzing} />
            )}
          </section>
        )}

        {analysisResult && !isAnalyzing && (
          <Results result={analysisResult} onReset={handleResetAnalysis} />
        )}
      </div>
    </main>
  );
}
