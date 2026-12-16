import { useEffect, useState } from 'react';

export default function AnalysisProgress({ isLoading = true, mode }) {
  const [stillWorking, setStillWorking] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setStillWorking(false);
      return undefined;
    }
    setStillWorking(false);
    const timer = setTimeout(() => {
      setStillWorking(true);
    }, 8000);
    return () => clearTimeout(timer);
  }, [isLoading, mode]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-app-border bg-app-surface p-5 space-y-3 forced-border"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="scan-pulse h-3 w-3 rounded-full bg-app-focus animate-pulse motion-reduce:animate-none"
        />
        <p className="text-sm font-semibold text-app-text">
          {stillWorking ? 'Still working...' : 'Analysing...'}
        </p>
      </div>
      <div
        aria-hidden="true"
        className="h-1.5 w-full overflow-hidden rounded-full bg-app-border"
      >
        <div className="scan-pulse h-full w-1/2 rounded-full bg-app-focus animate-pulse motion-reduce:animate-none" />
      </div>
    </div>
  );
}
