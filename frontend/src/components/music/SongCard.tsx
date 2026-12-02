import { Link } from 'react-router-dom';
import { Compass, Heart, FolderPlus } from 'lucide-react';
import { useAppContext } from '../../hooks/useAppContext';
import type { RecommendationItem, Song } from '../../types/api';
import { buildSongExplanation } from '../../utilities/explanations';
import { SongArtwork } from '../artwork/SongArtwork';

interface SongCardProps {
  song: RecommendationItem;
  anchorSong?: Pick<Song, 'song_id' | 'title' | 'artist' | 'genre'>;
  subtitleNote?: string;
  onSelectAnchor?: (song: Song) => void;
}

export function SongCard({
  song,
  anchorSong,
  subtitleNote,
  onSelectAnchor,
}: SongCardProps) {
  const { isSongLiked, toggleLikeSong, openCollectionModal } = useAppContext();
  const liked = isSongLiked(song.song_id);
  const explanation = anchorSong ? buildSongExplanation(song, anchorSong) : null;

  return (
    <div className="group flex flex-col rounded-lg bg-[#161616] hover:bg-[#1E1E1E] border border-white/[0.05] p-3 transition-colors duration-200">
      <div className="relative mb-3">
        <Link
          to={`/song/${encodeURIComponent(song.song_id)}`}
          state={{ song }}
          className="block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1DB954] rounded-[6px]"
        >
          <SongArtwork
            song={song}
            size="lg"
            className="shadow-md transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </Link>

        {/* Subtle hover quick actions */}
        <div className="absolute bottom-2 right-2 flex items-center gap-1.5 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 focus-within:opacity-100 focus-within:translate-y-0 transition-all duration-200">
          {onSelectAnchor ? (
            <button
              type="button"
              onClick={() => onSelectAnchor(song)}
              className="p-2 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-[#080808] shadow-lg transition-transform active:scale-95 cursor-pointer"
              title="Use as Beyond Genres anchor"
              aria-label={`Use ${song.title} as Beyond Genres anchor`}
            >
              <Compass className="w-4 h-4" />
            </button>
          ) : (
            <Link
              to={`/beyond-genres?song=${encodeURIComponent(song.song_id)}`}
              state={{ anchorSong: song }}
              className="p-2 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-[#080808] shadow-lg transition-transform active:scale-95"
              title="Explore Beyond Genres"
              aria-label={`Explore Beyond Genres for ${song.title}`}
            >
              <Compass className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>

      <div className="flex-1 min-w-0 flex flex-col">
        <Link
          to={`/song/${encodeURIComponent(song.song_id)}`}
          state={{ song }}
          className="text-sm font-semibold text-[#F5F5F5] hover:text-[#1DB954] transition-colors truncate"
        >
          {song.title}
        </Link>
        <Link
          to={`/discover/artists/${encodeURIComponent(song.artist)}`}
          className="text-xs text-[#A7A7A7] hover:text-[#F5F5F5] truncate mt-0.5"
        >
          {song.artist}
        </Link>

        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#8A8A8A]">
          <span className="truncate">
            {song.genre}
            {song.cold_start ? ' · Hidden gem' : ''}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => toggleLikeSong(song)}
              className={`p-1 rounded transition-colors cursor-pointer ${
                liked ? 'text-[#1DB954]' : 'text-[#8A8A8A] hover:text-[#F5F5F5]'
              }`}
              aria-label={liked ? 'Unlike song' : 'Like song'}
            >
              <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => openCollectionModal(song)}
              className="p-1 rounded text-[#8A8A8A] hover:text-[#F5F5F5] transition-colors cursor-pointer"
              aria-label="Add to collection"
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {(subtitleNote || explanation) && (
          <p className="mt-2 pt-2 border-t border-white/[0.06] text-[11px] text-[#A7A7A7] line-clamp-2 leading-relaxed">
            {subtitleNote || explanation?.headline}
          </p>
        )}
      </div>
    </div>
  );
}
