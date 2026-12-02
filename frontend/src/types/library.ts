import type { Song } from './api';

export interface SavedDiscovery {
  song: Song;
  savedAt: string;
  anchorSong?: Pick<Song, 'song_id' | 'title' | 'artist' | 'genre'>;
  contextLabel?: string;
}

export interface UserCollection {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  songs: Song[];
}

export interface RecentExploration {
  song: Song;
  exploredAt: string;
}

export interface SearchHistoryEntry {
  query: string;
  mode: SearchMode;
  searchedAt: string;
}

export type SearchMode = 'songs' | 'artists' | 'genres' | 'lyrics' | 'moods' | 'themes';

export interface UserPreferences {
  seedSongs: Song[];
  favoriteGenres: string[];
  favoriteArtists: string[];
  onboardingCompleted: boolean;
}

export interface AppSettings {
  apiBaseUrl: string;
  previewMode: boolean;
  expressiveEnvironments: boolean;
  reducedMotionOverride: boolean;
}

export interface LibrarySnapshot {
  likedSongs: Song[];
  savedDiscoveries: SavedDiscovery[];
  collections: UserCollection[];
  recentlyExplored: RecentExploration[];
  searchHistory: SearchHistoryEntry[];
  preferences: UserPreferences;
  settings: AppSettings;
}
