import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Bookmark,
  Compass,
  ExternalLink,
  FolderPlus,
  Heart,
  Maximize2,
  Minimize2,
  Plus,
  Check,
  Sparkles,
} from 'lucide-react';
import { useAppContext } from '../hooks/useAppContext';
import { spotifyAdapter } from '../services/spotifyAdapter';
import { resolveArtisticEnvironment } from '../themes/artisticThemeEngine';
import type { RecommendationItem, Song } from '../types/api';
import { SongArtwork } from '../components/artwork/SongArtwork';
import { ArtisticCanvas } from '../components/environment/ArtisticCanvas';
import { RecommendationList } from '../components/music/RecommendationList';

interface SongDetailRouteState {
  song?: Song;
}

export function SongDetailPage() {
  const { songId = '' } = useParams();
  const decodedId = decodeURIComponent(songId);
  const location = useLocation();
  const navigate = useNavigate();

  const {
    api,
    snapshot,
    isSongLiked,
    isSongSaved,
    toggleLikeSong,
    saveDiscovery,
    removeSavedDiscovery,
    openCollectionModal,
    recordExploration,
    toggleSeedSong,
    showToast,
  } = useAppContext();

  const routeSong = (location.state as SongDetailRouteState | null)?.song;

  const [song, setSong] = useState<Song | null>(
    routeSong && routeSong.song_id === decodedId ? routeSong : null,
  );
  const [loadingSong, setLoadingSong] = useState(!song);
  const [songError, setSongError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'cross-genre' | 'similar'>('cross-genre');
  const [immersive, setImmersive] = useState(false);

  const [recs, setRecs] = useState<RecommendationItem[]>([]);
  const [recsLoading, setRecsLoading] = useState(false);
  const [recsError, setRecsError] = useState<string | null>(null);
  const [isPreviewData, setIsPreviewData] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  // Load authoritative song record from GET /api/songs/{song_id}
  useEffect(() => {
    const controller = new AbortController();
    const hasMatchingRouteSong = routeSong && routeSong.song_id === decodedId;
    if (hasMatchingRouteSong) {
      setSong(routeSong);
      setLoadingSong(false);
      recordExploration(routeSong);
    } else {
      setLoadingSong(true);
    }
    setSongError(null);

    api
      .getSong(decodedId, controller.signal)
      .then((fetched) => {
        setSong(fetched);
        recordExploration(fetched);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (!hasMatchingRouteSong) {
          setSong(null);
          setSongError(err instanceof Error ? err.message : 'Unable to load song.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingSong(false);
        }
      });

    return () => controller.abort();
  }, [api, decodedId, routeSong, recordExploration]);

  // Load related recommendations via POST /api/recommend/discover
  useEffect(() => {
    if (!song) {
      setRecs([]);
      return;
    }

    const controller = new AbortController();
    setRecsLoading(true);
    setRecsError(null);

    api
      .discover(
        {
          song_id: song.song_id,
          limit: 20,
          cross_genre: activeTab === 'cross-genre',
        },
        controller.signal,
      )
      .then((res) => {
        setRecs(res.results);
        setIsPreviewData(Boolean(res.isPreviewData));
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setRecs([]);
        setRecsError(
          err instanceof Error ? err.message : 'Could not load related recommendations.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setRecsLoading(false);
        }
      });

    return () => controller.abort();
  }, [api, song, activeTab, retryCount]);

  const environment = useMemo(
    () =>
      resolveArtisticEnvironment(
        song
          ? {
              genre: song.genre,
              songId: song.song_id,
              title: song.title,
              artist: song.artist,
              emotions: song.emotions,
              themes: song.themes,
            }
          : undefined,
      ),
    [song],
  );

  if (loadingSong) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 pt-10 max-w-[1360px] mx-auto space-y-8 animate-pulse">
        <div className="flex flex-col sm:flex-row gap-6 items-start">
          <div className="w-48 h-48 rounded-lg bg-white/[0.06]" />
          <div className="space-y-3 flex-1 pt-4">
            <div className="h-4 w-28 rounded bg-white/[0.06]" />
            <div className="h-10 w-80 max-w-full rounded bg-white/[0.08]" />
            <div className="h-5 w-48 rounded bg-white/[0.05]" />
          </div>
        </div>
      </div>
    );
  }

  if (songError || !song) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 pt-12 max-w-2xl mx-auto text-center space-y-4">
        <h1 className="text-xl font-bold text-[#F5F5F5]">Song unavailable</h1>
        <p className="text-sm text-[#A7A7A7] leading-relaxed">
          {songError || 'We could not locate this song in the connected catalogue.'}
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-4 py-2 rounded-md bg-[#242424] hover:bg-[#2F2F2F] text-xs font-medium text-[#F5F5F5] cursor-pointer"
          >
            Go back
          </button>
          <Link
            to="/search"
            className="px-4 py-2 rounded-md bg-[#1DB954] hover:bg-[#1ed760] text-xs font-semibold text-[#080808]"
          >
            Search catalogue
          </Link>
        </div>
      </div>
    );
  }

  const liked = isSongLiked(song.song_id);
  const saved = isSongSaved(song.song_id);
  const isSeed = snapshot.preferences.seedSongs.some((s) => s.song_id === song.song_id);
  const spotifyUrl = spotifyAdapter.getExternalTrackUrl(song);

  return (
    <div className="relative min-h-full">
      <ArtisticCanvas
        environment={environment}
        immersive={immersive}
        enabled={snapshot.settings.expressiveEnvironments}
      />

      <div className="relative z-10 px-4 sm:px-6 lg:px-8 pt-7 pb-12 max-w-[1360px] mx-auto space-y-9">
        {/* Expressive Artistic Song Hero Header */}
        <section
          className={`flex flex-col lg:flex-row lg:items-end justify-between gap-7 transition-all duration-300 ${
            immersive ? 'pt-10 pb-10' : 'pt-2 pb-4'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-end gap-6 min-w-0">
            <div className="space-y-2 shrink-0">
              <SongArtwork song={song} size="xl" className="shadow-2xl" />
              {!song.artwork_url && (
                <p className="text-[11px] text-[#9A9A9A]">
                  Deterministic sleeve artwork
                </p>
              )}
            </div>

            <div className="min-w-0 space-y-3">
              <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs">
                <Link
                  to={`/discover/genres/${encodeURIComponent(song.genre.toLowerCase().replace(/&/g, 'and').replace(/\s+/g, '-'))}`}
                  className="font-medium hover:underline"
                  style={{ color: environment.accent }}
                >
                  {song.genre}
                </Link>
                {song.subgenre && (
                  <>
                    <span className="text-[#737373]" aria-hidden="true">·</span>
                    <span className="text-[#D4D4D4]">{song.subgenre}</span>
                  </>
                )}
                {song.cold_start && (
                  <>
                    <span className="text-[#737373]" aria-hidden="true">·</span>
                    <span className="text-[#B8B8B8]">Lesser-explored catalogue track</span>
                  </>
                )}
              </div>

              <h1 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#F5F5F5] leading-[1.08] tracking-tight">
                {song.title}
              </h1>

              <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-sm sm:text-base text-[#D4D4D4]">
                <Link
                  to={`/discover/artists/${encodeURIComponent(song.artist)}`}
                  className="font-medium text-[#F5F5F5] hover:text-[#1DB954] transition-colors"
                >
                  {song.artist}
                </Link>
              </div>

              {/* Available Emotion & Lyrical Theme Metadata (Rendered ONLY when legitimately supplied) */}
              {((song.emotions && song.emotions.length > 0) ||
                (song.themes && song.themes.length > 0)) && (
                <div className="pt-1 space-y-1 text-xs text-[#C8C8C8]">
                  {song.emotions && song.emotions.length > 0 && (
                    <p>
                      <span className="text-[#8E8E8E]">Emotional tone:</span>{' '}
                      {song.emotions.join(' · ')}
                    </p>
                  )}
                  {song.themes && song.themes.length > 0 && (
                    <p>
                      <span className="text-[#8E8E8E]">Lyrical themes:</span>{' '}
                      {song.themes.join(' · ')}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Optional Immersive View Toggle */}
          <button
            type="button"
            onClick={() => setImmersive((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-black/45 hover:bg-black/65 border border-white/12 text-xs font-medium text-[#E5E5E5] transition-colors self-start lg:self-end whitespace-nowrap shrink-0 cursor-pointer"
          >
            {immersive ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                Standard view
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                Immersive view
              </>
            )}
          </button>
        </section>

        {/* Primary Action Strip */}
        <section className="flex flex-wrap items-center gap-2.5 pb-6 border-b border-white/10">
          <Link
            to={`/beyond-genres?song=${encodeURIComponent(song.song_id)}`}
            state={{ anchorSong: song }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-sm font-semibold text-[#080808] transition-colors whitespace-nowrap"
          >
            <Compass className="w-4 h-4" />
            Beyond Genres
          </Link>

          <button
            type="button"
            onClick={() => {
              setActiveTab('similar');
              document
                .getElementById('song-recommendations')
                ?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#242424] hover:bg-[#2F2F2F] text-sm font-medium text-[#F5F5F5] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#1DB954]" />
            Discover Similar Songs
          </button>

          <button
            type="button"
            onClick={() => toggleLikeSong(song)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              liked
                ? 'bg-[#1DB954]/15 border-[#1DB954]/40 text-[#1DB954]'
                : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-[#E5E5E5]'
            }`}
          >
            <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
            {liked ? 'Liked' : 'Like'}
          </button>

          <button
            type="button"
            onClick={() =>
              saved
                ? removeSavedDiscovery(song.song_id)
                : saveDiscovery(song, { contextLabel: 'Song detail' })
            }
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              saved
                ? 'bg-white/12 border-white/25 text-[#F5F5F5]'
                : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-[#E5E5E5]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${saved ? 'fill-current text-[#1DB954]' : ''}`} />
            {saved ? 'Saved' : 'Save'}
          </button>

          <button
            type="button"
            onClick={() => openCollectionModal(song)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-[#E5E5E5] transition-colors whitespace-nowrap cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" />
            Collection
          </button>

          <button
            type="button"
            onClick={() => {
              toggleSeedSong(song);
              showToast(
                isSeed
                  ? `Removed "${song.title}" from your taste seeds`
                  : `Added "${song.title}" as a personalization seed`,
              );
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              isSeed
                ? 'bg-[#1DB954]/15 border-[#1DB954]/40 text-[#1DB954]'
                : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-[#E5E5E5]'
            }`}
          >
            {isSeed ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {isSeed ? 'Taste seed' : 'Add as seed'}
          </button>

          {spotifyUrl && (
            <a
              href={spotifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-[#E5E5E5] hover:text-[#1DB954] transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open in Spotify
            </a>
          )}
        </section>

        {/* Related Recommendations Section */}
        <section id="song-recommendations" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#F5F5F5]">
                {activeTab === 'cross-genre'
                  ? `Beyond ${song.genre}`
                  : 'Similar songs across all genres'}
              </h2>
              <p className="text-xs text-[#A7A7A7] mt-0.5">
                {activeTab === 'cross-genre'
                  ? 'Connected tracks from different genres based on lyrical, thematic, and emotional affinity.'
                  : 'Closest overall matches including songs within the same genre.'}
              </p>
            </div>

            <div
              className="inline-flex items-center p-1 rounded-lg bg-[#1A1A1A] border border-white/10 self-start"
              role="tablist"
              aria-label="Recommendation mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'cross-genre'}
                onClick={() => setActiveTab('cross-genre')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'cross-genre'
                    ? 'bg-[#1DB954] text-[#080808]'
                    : 'text-[#A7A7A7] hover:text-[#F5F5F5]'
                }`}
              >
                Beyond Genres
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'similar'}
                onClick={() => setActiveTab('similar')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'similar'
                    ? 'bg-[#F5F5F5] text-[#080808]'
                    : 'text-[#A7A7A7] hover:text-[#F5F5F5]'
                }`}
              >
                Similar Songs
              </button>
            </div>
          </div>

          <RecommendationList
            items={recs}
            loading={recsLoading}
            error={recsError}
            isPreviewData={isPreviewData}
            onRetry={() => setRetryCount((c) => c + 1)}
            anchorSong={song}
            contextLabel={`From ${song.title}`}
            showGenreBridge={activeTab === 'cross-genre'}
          />
        </section>
      </div>
    </div>
  );
}
