import { useMemo, useState } from 'react';
import { LayoutGrid, List, RefreshCw } from 'lucide-react';
import type { RecommendationItem, Song } from '../../types/api';
import { SongCard } from './SongCard';
import { TrackRow } from './TrackRow';

type SortOption = 'recommended' | 'title' | 'artist' | 'genre';
type ViewMode = 'list' | 'grid';

interface RecommendationListProps {
  items: RecommendationItem[];
  loading: boolean;
  error: string | null;
  onRetry?: () => void;
  anchorSong?: Pick<Song, 'song_id' | 'title' | 'artist' | 'genre'>;
  contextLabel?: string;
  onSelectAnchor?: (song: Song) => void;
  showGenreBridge?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  defaultView?: ViewMode;
  isPreviewData?: boolean;
}

export function RecommendationList({
  items,
  loading,
  error,
  onRetry,
  anchorSong,
  contextLabel,
  onSelectAnchor,
  showGenreBridge = false,
  emptyTitle = 'No matching songs found',
  emptyDescription = 'Try another query, adjust your genre filter, or select a different anchor song.',
  defaultView = 'list',
  isPreviewData = false,
}: RecommendationListProps) {
  const [viewMode, setViewMode] = useState<ViewMode>(defaultView);
  const [selectedGenre, setSelectedGenre] = useState<string>('all');
  const [coldStartOnly, setColdStartOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>('recommended');

  const availableGenres = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      counts.set(item.genre, (counts.get(item.genre) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [items]);

  const hasColdStartItems = useMemo(
    () => items.some((item) => item.cold_start),
    [items],
  );

  const filteredItems = useMemo(() => {
    let next = items;
    if (selectedGenre !== 'all') {
      next = next.filter((item) => item.genre === selectedGenre);
    }
    if (coldStartOnly) {
      next = next.filter((item) => item.cold_start);
    }
    if (sortBy === 'recommended') return next;
    return [...next].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'artist') return a.artist.localeCompare(b.artist);
      return a.genre.localeCompare(b.genre);
    });
  }, [items, selectedGenre, coldStartOnly, sortBy]);

  if (loading) {
    return (
      <div className="space-y-2.5" aria-busy="true" aria-label="Loading recommendations">
        {Array.from({ length: 7 }).map((_, idx) => (
          <div
            key={idx}
            className="flex items-center gap-4 px-3 py-2.5 rounded-md bg-white/[0.03] animate-pulse"
          >
            <div className="w-11 h-11 rounded-[4px] bg-white/[0.07] shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-44 max-w-[60%] rounded bg-white/[0.08]" />
              <div className="h-3 w-32 max-w-[40%] rounded bg-white/[0.05]" />
            </div>
            <div className="hidden sm:block h-7 w-24 rounded bg-white/[0.05]" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg bg-[#181515] border border-white/10 p-6 text-center space-y-3">
        <p className="text-sm font-medium text-[#F5F5F5]">Could not load recommendations</p>
        <p className="text-xs sm:text-sm text-[#A7A7A7] max-w-lg mx-auto leading-relaxed">
          {error}
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#242424] hover:bg-[#2F2F2F] text-xs font-medium text-[#F5F5F5] transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Try again
          </button>
        )}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-lg bg-[#151515] border border-white/[0.07] p-8 text-center space-y-2">
        <p className="text-sm font-medium text-[#F5F5F5]">{emptyTitle}</p>
        <p className="text-xs sm:text-sm text-[#A7A7A7] max-w-md mx-auto leading-relaxed">
          {emptyDescription}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar: Genre Filter + Sort + View Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {availableGenres.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setSelectedGenre('all')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedGenre === 'all'
                    ? 'bg-[#F5F5F5] text-[#080808]'
                    : 'bg-[#1D1D1D] text-[#A7A7A7] hover:text-[#F5F5F5] hover:bg-[#262626]'
                }`}
              >
                All genres ({items.length})
              </button>
              {availableGenres.map(([genre, count]) => (
                <button
                  key={genre}
                  type="button"
                  onClick={() => setSelectedGenre(genre)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedGenre === genre
                      ? 'bg-[#F5F5F5] text-[#080808]'
                      : 'bg-[#1D1D1D] text-[#A7A7A7] hover:text-[#F5F5F5] hover:bg-[#262626]'
                  }`}
                >
                  {genre} ({count})
                </button>
              ))}
            </>
          )}
          {availableGenres.length <= 1 && (
            <p className="text-xs text-[#A7A7A7] tabular-nums">
              {filteredItems.length} {filteredItems.length === 1 ? 'song' : 'songs'}
              {isPreviewData ? ' · Preview fixtures' : ''}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {hasColdStartItems && (
            <button
              type="button"
              onClick={() => setColdStartOnly((v) => !v)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                coldStartOnly
                  ? 'bg-[#1DB954] text-[#080808]'
                  : 'bg-[#1D1D1D] text-[#A7A7A7] hover:text-[#F5F5F5]'
              }`}
            >
              Hidden gems only
            </button>
          )}

          <label className="sr-only" htmlFor="sort-recommendations">
            Sort results
          </label>
          <select
            id="sort-recommendations"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="rounded-md bg-[#1D1D1D] border border-white/10 px-2.5 py-1.5 text-xs text-[#E5E5E5] focus:outline-none focus:border-[#1DB954] cursor-pointer"
          >
            <option value="recommended">Recommended order</option>
            <option value="title">Title (A–Z)</option>
            <option value="artist">Artist (A–Z)</option>
            <option value="genre">Genre (A–Z)</option>
          </select>

          <div
            className="inline-flex items-center p-0.5 rounded-md bg-[#1D1D1D] border border-white/8"
            role="group"
            aria-label="View layout"
          >
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#2C2C2C] text-[#F5F5F5]'
                  : 'text-[#8A8A8A] hover:text-[#F5F5F5]'
              }`}
              title="Compact track list"
              aria-label="Compact track list"
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#2C2C2C] text-[#F5F5F5]'
                  : 'text-[#8A8A8A] hover:text-[#F5F5F5]'
              }`}
              title="Song cards"
              aria-label="Song cards"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="rounded-lg bg-[#161616] p-6 text-center space-y-2">
          <p className="text-sm text-[#F5F5F5]">No tracks match the active filter</p>
          <button
            type="button"
            onClick={() => {
              setSelectedGenre('all');
              setColdStartOnly(false);
            }}
            className="text-xs text-[#1DB954] hover:underline cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : viewMode === 'list' ? (
        <div className="rounded-lg bg-[#121212]/70 border border-white/[0.06] px-1 sm:px-2 py-1">
          {filteredItems.map((song, idx) => (
            <TrackRow
              key={song.song_id}
              song={song}
              index={idx}
              anchorSong={anchorSong}
              contextLabel={contextLabel}
              onSelectAnchor={onSelectAnchor}
              showGenreBridge={showGenreBridge}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredItems.map((song) => (
            <SongCard
              key={song.song_id}
              song={song}
              anchorSong={anchorSong}
              onSelectAnchor={onSelectAnchor}
            />
          ))}
        </div>
      )}
    </div>
  );
}
