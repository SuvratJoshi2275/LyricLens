import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  FolderPlus,
  Heart,
  Sparkles,
} from 'lucide-react';
import { useAppContext } from '../../hooks/useAppContext';
import { spotifyAdapter } from '../../services/spotifyAdapter';
import type { RecommendationItem, Song } from '../../types/api';
import { buildSongExplanation } from '../../utilities/explanations';
import { SongArtwork } from '../artwork/SongArtwork';

interface TrackRowProps {
  song: RecommendationItem;
  index: number;
  anchorSong?: Pick<Song, 'song_id' | 'title' | 'artist' | 'genre'>;
  contextLabel?: string;
  onSelectAnchor?: (song: Song) => void;
  showGenreBridge?: boolean;
}

export function TrackRow({
  song,
  index,
  anchorSong,
  contextLabel,
  onSelectAnchor,
  showGenreBridge = false,
}: TrackRowProps) {
  const [whyOpen, setWhyOpen] = useState(false);
  const {
    isSongLiked,
    isSongSaved,
    toggleLikeSong,
    saveDiscovery,
    removeSavedDiscovery,
    openCollectionModal,
  } = useAppContext();

  const liked = isSongLiked(song.song_id);
  const saved = isSongSaved(song.song_id);
  const explanation = buildSongExplanation(song, anchorSong);
  const spotifyUrl = spotifyAdapter.getExternalTrackUrl(song);
  const isCrossGenre = Boolean(anchorSong && anchorSong.genre !== song.genre);

  return (
    <div className="group border-b border-white/[0.06] last:border-b-0">
      <div className="flex items-center gap-3 sm:gap-4 px-2 sm:px-3 py-2.5 rounded-md hover:bg-white/[0.05] transition-colors">
        {/* Track Index */}
        <span className="w-6 text-right font-mono text-xs text-[#737373] tabular-nums shrink-0 hidden sm:inline-block">
          {index + 1}
        </span>

        {/* Artwork */}
        <Link
          to={`/song/${encodeURIComponent(song.song_id)}`}
          state={{ song }}
          className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1DB954] rounded-[4px]"
        >
          <SongArtwork song={song} size="sm" />
        </Link>

        {/* Song Title & Artist */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              to={`/song/${encodeURIComponent(song.song_id)}`}
              state={{ song }}
              className="text-sm font-medium text-[#F5F5F5] hover:text-[#1DB954] transition-colors truncate"
            >
              {song.title}
            </Link>
          </div>
          <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-xs text-[#A7A7A7] mt-0.5">
            <Link
              to={`/discover/artists/${encodeURIComponent(song.artist)}`}
              className="hover:text-[#F5F5F5] hover:underline truncate max-w-[200px] sm:max-w-[280px]"
            >
              {song.artist}
            </Link>
            <span aria-hidden="true">·</span>
            <Link
              to={`/discover/genres/${encodeURIComponent(song.genre.toLowerCase().replace(/&/g, 'and').replace(/\s+/g, '-'))}`}
              className="hover:text-[#F5F5F5] transition-colors whitespace-nowrap"
            >
              {showGenreBridge && isCrossGenre && anchorSong
                ? `${anchorSong.genre} → ${song.genre}`
                : song.genre}
            </Link>
            {song.cold_start && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#8E8E8E] whitespace-nowrap">Hidden gem</span>
              </>
            )}
          </div>
        </div>

        {/* Concise Evidence Summary (Desktop) */}
        {explanation && (
          <button
            type="button"
            onClick={() => setWhyOpen((open) => !open)}
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs text-[#A7A7A7] hover:text-[#F5F5F5] hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-expanded={whyOpen}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#1DB954]" />
            <span>Why this song?</span>
            {whyOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        )}

        {/* Row Actions */}
        <div className="flex items-center gap-1 shrink-0">
          {explanation && (
            <button
              type="button"
              onClick={() => setWhyOpen((open) => !open)}
              className="lg:hidden p-2 rounded-md text-[#A7A7A7] hover:text-[#F5F5F5] hover:bg-white/[0.08] transition-colors cursor-pointer"
              title="Why this song?"
              aria-label="Why this song?"
              aria-expanded={whyOpen}
            >
              <Sparkles className="w-4 h-4 text-[#1DB954]" />
            </button>
          )}

          {onSelectAnchor ? (
            <button
              type="button"
              onClick={() => onSelectAnchor(song)}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#A7A7A7] hover:text-[#F5F5F5] hover:bg-white/[0.08] transition-colors whitespace-nowrap cursor-pointer"
              title="Explore cross-genre bridges from this song"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Bridge</span>
            </button>
          ) : (
            <Link
              to={`/beyond-genres?song=${encodeURIComponent(song.song_id)}`}
              state={{ anchorSong: song }}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#A7A7A7] hover:text-[#F5F5F5] hover:bg-white/[0.08] transition-colors whitespace-nowrap"
              title="Explore Beyond Genres from this song"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Beyond Genres</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => toggleLikeSong(song)}
            className={`p-2 rounded-md transition-colors cursor-pointer ${
              liked
                ? 'text-[#1DB954] hover:bg-[#1DB954]/10'
                : 'text-[#A7A7A7] hover:text-[#F5F5F5] hover:bg-white/[0.08]'
            }`}
            title={liked ? 'Remove from Liked Songs' : 'Add to Liked Songs'}
            aria-label={liked ? 'Remove from Liked Songs' : 'Add to Liked Songs'}
          >
            <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() =>
              saved
                ? removeSavedDiscovery(song.song_id)
                : saveDiscovery(song, { anchorSong, contextLabel })
            }
            className={`p-2 rounded-md transition-colors cursor-pointer ${
              saved
                ? 'text-[#F5F5F5] hover:bg-white/[0.08]'
                : 'text-[#A7A7A7] hover:text-[#F5F5F5] hover:bg-white/[0.08]'
            }`}
            title={saved ? 'Remove from Saved Discoveries' : 'Save discovery'}
            aria-label={saved ? 'Remove from Saved Discoveries' : 'Save discovery'}
          >
            <Bookmark className={`w-4 h-4 ${saved ? 'fill-current text-[#1DB954]' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => openCollectionModal(song)}
            className="hidden md:inline-flex p-2 rounded-md text-[#A7A7A7] hover:text-[#F5F5F5] hover:bg-white/[0.08] transition-colors cursor-pointer"
            title="Add to collection"
            aria-label="Add to collection"
          >
            <FolderPlus className="w-4 h-4" />
          </button>

          {spotifyUrl && (
            <a
              href={spotifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden xl:inline-flex p-2 rounded-md text-[#A7A7A7] hover:text-[#1DB954] hover:bg-white/[0.08] transition-colors"
              title="Open in Spotify"
              aria-label={`Open ${song.title} in Spotify`}
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>

      {/* Expandable Plain-Language Explanation */}
      {whyOpen && explanation && (
        <div className="mx-2 sm:mx-12 mb-3 mt-1 rounded-md bg-[#181818] border border-white/[0.08] px-4 py-3 text-xs space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium text-[#F5F5F5]">{explanation.headline}</p>
            <p className="text-[#A7A7A7]">{explanation.evidenceTags.join(' · ')}</p>
          </div>
          <ul className="space-y-1 text-[#C4C4C4] leading-relaxed">
            {explanation.reasons.map((reason, idx) => (
              <li key={idx}>• {reason}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
