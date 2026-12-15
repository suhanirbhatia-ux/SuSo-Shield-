import { useRef, useState } from 'react';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export default function EmailUpload({ onAnalyze, disabled = false }) {
  const inputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');

  function validateFile(file) {
    if (!file) {
      return 'Please select a .eml file to analyse.';
    }
    if (!file.name.toLowerCase().endsWith('.eml')) {
      return 'Invalid file type. Only .eml files are supported.';
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return 'File exceeds the 5 MB maximum size limit.';
    }
    return '';
  }

  function handleFileSelection(file) {
    const validationError = validateFile(file);
    if (validationError) {
      setSelectedFile(null);
      setError(validationError);
      return;
    }
    setError('');
    setSelectedFile(file);
  }

  function handleInputChange(event) {
    const file = event.target.files?.[0] || null;
    if (file) {
      handleFileSelection(file);
    }
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0] || null;
    if (file) {
      handleFileSelection(file);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const validationError = validateFile(selectedFile);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError('');
    onAnalyze({ type: 'file', file: selectedFile });
  }

  function handleReset() {
    setSelectedFile(null);
    setError('');
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-xl border-2 border-dashed p-6 text-center transition ${
          isDragging
            ? 'border-indigo-400 bg-indigo-950/30'
            : 'border-slate-700 bg-slate-950/50 hover:border-slate-600'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".eml"
          onChange={handleInputChange}
          disabled={disabled}
          className="hidden"
          id="eml-file-input"
        />
        <label
          htmlFor="eml-file-input"
          className="cursor-pointer block space-y-2"
        >
          <p className="text-sm font-medium text-slate-200">
            Drop a <code className="text-indigo-300">.eml</code> file here, or{' '}
            <span className="text-indigo-400 underline">browse</span>
          </p>
          <p className="text-xs text-slate-400">
            Accepted format: .eml only (max 5 MB)
          </p>
        </label>

        {selectedFile && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200">
            <span className="font-medium">{selectedFile.name}</span>
            <span className="text-slate-400">
              ({(selectedFile.size / 1024).toFixed(1)} KB)
            </span>
          </div>
        )}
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
