import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  Clock,
  Compass,
  FolderPlus,
  Heart,
  Library,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAppContext } from '../hooks/useAppContext';
import { SongArtwork } from '../components/artwork/SongArtwork';
import { TrackRow } from '../components/music/TrackRow';

export type LibrarySection = 'collections' | 'liked' | 'saved' | 'recent' | 'searches';

interface LibraryPageProps {
  initialSection?: LibrarySection;
}

export function LibraryPage({ initialSection = 'collections' }: LibraryPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    snapshot,
    createCollection,
    deleteCollection,
    removeSongFromCollection,
    removeSavedDiscovery,
    clearSearchHistory,
  } = useAppContext();

  const [section, setSection] = useState<LibrarySection>(initialSection);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const activeSection = section;
  const activeCollectionId = searchParams.get('collection');
  const activeCollection = snapshot.collections.find((c) => c.id === activeCollectionId);

  const handleCreateCollection = (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = createCollection(newName, newDescription);
    setNewName('');
    setNewDescription('');
    setCreating(false);
    setSearchParams({ collection: created.id });
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-6 pb-12 max-w-[1360px] mx-auto space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F5F5]">
            Your Library
          </h1>
          <p className="text-xs sm:text-sm text-[#A7A7A7]">
            Saved locally on this browser. Ready to connect to user accounts in a future version.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setSection('collections');
            setCreating(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-xs font-semibold text-[#080808] transition-colors self-start sm:self-auto whitespace-nowrap cursor-pointer"
        >
          <FolderPlus className="w-3.5 h-3.5" />
          New collection
        </button>
      </div>

      {/* Section Tabs */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-3 border-b border-white/[0.08]"
        role="tablist"
        aria-label="Library sections"
      >
        {(
          [
            {
              id: 'collections',
              label: 'Collections',
              to: '/library',
              count: snapshot.collections.length,
              icon: Library,
            },
            {
              id: 'liked',
              label: 'Liked Songs',
              to: '/library/liked',
              count: snapshot.likedSongs.length,
              icon: Heart,
            },
            {
              id: 'saved',
              label: 'Saved Discoveries',
              to: '/library/saved',
              count: snapshot.savedDiscoveries.length,
              icon: Bookmark,
            },
            {
              id: 'recent',
              label: 'Recently Explored',
              to: '/library/recent',
              count: snapshot.recentlyExplored.length,
              icon: Clock,
            },
            {
              id: 'searches',
              label: 'Search History',
              to: '/library',
              count: snapshot.searchHistory.length,
              icon: Search,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSection === tab.id;
          if (tab.id === 'searches' || tab.id === 'collections') {
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setSection(tab.id);
                  if (tab.id === 'collections') setSearchParams({});
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#F5F5F5] text-[#080808]'
                    : 'text-[#A7A7A7] hover:text-[#F5F5F5] hover:bg-white/[0.06]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] opacity-70 tabular-nums">
                  {tab.count}
                </span>
              </button>
            );
          }

          return (
            <Link
              key={tab.id}
              to={tab.to}
              onClick={() => setSection(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#F5F5F5] text-[#080808]'
                  : 'text-[#A7A7A7] hover:text-[#F5F5F5] hover:bg-white/[0.06]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              <span className="font-mono text-[11px] opacity-70 tabular-nums">
                {tab.count}
              </span>
            </Link>
          );
        })}
      </div>

      {/* Inline New Collection Form */}
      {creating && (
        <form
          onSubmit={handleCreateCollection}
          className="rounded-xl bg-[#181818] border border-white/10 p-5 max-w-lg space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F5F5F5]">
              Create a new collection
            </h2>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="p-1 text-[#A7A7A7] hover:text-[#F5F5F5] cursor-pointer"
              aria-label="Cancel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Collection name"
            maxLength={60}
            required
            className="w-full rounded-md bg-[#111111] border border-white/10 px-3 py-2 text-sm text-[#F5F5F5] placeholder:text-[#737373] focus:outline-none focus:border-[#1DB954]"
          />
          <input
            type="text"
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            placeholder="Optional description or lyrical theme"
            maxLength={120}
            className="w-full rounded-md bg-[#111111] border border-white/10 px-3 py-2 text-xs text-[#F5F5F5] placeholder:text-[#737373] focus:outline-none focus:border-[#1DB954]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="px-3 py-1.5 text-xs text-[#A7A7A7] hover:text-[#F5F5F5] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-md bg-[#1DB954] hover:bg-[#1ed760] text-xs font-semibold text-[#080808] cursor-pointer"
            >
              Create
            </button>
          </div>
        </form>
      )}

      {/* Collections View */}
      {activeSection === 'collections' && (
        <div className="space-y-6">
          {activeCollection ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setSearchParams({})}
                    className="text-xs text-[#A7A7A7] hover:text-[#F5F5F5] cursor-pointer"
                  >
                    ← All collections
                  </button>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F5F5F5]">
                    {activeCollection.name}
                  </h2>
                  {activeCollection.description && (
                    <p className="text-sm text-[#A7A7A7]">
                      {activeCollection.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    deleteCollection(activeCollection.id);
                    setSearchParams({});
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#221616] hover:bg-[#2F1B1B] text-xs text-red-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete collection
                </button>
              </div>

              {activeCollection.songs.length === 0 ? (
                <div className="rounded-lg bg-[#161616] border border-white/[0.06] p-8 text-center space-y-2">
                  <p className="text-sm text-[#F5F5F5]">This collection is empty</p>
                  <p className="text-xs text-[#A7A7A7]">
                    Click the folder icon on any song across LyricLens to add it here.
                  </p>
                </div>
              ) : (
                <div className="rounded-lg bg-[#141414] border border-white/[0.06] px-2 py-1">
                  {activeCollection.songs.map((song, idx) => (
                    <div key={song.song_id} className="flex items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <TrackRow song={song} index={idx} />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          removeSongFromCollection(activeCollection.id, song.song_id)
                        }
                        className="p-2 rounded text-[#737373] hover:text-red-300 cursor-pointer shrink-0"
                        title="Remove from collection"
                        aria-label={`Remove ${song.title} from collection`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : snapshot.collections.length === 0 ? (
            <div className="rounded-xl bg-[#161616] border border-white/[0.06] p-10 text-center space-y-3">
              <p className="text-base font-semibold text-[#F5F5F5]">
                No custom collections yet
              </p>
              <p className="text-sm text-[#A7A7A7] max-w-md mx-auto">
                Group cross-genre discoveries by mood, lyrical thread, or listening moment.
              </p>
              <button
                type="button"
                onClick={() => setCreating(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-xs font-semibold text-[#080808] cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                Create your first collection
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {snapshot.collections.map((col) => (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setSearchParams({ collection: col.id })}
                  className="group rounded-xl bg-[#161616] hover:bg-[#1E1E1E] border border-white/[0.06] p-4 text-left transition-colors space-y-3 cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    {col.songs.slice(0, 3).map((s) => (
                      <SongArtwork key={s.song_id} song={s} size="sm" />
                    ))}
                    {col.songs.length === 0 && (
                      <div className="w-11 h-11 rounded bg-[#242424] flex items-center justify-center">
                        <Library className="w-4 h-4 text-[#737373]" />
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-base font-semibold text-[#F5F5F5] group-hover:text-[#1DB954] transition-colors truncate">
                      {col.name}
                    </p>
                    <p className="text-xs text-[#A7A7A7] mt-0.5 tabular-nums">
                      {col.songs.length} {col.songs.length === 1 ? 'song' : 'songs'}
                      {col.description ? ` · ${col.description}` : ''}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Liked Songs View */}
      {activeSection === 'liked' && (
        <div>
          {snapshot.likedSongs.length === 0 ? (
            <EmptyLibraryPrompt
              title="No liked songs yet"
              description="Tap the heart icon on any track you discover to build your local favourites list."
            />
          ) : (
            <div className="rounded-lg bg-[#141414] border border-white/[0.06] px-2 py-1">
              {snapshot.likedSongs.map((song, idx) => (
                <TrackRow key={song.song_id} song={song} index={idx} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Saved Discoveries View */}
      {activeSection === 'saved' && (
        <div>
          {snapshot.savedDiscoveries.length === 0 ? (
            <EmptyLibraryPrompt
              title="No saved discoveries yet"
              description="Bookmark songs from Beyond Genres, Lyrics, Moods, or Themes to preserve how you found them."
            />
          ) : (
            <div className="space-y-2.5">
              {snapshot.savedDiscoveries.map((entry, idx) => (
                <div
                  key={entry.song.song_id}
                  className="rounded-lg bg-[#151515] border border-white/[0.06] px-2 py-1"
                >
                  {(entry.anchorSong || entry.contextLabel) && (
                    <div className="flex items-center justify-between gap-2 px-3 pt-2 text-[11px] text-[#8E8E8E]">
                      <span>
                        {entry.anchorSong
                          ? `Discovered from ${entry.anchorSong.title} (${entry.anchorSong.genre} → ${entry.song.genre})`
                          : entry.contextLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeSavedDiscovery(entry.song.song_id)}
                        className="hover:text-[#F5F5F5] cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                  <TrackRow
                    song={entry.song}
                    index={idx}
                    anchorSong={entry.anchorSong}
                    showGenreBridge={Boolean(entry.anchorSong)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Recently Explored View */}
      {activeSection === 'recent' && (
        <div>
          {snapshot.recentlyExplored.length === 0 ? (
            <EmptyLibraryPrompt
              title="Nothing explored yet"
              description="Songs you open or anchor in Beyond Genres will appear here automatically."
            />
          ) : (
            <div className="rounded-lg bg-[#141414] border border-white/[0.06] px-2 py-1">
              {snapshot.recentlyExplored.map((entry, idx) => (
                <TrackRow key={entry.song.song_id} song={entry.song} index={idx} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Search History View */}
      {activeSection === 'searches' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#F5F5F5]">Recent searches</h2>
            {snapshot.searchHistory.length > 0 && (
              <button
                type="button"
                onClick={clearSearchHistory}
                className="text-xs text-[#A7A7A7] hover:text-[#F5F5F5] cursor-pointer"
              >
                Clear history
              </button>
            )}
          </div>
          {snapshot.searchHistory.length === 0 ? (
            <EmptyLibraryPrompt
              title="No search history"
              description="Your recent song, artist, and natural-language lyrical queries will appear here."
            />
          ) : (
            <div className="rounded-lg bg-[#141414] border border-white/[0.06] divide-y divide-white/[0.06]">
              {snapshot.searchHistory.map((item) => (
                <Link
                  key={`${item.mode}:${item.query}:${item.searchedAt}`}
                  to={`/search?q=${encodeURIComponent(item.query)}&mode=${item.mode}`}
                  className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-white/[0.04] transition-colors"
                >
                  <span className="text-sm text-[#F5F5F5] truncate">{item.query}</span>
                  <span className="text-xs text-[#8A8A8A] capitalize shrink-0">
                    {item.mode}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function EmptyLibraryPrompt({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl bg-[#161616] border border-white/[0.06] p-10 text-center space-y-3">
      <p className="text-base font-semibold text-[#F5F5F5]">{title}</p>
      <p className="text-sm text-[#A7A7A7] max-w-md mx-auto">{description}</p>
      <div className="pt-1 flex items-center justify-center gap-2">
        <Link
          to="/beyond-genres"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-xs font-semibold text-[#080808]"
        >
          <Compass className="w-3.5 h-3.5" />
          Explore Beyond Genres
        </Link>
        <Link
          to="/search"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#242424] hover:bg-[#2F2F2F] text-xs font-medium text-[#F5F5F5]"
        >
          Search catalogue
        </Link>
      </div>
    </div>
  );
}
