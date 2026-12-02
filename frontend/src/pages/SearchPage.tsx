import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Clock, Search, Trash2, User, X } from 'lucide-react';
import { useAppContext } from '../hooks/useAppContext';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import type { RecommendationItem } from '../types/api';
import type { SearchMode } from '../types/library';
import { GENRE_CATALOGUE } from '../themes/genreCatalogue';
import {
  MOOD_DEFINITIONS,
  NATURAL_LANGUAGE_EXAMPLES,
  THEME_DEFINITIONS,
} from '../themes/moodsAndThemes';
import { GenreArtwork } from '../components/artwork/GenreArtwork';
import { MoodThemeArtwork } from '../components/artwork/MoodThemeArtwork';
import { RecommendationList } from '../components/music/RecommendationList';
import { unitSeed } from '../utilities/hash';

const MODES: Array<{ id: SearchMode; label: string; placeholder: string }> = [
  {
    id: 'songs',
    label: 'Songs',
    placeholder: 'Search by song title or artist (e.g., Brain Damage, Pink Floyd)…',
  },
  {
    id: 'artists',
    label: 'Artists',
    placeholder: 'Find artists in the LyricLens catalogue (e.g., Nick Drake, Kendrick Lamar)…',
  },
  {
    id: 'lyrics',
    label: 'Lyrics',
    placeholder: 'Describe lyrical meaning or a feeling (e.g., songs about existential loneliness)…',
  },
  {
    id: 'genres',
    label: 'Genres',
    placeholder: 'Filter all 16 catalogue genres…',
  },
  {
    id: 'moods',
    label: 'Moods',
    placeholder: 'Filter 12 emotional atmospheres…',
  },
  {
    id: 'themes',
    label: 'Themes',
    placeholder: 'Filter 16 lyrical subjects…',
  },
];

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { api, snapshot, recordSearch, clearSearchHistory } = useAppContext();

  const initialMode = (searchParams.get('mode') as SearchMode) || 'songs';
  const validMode = MODES.some((m) => m.id === initialMode) ? initialMode : 'songs';

  const [mode, setMode] = useState<SearchMode>(validMode);
  const [query, setQuery] = useState<string>(searchParams.get('q') ?? '');
  const debouncedQuery = useDebouncedValue(query, 260);

  const [results, setResults] = useState<RecommendationItem[]>([]);
  const [isPreviewData, setIsPreviewData] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync URL query params when navigated externally
  useEffect(() => {
    const paramQ = searchParams.get('q') ?? '';
    const paramMode = (searchParams.get('mode') as SearchMode) || 'songs';
    if (paramQ !== query) setQuery(paramQ);
    if (MODES.some((m) => m.id === paramMode) && paramMode !== mode) {
      setMode(paramMode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleModeChange = (nextMode: SearchMode) => {
    setMode(nextMode);
    setActiveIndex(-1);
    setError(null);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('mode', nextMode);
    if (query.trim()) nextParams.set('q', query.trim());
    setSearchParams(nextParams, { replace: true });
  };

  // Remote search for Songs, Artists (metadata_search) and Lyrics (semantic_search)
  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (mode === 'genres' || mode === 'moods' || mode === 'themes') {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }

    if (!trimmed) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const requestPromise =
      mode === 'lyrics'
        ? api.semanticSearch({ query: trimmed, limit: 24 }, controller.signal)
        : api.search(trimmed, 30, controller.signal);

    requestPromise
      .then((res) => {
        setResults(res.results);
        setIsPreviewData(Boolean(res.isPreviewData));
        recordSearch(trimmed, mode);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setResults([]);
        setError(err instanceof Error ? err.message : 'Search failed.');
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [api, debouncedQuery, mode, recordSearch]);

  // Grouped artists derived honestly from returned metadata rows
  const groupedArtists = useMemo(() => {
    if (mode !== 'artists') return [];
    const map = new Map<string, { artist: string; genres: Set<string>; count: number }>();
    for (const song of results) {
      const existing = map.get(song.artist);
      if (existing) {
        existing.count += 1;
        existing.genres.add(song.genre);
      } else {
        map.set(song.artist, {
          artist: song.artist,
          genres: new Set([song.genre]),
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [mode, results]);

  const filteredGenres = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GENRE_CATALOGUE;
    return GENRE_CATALOGUE.filter(
      (g) => g.name.toLowerCase().includes(q) || g.tagline.toLowerCase().includes(q),
    );
  }, [query]);

  const filteredMoods = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MOOD_DEFINITIONS;
    return MOOD_DEFINITIONS.filter(
      (m) => m.label.toLowerCase().includes(q) || m.subtitle.toLowerCase().includes(q),
    );
  }, [query]);

  const filteredThemes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return THEME_DEFINITIONS;
    return THEME_DEFINITIONS.filter(
      (t) => t.label.toLowerCase().includes(q) || t.subtitle.toLowerCase().includes(q),
    );
  }, [query]);

  // Keyboard navigation across active suggestions
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setQuery('');
      setActiveIndex(-1);
      return;
    }

    const listLength =
      mode === 'songs' || mode === 'lyrics'
        ? Math.min(results.length, 10)
        : mode === 'artists'
          ? Math.min(groupedArtists.length, 10)
          : mode === 'genres'
            ? filteredGenres.length
            : mode === 'moods'
              ? filteredMoods.length
              : filteredThemes.length;

    if (listLength === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % listLength);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? listLength - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      if ((mode === 'songs' || mode === 'lyrics') && results[activeIndex]) {
        const song = results[activeIndex];
        navigate(`/song/${encodeURIComponent(song.song_id)}`, { state: { song } });
      } else if (mode === 'artists' && groupedArtists[activeIndex]) {
        navigate(
          `/discover/artists/${encodeURIComponent(groupedArtists[activeIndex].artist)}`,
        );
      } else if (mode === 'genres' && filteredGenres[activeIndex]) {
        navigate(`/discover/genres/${filteredGenres[activeIndex].slug}`);
      } else if (mode === 'moods' && filteredMoods[activeIndex]) {
        navigate(`/discover/moods/${filteredMoods[activeIndex].id}`);
      } else if (mode === 'themes' && filteredThemes[activeIndex]) {
        navigate(`/discover/themes/${filteredThemes[activeIndex].id}`);
      }
    }
  };

  const activeModeSpec = MODES.find((m) => m.id === mode) ?? MODES[0];

  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-6 pb-10 max-w-[1360px] mx-auto space-y-6">
      {/* Header & Input */}
      <div className="space-y-4">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F5F5]">
          Search
        </h1>

        {/* Search Input */}
        <div className="relative max-w-3xl">
          <Search className="w-4 h-4 text-[#8A8A8A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            placeholder={activeModeSpec.placeholder}
            aria-label={`Search ${activeModeSpec.label}`}
            autoFocus
            className="w-full rounded-full bg-[#1C1C1C] hover:bg-[#222222] focus:bg-[#242424] border border-white/10 focus:border-[#1DB954] pl-11 pr-11 py-3 text-sm text-[#F5F5F5] placeholder:text-[#7E7E7E] focus:outline-none transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveIndex(-1);
                inputRef.current?.focus();
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-[#A7A7A7] hover:text-[#F5F5F5] hover:bg-white/10 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 6-Mode Segmented Tabs */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
          role="tablist"
          aria-label="Search modes"
        >
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => handleModeChange(m.id)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === m.id
                  ? 'bg-[#F5F5F5] text-[#080808]'
                  : 'bg-[#1C1C1C] text-[#A7A7A7] hover:text-[#F5F5F5] hover:bg-[#252525]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {mode === 'lyrics' && (
          <p className="text-xs text-[#A7A7A7] max-w-2xl">
            Semantic lyrical discovery retrieves songs by meaning, emotional tone, and subject matter rather than exact substring lyric matching.
          </p>
        )}
      </div>

      {/* Natural-Language Prompts & Recent Searches when Query is Empty */}
      {!query.trim() && (mode === 'songs' || mode === 'artists' || mode === 'lyrics') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
          {/* Natural-Language Examples */}
          <div className="rounded-xl bg-[#161616] border border-white/[0.06] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#F5F5F5]">
              Natural-language lyrical discovery
            </h2>
            <p className="text-xs text-[#A7A7A7]">
              Describe what a song is about to explore semantically connected music across genres.
            </p>
            <div className="space-y-1.5 pt-1">
              {NATURAL_LANGUAGE_EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => {
                    setMode('lyrics');
                    setQuery(example);
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-md bg-[#1D1D1D] hover:bg-[#262626] text-left text-xs sm:text-sm text-[#E5E5E5] transition-colors cursor-pointer"
                >
                  <span className="truncate">{example}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#1DB954] shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* Recent Searches */}
          <div className="rounded-xl bg-[#161616] border border-white/[0.06] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#F5F5F5]">Recent searches</h2>
              {snapshot.searchHistory.length > 0 && (
                <button
                  type="button"
                  onClick={clearSearchHistory}
                  className="inline-flex items-center gap-1 text-xs text-[#A7A7A7] hover:text-[#F5F5F5] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  Clear
                </button>
              )}
            </div>
            {snapshot.searchHistory.length === 0 ? (
              <p className="text-xs text-[#8A8A8A] py-4">
                Your recent searches will appear here as you explore songs, artists, and lyrical themes.
              </p>
            ) : (
              <div className="space-y-1">
                {snapshot.searchHistory.slice(0, 8).map((entry) => (
                  <button
                    key={`${entry.mode}:${entry.query}`}
                    type="button"
                    onClick={() => {
                      setMode(entry.mode);
                      setQuery(entry.query);
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-md hover:bg-white/[0.05] text-left transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Clock className="w-3.5 h-3.5 text-[#737373] shrink-0" />
                      <span className="text-sm text-[#E5E5E5] truncate">
                        {entry.query}
                      </span>
                    </span>
                    <span className="text-[11px] text-[#737373] capitalize shrink-0">
                      {entry.mode}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Keyboard Selection Hint when Remote Results Exist */}
      {activeIndex >= 0 && (mode === 'songs' || mode === 'lyrics') && results[activeIndex] && (
        <div className="text-xs text-[#A7A7A7]">
          Selected: <span className="text-[#F5F5F5] font-medium">{results[activeIndex].title}</span>{' '}
          by {results[activeIndex].artist} — press <kbd className="font-mono text-[#1DB954]">Enter</kbd> to open
        </div>
      )}

      {/* Results: Songs & Lyrics */}
      {(mode === 'songs' || mode === 'lyrics') && query.trim() && (
        <RecommendationList
          items={results}
          loading={loading}
          error={error}
          isPreviewData={isPreviewData}
          contextLabel={mode === 'lyrics' ? `Lyrics: ${query.trim()}` : `Search: ${query.trim()}`}
          emptyTitle={`No ${mode === 'lyrics' ? 'semantic lyrical matches' : 'songs'} found`}
          emptyDescription={
            mode === 'lyrics'
              ? 'Try describing the emotion, story, or lyrical subject in a few natural words.'
              : 'Check spelling or try searching by artist name or switching to Lyrics mode.'
          }
        />
      )}

      {/* Results: Artists */}
      {mode === 'artists' && query.trim() && (
        <div className="space-y-4">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-20 rounded-lg bg-[#161616] animate-pulse"
                />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-lg bg-[#181515] border border-white/10 p-6 text-sm text-[#A7A7A7]">
              {error}
            </div>
          ) : groupedArtists.length === 0 ? (
            <div className="rounded-lg bg-[#161616] p-8 text-center text-sm text-[#A7A7A7]">
              No artists matched “{query.trim()}” in the catalogue.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {groupedArtists.map((group, idx) => (
                <Link
                  key={group.artist}
                  to={`/discover/artists/${encodeURIComponent(group.artist)}`}
                  className={`flex items-center justify-between gap-3 rounded-lg bg-[#171717] hover:bg-[#222222] border px-4 py-3.5 transition-colors ${
                    idx === activeIndex ? 'border-[#1DB954]' : 'border-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-[#242424] flex items-center justify-center shrink-0">
                      <User className="w-4 h-4 text-[#A7A7A7]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F5F5F5] truncate">
                        {group.artist}
                      </p>
                      <p className="text-xs text-[#A7A7A7] truncate">
                        {Array.from(group.genres).join(' · ')} ·{' '}
                        <span className="tabular-nums">
                          {group.count} {group.count === 1 ? 'track' : 'tracks'} matched
                        </span>
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#737373] shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Results: Genres */}
      {mode === 'genres' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {filteredGenres.map((genre, idx) => (
            <Link
              key={genre.slug}
              to={`/discover/genres/${genre.slug}`}
              className={`group relative aspect-[16/11] rounded-lg overflow-hidden border ${
                idx === activeIndex ? 'border-[#1DB954]' : 'border-white/[0.08]'
              }`}
            >
              <GenreArtwork genre={genre.name} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-3.5">
                <p className="font-editorial text-lg font-semibold text-[#F5F5F5]">
                  {genre.name}
                </p>
                <p className="text-[11px] text-[#D4D4D4]/85 line-clamp-1">
                  {genre.tagline}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Results: Moods */}
      {mode === 'moods' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {filteredMoods.map((mood, idx) => (
            <Link
              key={mood.id}
              to={`/discover/moods/${mood.id}`}
              className={`group relative aspect-[16/10] rounded-lg overflow-hidden border ${
                idx === activeIndex ? 'border-[#1DB954]' : 'border-white/[0.08]'
              }`}
            >
              <MoodThemeArtwork
                motif={mood.motif}
                palette={mood.palette}
                seed={unitSeed(mood.id)}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-3.5">
                <p className="font-editorial text-lg font-medium text-[#F5F5F5]">
                  {mood.label}
                </p>
                <p className="text-[11px] text-[#D0D0D0]/85 line-clamp-1">
                  {mood.subtitle}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Results: Themes */}
      {mode === 'themes' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {filteredThemes.map((theme, idx) => (
            <Link
              key={theme.id}
              to={`/discover/themes/${theme.id}`}
              className={`group relative aspect-[16/10] rounded-lg overflow-hidden border ${
                idx === activeIndex ? 'border-[#1DB954]' : 'border-white/[0.08]'
              }`}
            >
              <MoodThemeArtwork
                motif={theme.motif}
                palette={theme.palette}
                seed={unitSeed(theme.id)}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-3.5">
                <p className="font-editorial text-lg font-medium text-[#F5F5F5]">
                  {theme.label}
                </p>
                <p className="text-[11px] text-[#D0D0D0]/85 line-clamp-1">
                  {theme.subtitle}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
