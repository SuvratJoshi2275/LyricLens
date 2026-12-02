import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, FolderPlus, Plus, X } from 'lucide-react';
import { useAppContext } from '../../hooks/useAppContext';
import { SongArtwork } from '../artwork/SongArtwork';

export function CollectionModal() {
  const {
    collectionModalSong,
    closeCollectionModal,
    snapshot,
    createCollection,
    addSongToCollection,
    removeSongFromCollection,
  } = useAppContext();

  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !collectionModalSong) return;
    createCollection(newName, newDesc, collectionModalSong);
    setNewName('');
    setNewDesc('');
    closeCollectionModal();
  };

  return (
    <AnimatePresence>
      {collectionModalSong && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={closeCollectionModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="collection-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl bg-[#181818] border border-white/10 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
              <h2
                id="collection-modal-title"
                className="text-base font-semibold text-[#F5F5F5]"
              >
                Save to Collection
              </h2>
              <button
                type="button"
                onClick={closeCollectionModal}
                className="p-1.5 rounded-md text-[#A7A7A7] hover:text-[#F5F5F5] hover:bg-white/[0.08] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* Selected Song Summary */}
              <div className="flex items-center gap-3">
                <SongArtwork song={collectionModalSong} size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#F5F5F5] truncate">
                    {collectionModalSong.title}
                  </p>
                  <p className="text-xs text-[#A7A7A7] truncate">
                    {collectionModalSong.artist} · {collectionModalSong.genre}
                  </p>
                </div>
              </div>

              {/* Existing Collections */}
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {snapshot.collections.length === 0 ? (
                  <p className="text-xs text-[#8A8A8A] py-2">
                    No collections yet. Create your first collection below.
                  </p>
                ) : (
                  snapshot.collections.map((col) => {
                    const included = col.songs.some(
                      (s) => s.song_id === collectionModalSong.song_id,
                    );
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() =>
                          included
                            ? removeSongFromCollection(col.id, collectionModalSong.song_id)
                            : addSongToCollection(col.id, collectionModalSong)
                        }
                        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-md bg-[#222222] hover:bg-[#2A2A2A] transition-colors text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#F5F5F5] truncate">
                            {col.name}
                          </p>
                          <p className="text-xs text-[#A7A7A7] tabular-nums">
                            {col.songs.length}{' '}
                            {col.songs.length === 1 ? 'song' : 'songs'}
                          </p>
                        </div>
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                            included
                              ? 'bg-[#1DB954] text-[#080808]'
                              : 'border border-white/20 text-[#A7A7A7]'
                          }`}
                        >
                          {included ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Plus className="w-3.5 h-3.5" />
                          )}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Create New Collection */}
              <form onSubmit={handleCreate} className="pt-4 border-t border-white/[0.08] space-y-3">
                <p className="text-xs font-medium text-[#A7A7A7] flex items-center gap-1.5">
                  <FolderPlus className="w-3.5 h-3.5 text-[#1DB954]" />
                  New collection
                </p>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Collection name (e.g., Late-Night Cross-Genre)"
                  maxLength={60}
                  className="w-full rounded-md bg-[#121212] border border-white/10 px-3 py-2 text-sm text-[#F5F5F5] placeholder:text-[#737373] focus:outline-none focus:border-[#1DB954]"
                />
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Optional note or mood"
                  maxLength={120}
                  className="w-full rounded-md bg-[#121212] border border-white/10 px-3 py-2 text-xs text-[#F5F5F5] placeholder:text-[#737373] focus:outline-none focus:border-[#1DB954]"
                />
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={closeCollectionModal}
                    className="px-3.5 py-2 rounded-md text-xs font-medium text-[#A7A7A7] hover:text-[#F5F5F5] cursor-pointer"
                  >
                    Done
                  </button>
                  <button
                    type="submit"
                    disabled={!newName.trim()}
                    className="px-4 py-2 rounded-md bg-[#1DB954] hover:bg-[#1ed760] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-[#080808] transition-colors cursor-pointer"
                  >
                    Create & Save
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
