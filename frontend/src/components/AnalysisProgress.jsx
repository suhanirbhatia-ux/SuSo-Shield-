export default function AnalysisProgress() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-indigo-500/30 bg-indigo-950/30 p-5"
    >
      <div className="flex items-center gap-3">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-400 border-t-transparent" />
        <p className="text-sm font-semibold text-indigo-200">
          Running email analysis...
        </p>
      </div>
      <p className="mt-2 text-xs text-slate-400">
        Preparing input and generating preview response. Please wait.
      </p>
    </div>
  );
}
