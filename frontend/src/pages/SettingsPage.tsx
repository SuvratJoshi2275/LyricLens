import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  RefreshCw,
  ServerOff,
  Trash2,
} from 'lucide-react';
import { useAppContext } from '../hooks/useAppContext';
import { BACKEND_EXTENSION_CONTRACTS } from '../services/backendExtensions';
import { DEFAULT_API_BASE_URL } from '../services/storageRepository';
import { BackendExtensionNotice } from '../components/common/BackendExtensionNotice';

export function SettingsPage() {
  const {
    connectionState,
    health,
    catalogue,
    connectionError,
    checkConnection,
    snapshot,
    updateSettings,
    resetLocalData,
    showToast,
  } = useAppContext();

  const [urlDraft, setUrlDraft] = useState(snapshot.settings.apiBaseUrl);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleSaveUrl = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = urlDraft.trim() || DEFAULT_API_BASE_URL;
    setUrlDraft(cleaned);
    updateSettings({ apiBaseUrl: cleaned, previewMode: false });
    showToast(`Backend URL updated to ${cleaned}`);
  };

  const handleExportLibrary = () => {
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'lyriclens-library-backup.json';
    link.click();
    URL.revokeObjectURL(url);
    showToast('Exported local library JSON backup');
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-6 pb-14 max-w-[1040px] mx-auto space-y-9">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F5F5]">
          Settings & Integration
        </h1>
        <p className="text-sm text-[#A7A7A7]">
          Configure your local LyricLens FastAPI backend connection, preview mode, visual atmosphere preferences, and local library data.
        </p>
      </div>

      {/* 1. Backend Connection & Preview Mode */}
      <section className="rounded-xl bg-[#161616] border border-white/[0.08] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[#F5F5F5]">
              FastAPI Inference Backend
            </h2>
            <p className="text-xs sm:text-sm text-[#A7A7A7]">
              Configured via <code className="font-mono text-xs text-[#D4D4D4]">VITE_API_BASE_URL</code> (default <code className="font-mono text-xs text-[#D4D4D4]">http://127.0.0.1:8000</code>).
            </p>
          </div>
          <button
            type="button"
            onClick={() => void checkConnection()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#242424] hover:bg-[#2F2F2F] text-xs font-medium text-[#F5F5F5] transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Test connection
          </button>
        </div>

        {/* Live Connection Summary */}
        <div className="rounded-lg bg-[#111111] border border-white/[0.07] p-4 space-y-2 text-xs sm:text-sm">
          {connectionState === 'connected' && health ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[#1DB954] font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Connected to live LyricLens API ({health.version})</span>
              </div>
              {catalogue && (
                <p className="text-xs text-[#A7A7A7] tabular-nums">
                  {catalogue.songs.toLocaleString()} songs · {catalogue.genres.length} genres ·{' '}
                  {catalogue.cold_start_songs.toLocaleString()} cold-start tracks
                </p>
              )}
            </div>
          ) : connectionState === 'preview' ? (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-amber-300 font-medium">
                <Eye className="w-4 h-4 shrink-0" />
                <span>Development Preview Mode active</span>
              </div>
              <p className="text-xs text-[#A7A7A7]">
                Requests are routed to isolated preview fixtures so you can inspect the interface without a reachable local server. Turn Preview Mode off to query your FastAPI backend directly.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[#E5E5E5] font-medium">
                <ServerOff className="w-4 h-4 text-[#A7A7A7] shrink-0" />
                <span>
                  {connectionState === 'checking'
                    ? 'Checking backend health…'
                    : 'Local FastAPI server unreachable'}
                </span>
              </div>
              {connectionError && (
                <p className="text-xs text-[#A7A7A7] leading-relaxed">
                  {connectionError}
                </p>
              )}
            </div>
          )}
        </div>

        {/* API Base URL Form */}
        <form onSubmit={handleSaveUrl} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="url"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="http://127.0.0.1:8000"
            aria-label="FastAPI Base URL"
            className="flex-1 rounded-lg bg-[#101010] border border-white/10 focus:border-[#1DB954] px-3.5 py-2 text-sm font-mono text-[#F5F5F5] focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#1DB954] hover:bg-[#1ed760] text-xs font-semibold text-[#080808] whitespace-nowrap cursor-pointer"
          >
            Save & connect
          </button>
        </form>

        {/* Opt-in Preview Mode Switch */}
        <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-[#F5F5F5]">
              Development Preview Mode
            </p>
            <p className="text-xs text-[#A7A7A7] max-w-xl">
              Explicitly use sample fixtures when running inside hosted previews that cannot reach localhost. Live backend mode never silently falls back to preview data.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={snapshot.settings.previewMode}
            onClick={() =>
              updateSettings({ previewMode: !snapshot.settings.previewMode })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
              snapshot.settings.previewMode ? 'bg-[#1DB954]' : 'bg-[#2C2C2C]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform mt-0.5 ${
                snapshot.settings.previewMode ? 'translate-x-5.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </section>

      {/* 2. Experience & Visual Preferences */}
      <section className="rounded-xl bg-[#161616] border border-white/[0.08] p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#F5F5F5]">
          Visual Atmosphere
        </h2>
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-[#F5F5F5]">
              Dynamic artistic recommendation environments
            </p>
            <p className="text-xs text-[#A7A7A7] max-w-xl">
              Smoothly adapt composition, texture, lighting, and color on Song Detail, Genre, Mood, Theme, and Beyond Genres pages while keeping Home and navigation classic black and green.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={snapshot.settings.expressiveEnvironments}
            onClick={() =>
              updateSettings({
                expressiveEnvironments: !snapshot.settings.expressiveEnvironments,
              })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
              snapshot.settings.expressiveEnvironments ? 'bg-[#1DB954]' : 'bg-[#2C2C2C]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform mt-0.5 ${
                snapshot.settings.expressiveEnvironments
                  ? 'translate-x-5.5'
                  : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </section>

      {/* 3. Future Spotify Connectivity Boundary */}
      <section className="rounded-xl bg-[#161616] border border-white/[0.08] p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#F5F5F5]">
            Spotify Integration Readiness
          </h2>
          <span className="text-xs text-[#8A8A8A]">Optional · Not connected</span>
        </div>
        <p className="text-xs sm:text-sm text-[#A7A7A7] leading-relaxed">
          LyricLens works independently of Spotify and is not officially affiliated with Spotify. Whenever a track carries a verified 22-character Spotify track ID or URL, an external <strong className="font-medium text-[#E5E5E5]">Open in Spotify</strong> link is provided automatically.
        </p>
        <p className="text-xs text-[#8E8E8E] leading-relaxed">
          Account OAuth, playlist export, and supported playback are isolated behind a dedicated integration adapter so they can be connected in a future milestone without modifying recommendation UI components or exposing credentials in frontend code.
        </p>
        <div className="pt-1">
          <a
            href="https://developer.spotify.com/documentation/web-api"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-[#1DB954] hover:underline"
          >
            Spotify Web API compliance notes
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </section>

      {/* 4. Local Data & Storage Management */}
      <section className="rounded-xl bg-[#161616] border border-white/[0.08] p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-[#F5F5F5]">
            Local Library Storage
          </h2>
          <p className="text-xs text-[#A7A7A7] tabular-nums">
            {snapshot.likedSongs.length} liked · {snapshot.savedDiscoveries.length} saved discoveries ·{' '}
            {snapshot.collections.length} collections · {snapshot.preferences.seedSongs.length} taste seeds
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportLibrary}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#242424] hover:bg-[#2F2F2F] text-xs font-medium text-[#F5F5F5] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON backup
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#231515] hover:bg-[#311A1A] text-xs font-medium text-red-300 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear local data
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 text-xs">
              <span className="text-red-300">Clear all local library data?</span>
              <button
                type="button"
                onClick={() => {
                  void resetLocalData();
                  setConfirmClear(false);
                }}
                className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white font-medium cursor-pointer"
              >
                Confirm clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2.5 py-1.5 rounded bg-[#242424] text-[#E5E5E5] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 5. Documented Backend Extensions */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-[#F5F5F5]">
            Backend Extension Roadmap (Beyond v3.2.0)
          </h2>
          <p className="text-xs sm:text-sm text-[#A7A7A7]">
            The frontend already implements full UI views and typed boundaries for these planned FastAPI endpoints.
          </p>
        </div>
        <div className="space-y-3">
          {BACKEND_EXTENSION_CONTRACTS.map((contract) => (
            <BackendExtensionNotice key={contract.id} contract={contract} />
          ))}
        </div>
      </section>
    </div>
  );
}
