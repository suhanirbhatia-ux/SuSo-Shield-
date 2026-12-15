import { useState } from 'react';
import { SAMPLE_EMAILS } from '../data/sampleEmails';

export default function PasteEmail({ onAnalyze, disabled = false }) {
  const [rawEmail, setRawEmail] = useState('');
  const [sampleIndex, setSampleIndex] = useState(0);
  const [error, setError] = useState('');

  function handleLoadSample() {
    const sample = SAMPLE_EMAILS[sampleIndex];
    setRawEmail(sample.raw);
    setError('');
    setSampleIndex((prev) => (prev + 1) % SAMPLE_EMAILS.length);
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!rawEmail.trim()) {
      setError('Please paste raw email content or load a sample email first.');
      return;
    }
    setError('');
    onAnalyze({ type: 'raw', rawText: rawEmail });
  }

  function handleReset() {
    setRawEmail('');
    setError('');
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="raw-email-textarea"
          className="mb-2 block text-xs font-medium text-slate-300"
        >
          Raw Email Source (headers + body)
        </label>
        <textarea
          id="raw-email-textarea"
          rows={10}
          value={rawEmail}
          onChange={(e) => {
            setRawEmail(e.target.value);
            if (error) setError('');
          }}
          disabled={disabled}
          placeholder="Paste raw email headers and body here..."
          className="w-full rounded-xl border border-slate-700 bg-slate-950/70 p-3 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
        />
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-rose-400">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={disabled}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Analyse Email
        </button>
        <button
          type="button"
          onClick={handleLoadSample}
          disabled={disabled}
          className="rounded-lg border border-indigo-500/40 bg-indigo-950/50 px-4 py-2 text-sm font-medium text-indigo-200 transition hover:bg-indigo-900/60 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Load Sample Email
        </button>
        <button
          type="button"
          onClick={handleReset}
          disabled={disabled}
          className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Clear / Reset
        </button>
      </div>
    </form>
  );
}
