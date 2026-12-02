import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Search, Sparkles, User } from 'lucide-react';
import { useAppContext } from '../../hooks/useAppContext';
import { resolveArtisticEnvironment } from '../../themes/artisticThemeEngine';
import type { RecommendationItem, Song } from '../../types/api';
import { ArtisticCanvas } from '../../components/environment/ArtisticCanvas';
import { RecommendationList } from '../../components/music/RecommendationList';

export function ArtistDiscoveryView() {
  const { artistName } = useParams();
  const decodedArtist = artistName ? decodeURIComponent(artistName) : '';
  const navigate = useNavigate();
  const { api, snapshot } = useAppContext();

  const [query, setQuery] = useState(decodedArtist);
  const [artistTracks, setArtistTracks] = useState<Song[]>([]);
  const [tracksLoading, setTracksLoading] = useState(false);
  const [tracksError, setTracksError] = useState<string | null>(null);
  const [isPreviewTracks, setIsPreviewTracks] = useState(false);

  const [relatedSongs, setRelatedSongs] = useState<RecommendationItem[]>([]);
  const [relatedLoading, setRelatedLoading] = useState(false);
  const [relatedError, setRelatedError] = useState<string | null>(null);
  const [isPreviewRelated, setIsPreviewRelated] = useState(false);
  const [retryToken, setRetryToken] = useState(0);


  useEffect(() => {
    setQuery(decodedArtist);
  }, [decodedArtist]);

  // Search catalogue tracks matching this artist via GET /api/search
  useEffect(() => {
    if (!decodedArtist.trim()) {
      setArtistTracks([]);
      setRelatedSongs([]);
      return;
    }

    const controller = new AbortController();
    setTracksLoading(true);
    setTracksError(null);

    api
      .artistSongs(decodedArtist, 50, controller.signal)
      .then((res) => {
        setArtistTracks(res.results);
        setIsPreviewTracks(Boolean(res.isPreviewData));
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setArtistTracks([]);
        setTracksError(
          err instanceof Error ? err.message : 'Unable to search artist catalogue.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setTracksLoading(false);
      });

    return () => controller.abort();
  }, [api, decodedArtist, retryToken]);

  // Derive recommendations from this artist's catalogued tracks via POST /api/recommend/explore
  useEffect(() => {
    if (artistTracks.length === 0) {
      setRelatedSongs([]);
      return;
    }

    const controller = new AbortController();
    setRelatedLoading(true);
    setRelatedError(null);

    const seedIds = artistTracks.slice(0, 12).map((t) => t.song_id);
    api
      .recommendArtist(decodedArtist, seedIds, 24, controller.signal)
      .then((res) => {
        setRelatedSongs(res.results);
        setIsPreviewRelated(Boolean(res.isPreviewData));
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setRelatedSongs([]);
        setRelatedError(
          err instanceof Error
            ? err.message
            : 'Unable to derive related tracks from artist seeds.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setRelatedLoading(false);
      });

    return () => controller.abort();
  }, [api, artistTracks, decodedArtist]);

  const primaryGenre = artistTracks[0]?.genre;
  const artistGenres = useMemo(() => {
    const unique = new Set(artistTracks.map((t) => t.genre));
    return Array.from(unique);
  }, [artistTracks]);

  const relatedArtists = useMemo(() => {
    const counts = new Map<string, number>();
    for (const song of relatedSongs) {
      counts.set(song.artist, (counts.get(song.artist) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name]) => name);
  }, [relatedSongs]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    navigate(`/discover/artists/${encodeURIComponent(query.trim())}`);
  };

  const environment = resolveArtisticEnvironment(
    decodedArtist
      ? { genre: primaryGenre, songId: `artist:${decodedArtist}`, artist: decodedArtist }
      : undefined,
  );

  return (
    <div className="relative -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 pt-6 pb-8 -mt-6">
      {decodedArtist && (
        <ArtisticCanvas
          environment={environment}
          enabled={snapshot.settings.expressiveEnvironments}
        />
      )}

      <div className="relative z-10 space-y-8">
        {/* Artist Search Header */}
        <div className="space-y-4 max-w-2xl">
          {decodedArtist && (
            <Link
              to="/discover/artists"
              className="inline-flex items-center gap-1.5 text-xs text-[#C8C8C8] hover:text-[#F5F5F5]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Search another artist
            </Link>
          )}

          <div className="space-y-1.5">
            {decodedArtist ? (
              <>
                <p className="text-xs font-medium" style={{ color: environment.accent }}>
                  Artist Discovery
                  {artistGenres.length > 0 ? ` · ${artistGenres.join(' · ')}` : ''}
                </p>
                <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#F5F5F5]">
                  {decodedArtist}
                </h2>
                <p className="text-sm text-[#D0D0D0]/85">
                  Browse catalogued tracks and explore lyrically related songs seeded from this artist’s work.
                </p>
              </>
            ) : (
              <>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F5F5F5]">
                  Artist Discovery
                </h2>
                <p className="text-sm text-[#A7A7A7]">
                  Search for any artist in the LyricLens catalogue to browse their indexed songs and uncover related artists by lyrical affinity.
                </p>
              </>
            )}
          </div>

          <form onSubmit={handleSubmit} className="relative flex items-center">
            <Search className="w-4 h-4 text-[#8A8A8A] absolute left-4 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search artist name (e.g., Pink Floyd, Nick Drake, Kendrick Lamar)…"
              aria-label="Search artist name"
              className="w-full rounded-full bg-black/55 backdrop-blur-md border border-white/15 focus:border-[#1DB954] pl-11 pr-28 py-2.5 text-sm text-[#F5F5F5] placeholder:text-[#8E8E8E] focus:outline-none"
            />
            <button
              type="submit"
              className="absolute right-1.5 px-4 py-1.5 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-xs font-semibold text-[#080808] cursor-pointer"
            >
              Explore
            </button>
          </form>
        </div>

        {/* Artist Catalogue Tracks & Derived Recommendations */}
        {decodedArtist && (
          <>
            <section className="space-y-4">
              <h3 className="text-lg font-bold text-[#F5F5F5]">
                Catalogue tracks for {decodedArtist}
              </h3>
              <RecommendationList
                items={artistTracks}
                loading={tracksLoading}
                error={tracksError}
                isPreviewData={isPreviewTracks}
                onRetry={() => setRetryToken((t) => t + 1)}
                emptyTitle={`No tracks found for “${decodedArtist}”`}
                emptyDescription="Try a different spelling or search the full catalogue on the Search page."
              />
            </section>

            {relatedArtists.length > 0 && (
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-[#F5F5F5]">
                  Related artists appearing in discovery results
                </h3>
                <div className="flex flex-wrap gap-2">
                  {relatedArtists.map((name) => (
                    <Link
                      key={name}
                      to={`/discover/artists/${encodeURIComponent(name)}`}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#1A1A1A] hover:bg-[#242424] border border-white/[0.06] text-xs font-medium text-[#E5E5E5] transition-colors"
                    >
                      <User className="w-3.5 h-3.5 text-[#1DB954]" />
                      {name}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {artistTracks.length > 0 && (
              <section className="space-y-4">
                <div className="space-y-0.5">
                  <h3 className="text-lg font-bold text-[#F5F5F5] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#1DB954]" />
                    Songs with related lyrical character
                  </h3>
                  <p className="text-xs text-[#A7A7A7]">
                    Explore related songs using the selected artist's musical and lyrical representations.
                  </p>
                </div>
                <RecommendationList
                  items={relatedSongs}
                  loading={relatedLoading}
                  error={relatedError}
                  isPreviewData={isPreviewRelated}
                  contextLabel={`Related to ${decodedArtist}`}
                />
              </section>
            )}
          </>
        )}


      </div>
    </div>
  );
}
