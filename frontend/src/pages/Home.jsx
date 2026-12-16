import { useEffect, useState } from 'react';
import AnalysisProgress from '../components/AnalysisProgress';
import EmailUpload from '../components/EmailUpload';
import PasteEmail from '../components/PasteEmail';
import Results from '../components/Results';
import { analyzeText, analyzeUpload, checkHealth } from '../services/api';

const STATUS_PILLS = {
  idle: {
    label: 'Engine Offline',
    dot: 'bg-app-muted',
    classes: 'bg-app-bg text-app-muted border-app-border',
  },
  checking: {
    label: 'Checking...',
    dot: 'bg-level-medium animate-pulse motion-reduce:animate-none',
    classes: 'bg-chip-medium-bg text-level-medium border-level-medium',
  },
  healthy: {
    label: 'Engine Online',
    dot: 'bg-level-low',
    classes: 'bg-chip-low-bg text-level-low border-level-low',
  },
  unhealthy: {
    label: 'Engine Offline',
    dot: 'bg-level-critical',
    classes: 'bg-chip-critical-bg text-level-critical border-level-critical',
  },
};

export default function Home() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('suso-theme') || 'auto';
    } catch {
      return 'auto';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light' || theme === 'dark') {
      root.setAttribute('data-theme', theme);
    } else {
      root.removeAttribute('data-theme');
    }
    try {
      localStorage.setItem('suso-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const [healthStatus, setHealthStatus] = useState('idle');

  const [activeTab, setActiveTab] = useState('upload');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState('');
  const [analysisResult, setAnalysisResult] = useState(null);

  async function handleCheckHealth() {
    setHealthStatus('checking');

    try {
      const result = await checkHealth();
      setHealthStatus(result.ok ? 'healthy' : 'unhealthy');
    } catch {
      setHealthStatus('unhealthy');
    }
  }

  useEffect(() => {
    handleCheckHealth();
  }, []);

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

  const pill = STATUS_PILLS[healthStatus];

  return (
    <main className="min-h-screen bg-app-bg text-app-text px-4 py-10">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <header className="rounded-2xl border border-app-border bg-app-surface p-6 forced-border">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-app-text">
                SuSo Shield
              </h1>
              <p className="mt-1 text-sm text-app-muted">
                Email Phishing &amp; Threat Analysis Workbench
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div
                role="group"
                aria-label="Theme"
                className="inline-flex rounded-lg border border-app-border bg-app-bg p-0.5 text-xs forced-border"
              >
                {['auto', 'light', 'dark'].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setTheme(mode)}
                    aria-pressed={theme === mode}
                    className={`rounded-md px-2.5 py-1 font-medium capitalize transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-focus forced-focus ${
                      theme === mode
                        ? 'bg-app-surface text-app-text font-semibold'
                        : 'text-app-muted hover:text-app-text'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleCheckHealth}
                disabled={healthStatus === 'checking'}
                aria-label="Check Backend Health"
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-focus forced-border forced-focus ${pill.classes}`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${pill.dot}`}
                />
                <span>{pill.label}</span>
              </button>
            </div>
          </div>
        </header>

        {!analysisResult && (
          <section className="rounded-2xl border border-app-border bg-app-surface p-6 space-y-5 forced-border">
            <div className="flex border-b border-app-border gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('upload');
                  setAnalysisError('');
                }}
                className={`px-4 py-2 text-sm font-medium border-b-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-focus forced-focus ${
                  activeTab === 'upload'
                    ? 'border-app-focus text-app-text'
                    : 'border-transparent text-app-muted hover:text-app-text'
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
                className={`px-4 py-2 text-sm font-medium border-b-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-focus forced-focus ${
                  activeTab === 'paste'
                    ? 'border-app-focus text-app-text'
                    : 'border-transparent text-app-muted hover:text-app-text'
                }`}
              >
                Paste Email
              </button>
            </div>

            {analysisError && (
              <div
                role="alert"
                className="rounded-xl border border-level-critical bg-chip-critical-bg px-4 py-3 text-xs font-medium text-level-critical forced-border"
              >
                {analysisError}
              </div>
            )}

            {isAnalyzing ? (
              <AnalysisProgress isLoading={isAnalyzing} mode={activeTab} />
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
