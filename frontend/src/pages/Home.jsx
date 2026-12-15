import { useState } from 'react';
import AnalysisProgress from '../components/AnalysisProgress';
import EmailUpload from '../components/EmailUpload';
import PasteEmail from '../components/PasteEmail';
import { checkHealth } from '../services/api';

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

function buildMockAnalysisResponse(payload) {
  const sourceLabel =
    payload.type === 'file' ? payload.file.name : 'pasted-raw-email.eml';

  return {
    analysis_id: 'mock-day1-preview-001',
    verdict: 'Suspicious',
    risk_score: 72,
    confidence: 0.86,
    summary:
      'Temporary Day 1 mock AnalysisResponse preview. Backend integration will replace this.',
    email_metadata: {
      source: sourceLabel,
      from: 'security-alerts@example.test',
      to: 'employee@example.com',
      subject: 'URGENT: Account Suspension Notice',
      date: '2026-12-15T10:15:00Z',
    },
    authentication: {
      spf: 'fail',
      dkim: 'none',
      dmarc: 'fail',
    },
    signals: [
      {
        category: 'Urgency & Social Engineering',
        severity: 'high',
        description: 'Contains urgent account suspension language.',
      },
      {
        category: 'Credential Request',
        severity: 'high',
        description: 'Requests password and MFA recovery verification.',
      },
    ],
    urls: [
      {
        display_text: 'https://login-verify.example.test/auth/confirm',
        href: 'https://login-verify.example.test/auth/confirm',
        mismatch: false,
      },
    ],
  };
}

export default function Home() {
  const [healthStatus, setHealthStatus] = useState('idle');
  const [healthDetails, setHealthDetails] = useState(null);

  const [activeTab, setActiveTab] = useState('upload');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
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
        setHealthDetails(`HTTP ${result.status}`);
      }
    } catch (error) {
      setHealthStatus('unhealthy');
      setHealthDetails(
        error instanceof Error ? error.message : 'Network error'
      );
    }
  }

  function handleAnalyze(payload) {
    setIsAnalyzing(true);
    setAnalysisResult(null);

    setTimeout(() => {
      setAnalysisResult(buildMockAnalysisResponse(payload));
      setIsAnalyzing(false);
    }, 600);
  }

  function handleResetAnalysis() {
    setAnalysisResult(null);
    setIsAnalyzing(false);
  }

  const badge = STATUS_BADGES[healthStatus];

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 px-4 py-10">
      <div className="mx-auto w-full max-w-3xl space-y-6">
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

            <div className="flex items-center gap-3">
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

        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl space-y-5">
          {!analysisResult && !isAnalyzing && (
            <>
              <div className="flex border-b border-slate-800 gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('upload')}
                  className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
                    activeTab === 'upload'
                      ? 'border-indigo-500 text-white'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Upload .eml File
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('paste')}
                  className={`px-4 py-2 text-sm font-medium border-b-2 transition ${
                    activeTab === 'paste'
                      ? 'border-indigo-500 text-white'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Paste Raw Email
                </button>
              </div>

              {activeTab === 'upload' ? (
                <EmailUpload onAnalyze={handleAnalyze} disabled={isAnalyzing} />
              ) : (
                <PasteEmail onAnalyze={handleAnalyze} disabled={isAnalyzing} />
              )}
            </>
          )}

          {isAnalyzing && <AnalysisProgress />}

          {analysisResult && !isAnalyzing && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    Mock AnalysisResponse Preview
                  </h2>
                  <p className="text-xs text-slate-400">
                    Temporary Day 1 JSON preview (Bible Section 3.1).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetAnalysis}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
                >
                  Run Another Analysis
                </button>
              </div>

              <pre className="max-h-96 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs text-emerald-300">
                {JSON.stringify(analysisResult, null, 2)}
              </pre>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
