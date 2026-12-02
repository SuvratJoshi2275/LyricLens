import { useEffect, useState } from 'react';
import { Check, Plus, Search, Sparkles, X } from 'lucide-react';
import { useAppContext } from '../../hooks/useAppContext';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { previewGetFeaturedSongs } from '../../services/previewFixtures';
import { GENRE_CATALOGUE } from '../../themes/genreCatalogue';
import type { RecommendationItem, Song } from '../../types/api';
import { SongArtwork } from '../../components/artwork/SongArtwork';
import { RecommendationList } from '../../components/music/RecommendationList';

export function PersonalizedDiscoveryView() {
  const {
    api,
    snapshot,
    connectionState,
    toggleSeedSong,
    updatePreferences,
    showToast,
  } = useAppContext();

  const { seedSongs, favoriteGenres } = snapshot.preferences;

  const [seedQuery, setSeedQuery] = useState('');
  const debouncedQuery = useDebouncedValue(seedQuery, 240);
  const [searchMatches, setSearchMatches] = useState<Song[]>([]);
  const [searching, setSearching] = useState(false);

  const [coldOnly, setColdOnly] = useState(false);
  const [results, setResults] = useState<RecommendationItem[]>([]);
  const [isPreviewData, setIsPreviewData] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  // Search catalogue to add seed songs
  useEffect(() => {
    const q = debouncedQuery.trim();
    if (!q) {
      setSearchMatches([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    setSearching(true);
    api
      .search(q, 8, controller.signal)
      .then((res) => setSearchMatches(res.results))
      .catch(() => {
        if (!controller.signal.aborted) setSearchMatches([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setSearching(false);
      });

    return () => controller.abort();
  }, [api, debouncedQuery]);

  // Fetch seed-song recommendations via POST /api/recommend/explore
  useEffect(() => {
    if (seedSongs.length === 0) {
      setResults([]);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    api
      .explore(
        {
          song_ids: seedSongs.map((s) => s.song_id),
          limit: 24,
          cold_only: coldOnly,
        },
        controller.signal,
      )
      .then((res) => {
        setResults(res.results);
        setIsPreviewData(Boolean(res.isPreviewData));
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setResults([]);
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to fetch seed-based recommendations.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [api, seedSongs, coldOnly, retryToken]);

  const toggleGenrePref = (genreName: string) => {
    const exists = favoriteGenres.includes(genreName);
    const next = exists
      ? favoriteGenres.filter((g) => g !== genreName)
      : [...favoriteGenres, genreName];
    updatePreferences({ favoriteGenres: next });
  };

  const quickSuggestions =
    snapshot.likedSongs.length > 0
      ? snapshot.likedSongs.slice(0, 6)
      : connectionState === 'preview'
        ? previewGetFeaturedSongs().slice(0, 6)
        : [];

  return (
    <div className="space-y-8">
      <div className="space-y-2 max-w-3xl">
        <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F5F5F5]">
          Personalized Discovery
        </h2>
        <p className="text-sm text-[#A7A7A7] leading-relaxed">
          Build your own seed profile by choosing songs and genres you love. LyricLens uses your selected seed songs to explore lyrically aligned music right away—without assigning existing research listener profiles to new listeners.
        </p>
      </div>

      {/* Two-Column Preference Onboarding Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Seed Song Selector */}
        <div className="lg:col-span-7 rounded-xl bg-[#161616] border border-white/[0.08] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#F5F5F5]">
                1. Choose seed songs ({seedSongs.length}/50)
              </h3>
              <p className="text-xs text-[#A7A7A7] mt-0.5">
                Pick 1 to 10 songs that capture the lyrical range you want to explore.
              </p>
            </div>
            {seedSongs.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  updatePreferences({ seedSongs: [] });
                  showToast('Cleared seed songs');
                }}
                className="text-xs text-[#A7A7A7] hover:text-[#F5F5F5] cursor-pointer"
              >
                Clear seeds
              </button>
            )}
          </div>

          {/* Search input to add seeds */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#8A8A8A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={seedQuery}
              onChange={(e) => setSeedQuery(e.target.value)}
              placeholder="Search songs or artists to add as seeds…"
              aria-label="Search seed songs"
              className="w-full rounded-lg bg-[#101010] border border-white/10 focus:border-[#1DB954] pl-10 pr-9 py-2.5 text-sm text-[#F5F5F5] placeholder:text-[#737373] focus:outline-none"
            />
            {seedQuery && (
              <button
                type="button"
                onClick={() => {
                  setSeedQuery('');
                  setSearchMatches([]);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#A7A7A7] hover:text-[#F5F5F5] cursor-pointer"
                aria-label="Clear seed search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Live Search Matches */}
          {(searching || searchMatches.length > 0) && (
            <div className="rounded-lg bg-[#111111] border border-white/[0.08] divide-y divide-white/[0.06] max-h-64 overflow-y-auto">
              {searching ? (
                <p className="p-3 text-xs text-[#A7A7A7]">Searching catalogue…</p>
              ) : (
                searchMatches.map((song) => {
                  const selected = seedSongs.some((s) => s.song_id === song.song_id);
                  return (
                    <button
                      key={song.song_id}
                      type="button"
                      onClick={() => toggleSeedSong(song)}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2.5 hover:bg-white/[0.05] text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <SongArtwork song={song} size="sm" className="w-9 h-9" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#F5F5F5] truncate">
                            {song.title}
                          </p>
                          <p className="text-xs text-[#A7A7A7] truncate">
                            {song.artist} · {song.genre}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium shrink-0 ${
                          selected
                            ? 'bg-[#1DB954] text-[#080808]'
                            : 'bg-[#242424] text-[#E5E5E5]'
                        }`}
                      >
                        {selected ? (
                          <>
                            <Check className="w-3 h-3" /> Selected
                          </>
                        ) : (
                          <>
                            <Plus className="w-3 h-3" /> Add
                          </>
                        )}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}

          {/* Active Selected Seeds */}
          {seedSongs.length > 0 ? (
            <div className="space-y-2 pt-1">
              <p className="text-xs text-[#A7A7A7]">Active seeds</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {seedSongs.map((song) => (
                  <div
                    key={song.song_id}
                    className="flex items-center justify-between gap-2.5 rounded-lg bg-[#1D1D1D] border border-white/[0.06] px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <SongArtwork song={song} size="sm" className="w-8 h-8" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#F5F5F5] truncate">
                          {song.title}
                        </p>
                        <p className="text-[11px] text-[#A7A7A7] truncate">
                          {song.artist} · {song.genre}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSeedSong(song)}
                      className="p-1 rounded text-[#8A8A8A] hover:text-[#F5F5F5] cursor-pointer"
                      aria-label={`Remove ${song.title} from seeds`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : quickSuggestions.length > 0 ? (
            <div className="space-y-2 pt-1">
              <p className="text-xs text-[#A7A7A7]">
                {snapshot.likedSongs.length > 0
                  ? 'Quick-add from your Liked Songs:'
                  : 'Quick-add sample seeds (Preview Mode):'}
              </p>
              <div className="flex flex-wrap gap-2">
                {quickSuggestions.map((song) => (
                  <button
                    key={song.song_id}
                    type="button"
                    onClick={() => toggleSeedSong(song)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1F1F1F] hover:bg-[#2A2A2A] text-xs text-[#E5E5E5] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3 text-[#1DB954]" />
                    <span>{song.title}</span>
                    <span className="text-[#8A8A8A]">· {song.artist}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Right: Preferred Genres (Stored Locally for Onboarding Profile) */}
        <div className="lg:col-span-5 rounded-xl bg-[#161616] border border-white/[0.08] p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-[#F5F5F5]">
              2. Preferred genres (optional)
            </h3>
            <p className="text-xs text-[#A7A7A7] mt-0.5">
              Saved locally to shape future account personalization.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {GENRE_CATALOGUE.map((genre) => {
              const selected = favoriteGenres.includes(genre.name);
              return (
                <button
                  key={genre.slug}
                  type="button"
                  onClick={() => toggleGenrePref(genre.name)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#1DB954] text-[#080808]'
                      : 'bg-[#202020] text-[#B8B8B8] hover:text-[#F5F5F5] hover:bg-[#2A2A2A]'
                  }`}
                >
                  {genre.name}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-[#7A7A7A] leading-relaxed pt-1 border-t border-white/[0.06]">
            Preferences are stored locally in your browser via a replaceable storage layer so authenticated user profiles can plug in seamlessly later.
          </p>
        </div>
      </div>

      {/* Live Seed-Based Recommendations */}
      {seedSongs.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h3 className="text-xl font-bold text-[#F5F5F5] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#1DB954]" />
                Recommended from your seeds
              </h3>
              <p className="text-xs text-[#A7A7A7]">
                Generated live from your {seedSongs.length} selected seed{' '}
                {seedSongs.length === 1 ? 'song' : 'songs'} via content exploration.
              </p>
            </div>

            <div
              className="inline-flex items-center p-1 rounded-lg bg-[#1A1A1A] border border-white/10 self-start"
              role="group"
              aria-label="Catalogue reach"
            >
              <button
                type="button"
                onClick={() => setColdOnly(false)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  !coldOnly
                    ? 'bg-[#F5F5F5] text-[#080808]'
                    : 'text-[#A7A7A7] hover:text-[#F5F5F5]'
                }`}
              >
                Full catalogue
              </button>
              <button
                type="button"
                onClick={() => setColdOnly(true)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  coldOnly
                    ? 'bg-[#1DB954] text-[#080808]'
                    : 'text-[#A7A7A7] hover:text-[#F5F5F5]'
                }`}
              >
                Hidden gems only
              </button>
            </div>
          </div>

          <RecommendationList
            items={results}
            loading={loading}
            error={error}
            isPreviewData={isPreviewData}
            onRetry={() => setRetryToken((t) => t + 1)}
            contextLabel="Seed-based discovery"
          />
        </section>
      )}
    </div>
  );
}
