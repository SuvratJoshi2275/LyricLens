import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  FileText,
  Music2,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import type { BackendConnectionState, RecommendationItem, Song } from '../../types/api';
import { SongCard } from '../../components/music/SongCard';

interface HomeOverviewTabProps {
  seedSongs: Song[];
  favoriteGenres: string[];
  seedPicks: RecommendationItem[];
  loadingSeeds: boolean;
  recentSongs: Song[];
  savedSongs: Song[];
  previewStarters: Song[];
  connectionState: BackendConnectionState;
}

const CORE_SHORTCUTS = [
  {
    title: 'Song Discovery',
    description: 'Search tracks & find lyrical counterparts',
    to: '/search?mode=songs',
    icon: Music2,
  },
  {
    title: 'Artist Discovery',
    description: 'Browse artist catalogues & related voices',
    to: '/discover/artists',
    icon: User,
  },
  {
    title: 'Lyrics & Meaning',
    description: 'Describe a story, image, or feeling',
    to: '/discover/lyrics',
    icon: FileText,
  },
];

export function HomeOverviewTab({
  seedSongs,
  favoriteGenres,
  seedPicks,
  loadingSeeds,
  recentSongs,
  savedSongs,
  previewStarters,
  connectionState,
}: HomeOverviewTabProps) {
  return (
    <div className="space-y-6">
      {/* Compact Beyond Genres Signature Feature */}
      <section className="relative overflow-hidden rounded-xl bg-[#161616] border border-white/[0.08] px-5 py-4 sm:px-6 sm:py-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              'radial-gradient(ellipse 55% 95% at 90% 40%, rgba(29, 185, 84, 0.16), transparent 68%)',
          }}
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <p className="text-xs font-medium text-[#1DB954]">Beyond Genres</p>
            <h2 className="font-editorial text-xl sm:text-2xl font-medium text-[#F5F5F5] leading-snug">
              Follow a song’s meaning across musical boundaries
            </h2>
            <p className="text-xs sm:text-sm text-[#A7A7A7] leading-relaxed">
              Start from any track to uncover counterparts in different genres sharing lyrical perspective and emotional depth.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/beyond-genres"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-xs sm:text-sm font-semibold text-[#080808] transition-colors whitespace-nowrap"
            >
              <Compass className="w-4 h-4" />
              Explore Beyond Genres
            </Link>
            <Link
              to="/discover/lyrics"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#242424] hover:bg-[#2F2F2F] text-xs sm:text-sm font-medium text-[#F5F5F5] transition-colors whitespace-nowrap"
            >
              Search by Lyrics
            </Link>
          </div>
        </div>
      </section>

      {/* Focused Song, Artist, and Lyrics Shortcuts */}
      <section aria-label="Discovery shortcuts" className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {CORE_SHORTCUTS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="group flex items-center gap-3 rounded-lg bg-[#181818] hover:bg-[#222222] border border-white/[0.05] px-4 py-3 transition-colors"
            >
              <div className="w-9 h-9 rounded-md bg-[#121212] group-hover:bg-[#1DB954]/15 flex items-center justify-center shrink-0 transition-colors">
                <Icon className="w-4 h-4 text-[#1DB954]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#F5F5F5] truncate">
                  {item.title}
                </p>
                <p className="text-xs text-[#A7A7A7] truncate mt-0.5">
                  {item.description}
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#666666] group-hover:text-[#F5F5F5] group-hover:translate-x-0.5 transition-all shrink-0" />
            </Link>
          );
        })}
      </section>

      {/* Personalized Discovery & Taste Preferences */}
      {seedSongs.length > 0 ? (
        <section className="space-y-3">
          <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-[#F5F5F5]">Based on your seeds</h2>
              <p className="text-xs text-[#A7A7A7] truncate mt-0.5">
                From {seedSongs.slice(0, 3).map((s) => s.title).join(', ')}
                {seedSongs.length > 3 ? ` + ${seedSongs.length - 3} more` : ''}
              </p>
            </div>
            <Link
              to="/discover/personalized"
              className="text-xs font-medium text-[#A7A7A7] hover:text-[#F5F5F5] whitespace-nowrap shrink-0"
            >
              Manage seeds
            </Link>
          </div>
          {loadingSeeds ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-lg bg-[#161616] p-3 space-y-2.5 animate-pulse"
                >
                  <div className="aspect-square rounded bg-white/[0.06]" />
                  <div className="h-3.5 w-3/4 rounded bg-white/[0.06]" />
                  <div className="h-3 w-1/2 rounded bg-white/[0.04]" />
                </div>
              ))}
            </div>
          ) : seedPicks.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
              {seedPicks.slice(0, 5).map((song) => (
                <SongCard key={song.song_id} song={song} />
              ))}
            </div>
          ) : null}
        </section>
      ) : (
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg bg-[#161616] border border-white/[0.06] px-4 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-md bg-[#121212] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4 text-[#1DB954]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#F5F5F5]">
                Personalize with your taste seeds
              </p>
              <p className="text-xs text-[#A7A7A7] truncate">
                {favoriteGenres.length > 0
                  ? `Preferred genres: ${favoriteGenres.slice(0, 4).join(' · ')} — add seed songs to unlock tailored picks.`
                  : 'Select a few favourite songs to generate seed-based discovery without an account.'}
              </p>
            </div>
          </div>
          <Link
            to="/discover/personalized"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#242424] hover:bg-[#2F2F2F] text-xs font-medium text-[#F5F5F5] transition-colors whitespace-nowrap self-start sm:self-auto shrink-0"
          >
            Choose taste seeds
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </section>
      )}

      {/* Recently Explored (Conditional) */}
      {recentSongs.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-lg font-bold text-[#F5F5F5]">Recently explored</h2>
            <Link
              to="/library/recent"
              className="text-xs font-medium text-[#A7A7A7] hover:text-[#F5F5F5] whitespace-nowrap"
            >
              View all
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {recentSongs.slice(0, 5).map((song) => (
              <SongCard key={song.song_id} song={song} />
            ))}
          </div>
        </section>
      )}

      {/* Saved Discoveries (Conditional) */}
      {savedSongs.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-lg font-bold text-[#F5F5F5]">Saved discoveries</h2>
            <Link
              to="/library/saved"
              className="text-xs font-medium text-[#A7A7A7] hover:text-[#F5F5F5] whitespace-nowrap"
            >
              View all
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {savedSongs.slice(0, 5).map((song) => (
              <SongCard key={song.song_id} song={song} />
            ))}
          </div>
        </section>
      )}

      {/* Explicit Preview Starters (ONLY in opt-in Development Preview Mode) */}
      {connectionState === 'preview' && previewStarters.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#F5F5F5]">
                Sample anchor tracks (Preview Mode)
              </h2>
              <p className="text-xs text-[#A7A7A7] mt-0.5">
                Pick any fixture song to inspect Song Detail, dynamic artistic environments, and Beyond Genres.
              </p>
            </div>
            <Link
              to="/beyond-genres"
              className="text-xs font-medium text-[#1DB954] hover:underline whitespace-nowrap shrink-0"
            >
              Open Beyond Genres
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {previewStarters.map((song) => (
              <SongCard key={song.song_id} song={song} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
