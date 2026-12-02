import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Compass, Search } from 'lucide-react';
import { useAppContext } from '../../hooks/useAppContext';
import { BACKEND_EXTENSION_CONTRACTS } from '../../services/backendExtensions';
import { previewGetSongsByGenre } from '../../services/previewFixtures';
import { resolveArtisticEnvironment } from '../../themes/artisticThemeEngine';
import { GENRE_CATALOGUE, getGenreDefinition } from '../../themes/genreCatalogue';
import type { RecommendationItem } from '../../types/api';
import { GenreArtwork } from '../../components/artwork/GenreArtwork';
import { ArtisticCanvas } from '../../components/environment/ArtisticCanvas';
import { BackendExtensionNotice } from '../../components/common/BackendExtensionNotice';
import { RecommendationList } from '../../components/music/RecommendationList';

export function GenreDiscoveryView() {
  const { genreSlug } = useParams();
  const { api, snapshot, connectionState } = useAppContext();

  const activeGenre = useMemo(() => getGenreDefinition(genreSlug), [genreSlug]);

  const [scope, setScope] = useState<'within' | 'beyond'>('within');
  const [results, setResults] = useState<RecommendationItem[]>([]);
  const [isPreviewData, setIsPreviewData] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(0);

  const genreContract = BACKEND_EXTENSION_CONTRACTS.find(
    (c) => c.id === 'genre-browse-and-recommend',
  )!;

  useEffect(() => {
    if (!activeGenre) {
      setResults([]);
      return;
    }

    // In opt-in Preview Mode, display the genre's preview fixture tracks for "within"
    // or semantic cross-genre matches for "beyond".
    if (connectionState === 'preview') {
      const fixtureTracks = previewGetSongsByGenre(activeGenre.name);
      setResults(scope === 'within' ? fixtureTracks : []);
      setTotal(scope === 'within' ? fixtureTracks.length : 0);
      setHasMore(false);
      setIsPreviewData(true);
      setLoading(false);
      setError(null);
      return;
    }

    // In Live Mode, v3.2.0 does not expose a dedicated genre-indexed listing endpoint yet,
    // so we query /api/recommend/semantic using the genre's curated lyrical theme prompt
    // and clearly filter/label the scope alongside the honest backend extension contract.
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    api
      .recommendGenre(
        activeGenre.name,
        scope === 'beyond',
        page * 24,
        24,
        controller.signal,
      )
      .then((res) => {
        if (controller.signal.aborted) return;
        setResults(res.results);
        setTotal(res.total);
        setHasMore(res.has_more);
        setIsPreviewData(false);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setResults([]);
        setError(
          err instanceof Error ? err.message : 'Unable to load genre discovery results.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [api, activeGenre, scope, connectionState, retryToken, page]);

  useEffect(() => {
    setPage(0);
  }, [genreSlug]);

  if (!activeGenre) {
    return (
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F5F5F5]">
            All 16 Genres
          </h2>
          <p className="text-sm text-[#A7A7A7] max-w-2xl">
            Select any catalogue genre to step into its dedicated visual atmosphere and discover songs within or beyond its borders.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {GENRE_CATALOGUE.map((genre) => (
            <Link
              key={genre.slug}
              to={`/discover/genres/${genre.slug}`}
              className="group relative aspect-[16/11] rounded-lg overflow-hidden bg-[#181818] border border-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1DB954]"
            >
              <GenreArtwork genre={genre.name} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <h3 className="font-editorial text-xl font-semibold text-[#F5F5F5] leading-tight">
                  {genre.name}
                </h3>
                <p className="text-[11px] text-[#D4D4D4]/85 line-clamp-1 mt-0.5">
                  {genre.tagline}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  const environment = resolveArtisticEnvironment({ genre: activeGenre.name });

  return (
    <div className="relative -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 pt-6 pb-8 -mt-6">
      <ArtisticCanvas
        environment={environment}
        enabled={snapshot.settings.expressiveEnvironments}
      />

      <div className="relative z-10 space-y-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="flex items-end gap-5 min-w-0">
            <div className="hidden sm:block w-36 aspect-[16/11] rounded-lg overflow-hidden border border-white/15 shadow-2xl shrink-0">
              <GenreArtwork genre={activeGenre.name} />
            </div>
            <div className="space-y-2 min-w-0">
              <Link
                to="/discover/genres"
                className="inline-flex items-center gap-1.5 text-xs text-[#C8C8C8] hover:text-[#F5F5F5]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                All 16 genres
              </Link>
              <h2 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#F5F5F5] leading-none">
                {activeGenre.name}
              </h2>
              <p className="text-sm text-[#D4D4D4]/90 max-w-xl">
                {activeGenre.tagline}
              </p>
            </div>
          </div>

          {/* Scope Toggle: Within Genre vs Beyond Genre */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              className="inline-flex items-center p-1 rounded-lg bg-black/55 border border-white/12"
              role="tablist"
              aria-label="Genre discovery scope"
            >
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'within'}
                onClick={() => { setPage(0); setScope('within'); }}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  scope === 'within'
                    ? 'bg-[#F5F5F5] text-[#080808]'
                    : 'text-[#C4C4C4] hover:text-[#F5F5F5]'
                }`}
              >
                Within {activeGenre.name}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'beyond'}
                onClick={() => { setPage(0); setScope('beyond'); }}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  scope === 'beyond'
                    ? 'bg-[#1DB954] text-[#080808]'
                    : 'text-[#C4C4C4] hover:text-[#F5F5F5]'
                }`}
              >
                Beyond {activeGenre.name}
              </button>
            </div>
            <Link
              to={`/search?q=${encodeURIComponent(activeGenre.name)}&mode=songs`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs font-medium text-[#F5F5F5] whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" />
              Search catalogue
            </Link>
          </div>
        </div>

        <RecommendationList
          items={results}
          loading={loading}
          error={error}
          isPreviewData={isPreviewData}
          onRetry={() => setRetryToken((t) => t + 1)}
          contextLabel={`${activeGenre.name} (${scope === 'within' ? 'within genre' : 'beyond genre'})`}
          emptyTitle={`No ${activeGenre.name} tracks returned for this view`}
          emptyDescription="No matching tracks are available for this selection."
        />

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-[#161616] border border-white/[0.08] p-4">
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-[#F5F5F5]">
              Have a specific {activeGenre.name} song in mind?
            </p>
            <p className="text-xs text-[#A7A7A7]">
              Pick it in Beyond Genres to map exact cross-genre lyrical bridges using the live v3.2.0 discovery engine.
            </p>
          </div>
          <Link
            to="/beyond-genres"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-xs font-semibold text-[#080808] whitespace-nowrap"
          >
            <Compass className="w-3.5 h-3.5" />
            Open Beyond Genres
          </Link>
        </div>

        {!isPreviewData && !error && (
          <div className="flex items-center justify-center gap-4 py-4">
            <button
              disabled={page === 0 || loading}
              onClick={() => setPage(p => p - 1)}
              className="rounded-full bg-white/10 px-5 py-2
                         text-sm disabled:opacity-30"
            >
              Previous
            </button>
            <span className="text-sm text-[#A7A7A7]">
              Page {page + 1} of {Math.max(1, Math.ceil(total / 24))}
            </span>
            <button
              disabled={!hasMore || loading}
              onClick={() => setPage(p => p + 1)}
              className="rounded-full bg-[#1DB954] px-5 py-2
                         text-sm text-black disabled:opacity-30"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
