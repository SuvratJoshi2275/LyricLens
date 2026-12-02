import { Link } from 'react-router-dom';
import { RefreshCw, ServerOff, Eye, Settings } from 'lucide-react';
import { useAppContext } from '../../hooks/useAppContext';

/**
 * Displays connection guidance ONLY when Live Backend Mode is unreachable
 * or when explicit opt-in Development Preview Mode is active.
 * Hidden completely during normal connected live operation.
 */
export function ConnectionBanner() {
  const { connectionState, snapshot, checkConnection, updateSettings } = useAppContext();

  if (connectionState === 'connected' || connectionState === 'checking') {
    return null;
  }

  if (connectionState === 'preview') {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-2.5 bg-[#1B1912] border-b border-amber-400/20 text-xs sm:text-sm">
        <div className="flex items-center gap-2.5 text-amber-100/90">
          <Eye className="w-4 h-4 text-amber-300 shrink-0" />
          <span>
            <strong className="font-semibold text-amber-200">
              Development Preview Mode
            </strong>
            <span className="text-amber-100/75">
              {' '}
              — Showing local preview fixtures for interface inspection, not live model output.
            </span>
          </span>
        </div>
        <button
          type="button"
          onClick={() => updateSettings({ previewMode: false })}
          className="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/15 text-[#F5F5F5] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Switch to Live Backend
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-2.5 bg-[#191515] border-b border-white/10 text-xs sm:text-sm">
      <div className="flex items-center gap-2.5 text-[#E5E5E5] min-w-0">
        <ServerOff className="w-4 h-4 text-[#A7A7A7] shrink-0" />
        <span className="truncate sm:whitespace-normal">
          Backend at{' '}
          <span className="font-mono text-xs text-[#F5F5F5]">
            {snapshot.settings.apiBaseUrl}
          </span>{' '}
          is unreachable. Start the local FastAPI server or inspect with preview fixtures.
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => void checkConnection()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#242424] hover:bg-[#2F2F2F] text-[#F5F5F5] text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
        <button
          type="button"
          onClick={() => updateSettings({ previewMode: true })}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1DB954] hover:bg-[#1ed760] text-[#080808] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
        >
          Enable Preview Mode
        </button>
        <Link
          to="/settings"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[#A7A7A7] hover:text-[#F5F5F5] text-xs font-medium transition-colors whitespace-nowrap"
        >
          <Settings className="w-3.5 h-3.5" />
          Settings
        </Link>
      </div>
    </div>
  );
}
