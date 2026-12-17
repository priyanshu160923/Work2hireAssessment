import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { validatePdfFile } from '../services/api.js';

const HIGHLIGHTS = [
  'Zero manual data entry required',
  'Automatic section detection & omission of missing fields',
  'Responsive desktop & mobile portfolio layout',
];

export default function UploadSection({
  onFileSelect,
  onTrySample,
  isLoading,
  error,
  onClearError,
}) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState('');

  const activeError = localError || error;

  function processSelectedFile(file) {
    setLocalError('');
    onClearError();
    const validationError = validatePdfFile(file);
    if (validationError) {
      setLocalError(validationError);
      return;
    }
    onFileSelect(file);
  }

  function handleInputChange(event) {
    const file = event.target.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
    // Reset input so re-selecting the same file still triggers onChange
    event.target.value = '';
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    if (isLoading) return;
    const file = event.dataTransfer.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white flex flex-col">
      <header className="border-b border-white/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-sm tracking-tight shadow-sm">
              R2P
            </div>
            <div>
              <p className="font-semibold text-sm sm:text-base leading-tight">Resume to Portfolio</p>
              <p className="text-xs text-slate-400">Instant Digital Identity Builder</p>
            </div>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full bg-white/10 text-slate-200 border border-white/10">
            <FileText className="w-3.5 h-3.5 text-blue-400" />
            PDF to Responsive Web
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-12">
        <div className="w-full max-w-3xl">
          <div className="text-center mb-8 sm:mb-10">
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white mb-4">
              Turn your PDF resume into a{' '}
              <span className="text-blue-400">clean portfolio</span>
            </h1>
            <p className="text-slate-300 text-base sm:text-lg max-w-2xl mx-auto">
              Upload your resume in PDF format. Our backend automatically extracts your experience,
              skills, projects, education, and achievements into a polished portfolio website.
            </p>
          </div>

          <div className="bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 p-6 sm:p-8">
            <div
              role="button"
              tabIndex={0}
              onClick={() => !isLoading && inputRef.current?.click()}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !isLoading) {
                  e.preventDefault();
                  inputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (!isLoading) setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`rounded-xl border-2 border-dashed transition-all p-8 sm:p-10 text-center cursor-pointer ${
                isDragging
                  ? 'border-blue-600 bg-blue-50/70'
                  : 'border-slate-300 hover:border-blue-500 hover:bg-slate-50'
              } ${isLoading ? 'opacity-70 cursor-wait' : ''}`}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleInputChange}
                className="hidden"
                disabled={isLoading}
                aria-label="Upload PDF resume"
              />

              <div className="mx-auto w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                {isLoading ? (
                  <Loader2 className="w-7 h-7 animate-spin" />
                ) : (
                  <Upload className="w-7 h-7" />
                )}
              </div>

              {isLoading ? (
                <>
                  <h2 className="text-lg font-semibold text-slate-900 mb-1">
                    Parsing your resume...
                  </h2>
                  <p className="text-sm text-slate-500">
                    Extracting structured sections and building your portfolio layout.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-lg font-semibold text-slate-900 mb-1">
                    Drop your PDF resume here, or{' '}
                    <span className="text-blue-600 underline underline-offset-4">browse</span>
                  </h2>
                  <p className="text-sm text-slate-500">
                    Supports text-based PDF files up to 5 MB
                  </p>
                </>
              )}
            </div>

            {activeError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-3 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800"
              >
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div className="flex-1">{activeError}</div>
                <button
                  type="button"
                  onClick={() => {
                    setLocalError('');
                    onClearError();
                  }}
                  aria-label="Dismiss error"
                  className="text-red-500 hover:text-red-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="mt-6 pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1.5">
                {HIGHLIGHTS.map((item) => (
                  <div key={item} className="flex items-center gap-2 text-xs sm:text-sm text-slate-600">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={onTrySample}
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-blue-400" />
                Try Sample Resume
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
