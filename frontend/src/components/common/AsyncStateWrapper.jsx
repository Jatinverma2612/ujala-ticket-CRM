import { AlertCircle, RotateCcw } from 'lucide-react';

export default function AsyncStateWrapper({
  loading = false,
  error = null,
  onRetry = null,
  loadingText = 'Loading data...',
  children,
}) {
  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-12 border border-gray-100 shadow-xs flex flex-col items-center justify-center gap-3">
        <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-[#5b189b]" />
        <p className="text-sm font-medium text-gray-500">{loadingText}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl p-10 border border-rose-200 shadow-xs text-center">
        <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3">
          <AlertCircle className="w-5 h-5" />
        </div>
        <h3 className="text-base font-bold text-gray-900">
          Unable to load data
        </h3>
        <p className="text-sm text-gray-500 mt-1 mb-4 max-w-md mx-auto">
          {error}
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#4d55f5] hover:bg-[#3d45e5] text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        )}
      </div>
    );
  }

  return children;
}
