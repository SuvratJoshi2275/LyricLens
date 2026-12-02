import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowRight, Compass, ExternalLink, Heart, Search, X } from 'lucide-react';
import { useAppContext } from '../hooks/useAppContext';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { previewGetFeaturedSongs } from '../services/previewFixtures';
import { spotifyAdapter } from '../services/spotifyAdapter';
import { resolveArtisticEnvironment } from '../themes/artisticThemeEngine';
import type { RecommendationItem, Song } from '../types/api';
import { SongArtwork } from '../components/artwork/SongArtwork';
import { ArtisticCanvas } from '../components/environment/ArtisticCanvas';
import { RecommendationList } from '../components/music/RecommendationList';

interface BeyondGenresLocationState {
  anchorSong?: Song;
}

export function BeyondGenresPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    api,
    snapshot,
    connectionState,
    isSongLiked,
    toggleLikeSong,
    recordExploration,
  } = useAppContext();

  const routeSong = (location.state as BeyondGenresLocationState | null)?.anchorSong;
  const querySongId = searchParams.get('song');

  const [anchorSong, setAnchorSong] = useState<Song | null>(routeSong ?? null);
  const [crossGenreOnly, setCrossGenreOnly] = useState<boolean>(true);
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [isPreviewData, setIsPreviewData] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  // Inline anchor picker search
  const [pickerQuery, setPickerQuery] = useState('');
  const debouncedPicker = useDebouncedValue(pickerQuery, 240);
  const [pickerResults, setPickerResults] = useState<Song[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);

  // Resolve anchor from ?song= parameter when navigated directly via URL
  useEffect(() => {
    if (!querySongId) return;
    if (anchorSong && anchorSong.song_id === querySongId) return;

    const controller = new AbortController();
    api
      .getSong(querySongId, controller.signal)
      .then((song) => {
        setAnchorSong(song);
        recordExploration(song);
      })
      .catch(() => {
        // Error surfaced below if needed
      });

    return () => controller.abort();
  }, [api, querySongId, anchorSong, recordExploration]);

  // If in Development Preview Mode and no anchor chosen yet, offer immediate rich preview experience
  useEffect(() => {
    if (anchorSong || querySongId) return;
    if (connectionState === 'preview') {
      const starter = previewGetFeaturedSongs()[0];
      if (starter) {
        setAnchorSong(starter);
      }
    }
  }, [anchorSong, querySongId, connectionState]);

  // Fetch Beyond Genres recommendations via POST /api/recommend/discover
  useEffect(() => {
    if (!anchorSong) {
      setRecommendations([]);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    api
      .discover(
        {
          song_id: anchorSong.song_id,
          limit: 24,
          cross_genre: crossGenreOnly,
        },
        controller.signal,
      )
      .then((res) => {
        setRecommendations(res.results);
        setIsPreviewData(Boolean(res.isPreviewData));
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setRecommendations([]);
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to fetch cross-genre recommendations.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [api, anchorSong, crossGenreOnly, retryToken]);

  // Debounced anchor song search
  useEffect(() => {
    const q = debouncedPicker.trim();
    if (!q) {
      setPickerResults([]);
      setPickerLoading(false);
      return;
    }
    const controller = new AbortController();
    setPickerLoading(true);

    api
      .search(q, 8, controller.signal)
      .then((res) => setPickerResults(res.results))
      .catch(() => {
        if (!controller.signal.aborted) setPickerResults([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setPickerLoading(false);
      });

    return () => controller.abort();
  }, [api, debouncedPicker]);

  const selectAnchor = (song: Song) => {
    setAnchorSong(song);
    setPickerQuery('');
    setPickerResults([]);
    recordExploration(song);
    setSearchParams({ song: song.song_id }, { replace: true });
  };

  // Dynamic artistic environment driven by selected anchor song's genre, seed, and available metadata
  const environment = useMemo(
    () =>
      resolveArtisticEnvironment(
        anchorSong
          ? {
              genre: anchorSong.genre,
              songId: anchorSong.song_id,
              title: anchorSong.title,
              artist: anchorSong.artist,
              emotions: anchorSong.emotions,
              themes: anchorSong.themes,
            }
          : { genre: 'Rock' },
      ),
    [anchorSong],
  );

  // Destination genres bridged from anchor song
  const destinationGenres = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of recommendations) {
      if (anchorSong && item.genre === anchorSong.genre) continue;
      counts.set(item.genre, (counts.get(item.genre) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [recommendations, anchorSong]);

  const quickPickPool = useMemo(() => {
    if (snapshot.recentlyExplored.length > 0) {
      return snapshot.recentlyExplored.slice(0, 5).map((r) => r.song);
    }
    if (snapshot.likedSongs.length > 0) {
      return snapshot.likedSongs.slice(0, 5);
    }
    if (connectionState === 'preview') {
      return previewGetFeaturedSongs().slice(0, 6);
    }
    return [];
  }, [snapshot.recentlyExplored, snapshot.likedSongs, connectionState]);

  const anchorSpotifyUrl = anchorSong
    ? spotifyAdapter.getExternalTrackUrl(anchorSong)
    : null;

  return (
    <div className="relative min-h-full">
      <ArtisticCanvas
        environment={environment}
        enabled={snapshot.settings.expressiveEnvironments}
      />

      <div className="relative z-10 px-4 sm:px-6 lg:px-8 pt-7 pb-12 max-w-[1360px] mx-auto space-y-8">
        {/* Header & Anchor Selector */}
        <section className="space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p
                className="text-xs font-medium tracking-wide"
                style={{ color: environment.accent }}
              >
                Beyond Genres · Cross-Genre Discovery
              </p>
              <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#F5F5F5] leading-tight">
                {anchorSong
                  ? `Songs connected to “${anchorSong.title}”`
                  : 'Discover songs across musical boundaries'}
              </h1>
              <p className="text-sm text-[#D0D0D0]/85 max-w-2xl">
                {anchorSong
                  ? `Exploring lyrical meaning, thematic overlap, and emotional echoes extending beyond ${anchorSong.genre}.`
                  : 'Select an anchor song below to uncover counterparts in other genres connected by meaning rather than sound alone.'}
              </p>
            </div>

            {/* Anchor Search Bar */}
            <div className="relative w-full lg:w-[380px] shrink-0">
              <Search className="w-4 h-4 text-[#A7A7A7] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder="Choose or switch anchor song…"
                aria-label="Search anchor song"
                className="w-full rounded-full bg-black/55 backdrop-blur-md border border-white/15 focus:border-[#1DB954] pl-10 pr-9 py-2.5 text-sm text-[#F5F5F5] placeholder:text-[#9A9A9A] focus:outline-none"
              />
              {pickerQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setPickerQuery('');
                    setPickerResults([]);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#A7A7A7] hover:text-[#F5F5F5] cursor-pointer"
                  aria-label="Clear anchor search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Live Dropdown Results */}
              {(pickerLoading || pickerResults.length > 0) && (
                <div className="absolute left-0 right-0 top-full mt-2 z-30 rounded-lg bg-[#1A1A1A] border border-white/12 shadow-2xl overflow-hidden">
                  {pickerLoading ? (
                    <p className="px-4 py-3 text-xs text-[#A7A7A7]">Searching catalogue…</p>
                  ) : (
                    <ul className="divide-y divide-white/[0.06] max-h-72 overflow-y-auto">
                      {pickerResults.map((candidate) => (
                        <li key={candidate.song_id}>
                          <button
                            type="button"
                            onClick={() => selectAnchor(candidate)}
                            className="w-full flex items-center gap-3 px-3.5 py-2.5 hover:bg-white/[0.06] text-left transition-colors cursor-pointer"
                          >
                            <SongArtwork song={candidate} size="sm" />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-[#F5F5F5] truncate">
                                {candidate.title}
                              </p>
                              <p className="text-xs text-[#A7A7A7] truncate">
                                {candidate.artist} · {candidate.genre}
                              </p>
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Anchor Song Showcase & Genre Bridge Bar */}
          {anchorSong ? (
            <div className="rounded-xl bg-[#121212]/78 backdrop-blur-md border border-white/10 p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="flex items-center gap-4 min-w-0">
                  <Link
                    to={`/song/${encodeURIComponent(anchorSong.song_id)}`}
                    state={{ song: anchorSong }}
                    className="shrink-0"
                  >
                    <SongArtwork song={anchorSong} size="md" className="w-16 h-16 sm:w-20 sm:h-20 shadow-xl" />
                  </Link>
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs text-[#A7A7A7]">Selected anchor</p>
                    <Link
                      to={`/song/${encodeURIComponent(anchorSong.song_id)}`}
                      state={{ song: anchorSong }}
                      className="block text-lg sm:text-xl font-bold text-[#F5F5F5] hover:text-[#1DB954] transition-colors truncate"
                    >
                      {anchorSong.title}
                    </Link>
                    <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs sm:text-sm text-[#B8B8B8]">
                      <Link
                        to={`/discover/artists/${encodeURIComponent(anchorSong.artist)}`}
                        className="hover:text-[#F5F5F5] hover:underline"
                      >
                        {anchorSong.artist}
                      </Link>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#F5F5F5]">
                        {anchorSong.genre}
                      </span>
                      {anchorSong.subgenre && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{anchorSong.subgenre}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Anchor Actions & Scope Toggle */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div
                    className="inline-flex items-center p-1 rounded-lg bg-[#0A0A0A] border border-white/10"
                    role="group"
                    aria-label="Genre scope"
                  >
                    <button
                      type="button"
                      onClick={() => setCrossGenreOnly(true)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        crossGenreOnly
                          ? 'bg-[#1DB954] text-[#080808]'
                          : 'text-[#A7A7A7] hover:text-[#F5F5F5]'
                      }`}
                    >
                      Cross-genre only
                    </button>
                    <button
                      type="button"
                      onClick={() => setCrossGenreOnly(false)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        !crossGenreOnly
                          ? 'bg-[#F5F5F5] text-[#080808]'
                          : 'text-[#A7A7A7] hover:text-[#F5F5F5]'
                      }`}
                    >
                      Include {anchorSong.genre}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleLikeSong(anchorSong)}
                    className={`p-2 rounded-md border border-white/10 transition-colors cursor-pointer ${
                      isSongLiked(anchorSong.song_id)
                        ? 'text-[#1DB954] bg-[#1DB954]/10 border-[#1DB954]/30'
                        : 'text-[#A7A7A7] hover:text-[#F5F5F5] bg-white/[0.03]'
                    }`}
                    aria-label="Favourite anchor song"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isSongLiked(anchorSong.song_id) ? 'fill-current' : ''
                      }`}
                    />
                  </button>

                  {anchorSpotifyUrl && (
                    <a
                      href={anchorSpotifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-[#F5F5F5] transition-colors whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open in Spotify
                    </a>
                  )}
                </div>
              </div>

              {/* Clean Typographic Genre Bridge Strip */}
              {destinationGenres.length > 0 && (
                <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                  <span className="text-[#A7A7A7]">Bridging from</span>
                  <span className="font-semibold text-[#F5F5F5]">{anchorSong.genre}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#1DB954]" />
                  <span className="text-[#D4D4D4]">
                    {destinationGenres
                      .map(([genre, count]) => `${genre} (${count})`)
                      .join(' · ')}
                  </span>
                </div>
              )}
            </div>
          ) : (
            /* Clean Zero-Anchor Picker State */
            <div className="rounded-xl bg-[#141414]/90 border border-white/10 p-6 sm:p-8 space-y-5">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-lg bg-[#1DB954]/15 flex items-center justify-center shrink-0">
                  <Compass className="w-5 h-5 text-[#1DB954]" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-[#F5F5F5]">
                    Choose a starting song
                  </h2>
                  <p className="text-sm text-[#A7A7A7] max-w-xl leading-relaxed">
                    Use the anchor search box above to find any track from the LyricLens catalogue, and we will map out cross-genre discoveries sharing its lyrical and emotional core.
                  </p>
                </div>
              </div>

              {quickPickPool.length > 0 && (
                <div className="space-y-2.5 pt-2">
                  <p className="text-xs text-[#A7A7A7]">
                    {snapshot.recentlyExplored.length > 0
                      ? 'Jump back in from your recently explored tracks:'
                      : 'Or try one of these tracks:'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {quickPickPool.map((song) => (
                      <button
                        key={song.song_id}
                        type="button"
                        onClick={() => selectAnchor(song)}
                        className="inline-flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#1E1E1E] hover:bg-[#282828] border border-white/[0.06] text-left transition-colors cursor-pointer"
                      >
                        <SongArtwork song={song} size="sm" className="w-8 h-8" />
                        <div>
                          <p className="text-xs font-medium text-[#F5F5F5]">{song.title}</p>
                          <p className="text-[11px] text-[#A7A7A7]">
                            {song.artist} · {song.genre}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Cross-Genre Recommendation Results */}
        {anchorSong && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#F5F5F5]">
                  {crossGenreOnly
                    ? `Counterparts outside ${anchorSong.genre}`
                    : 'Closest lyrical & thematic counterparts'}
                </h2>
                <p className="text-xs text-[#A7A7A7] mt-0.5">
                  Click “Why this song?” on any track to see how it connects, or click “Bridge” to chain your discovery.
                </p>
              </div>
            </div>

            <RecommendationList
              items={recommendations}
              loading={loading}
              error={error}
              isPreviewData={isPreviewData}
              onRetry={() => setRetryToken((t) => t + 1)}
              anchorSong={anchorSong}
              contextLabel={`Beyond Genres from ${anchorSong.title}`}
              onSelectAnchor={selectAnchor}
              showGenreBridge={crossGenreOnly}
              emptyTitle="No cross-genre recommendations returned"
              emptyDescription="Try switching to include the same genre or selecting another anchor track."
            />
          </section>
        )}
      </div>
    </div>
  );
}
