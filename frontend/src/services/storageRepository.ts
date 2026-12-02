import type {
  AppSettings,
  LibrarySnapshot,
  RecentExploration,
  SavedDiscovery,
  SearchHistoryEntry,
  UserCollection,
  UserPreferences,
} from '../types/library';
import type { Song } from '../types/api';

const STORAGE_KEY = 'lyriclens.library.v1';

export const DEFAULT_API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ||
  'http://127.0.0.1:8000';

export function createDefaultSnapshot(): LibrarySnapshot {
  return {
    likedSongs: [],
    savedDiscoveries: [],
    collections: [],
    recentlyExplored: [],
    searchHistory: [],
    preferences: {
      seedSongs: [],
      favoriteGenres: [],
      favoriteArtists: [],
      onboardingCompleted: false,
    },
    settings: {
      apiBaseUrl: DEFAULT_API_BASE_URL,
      previewMode: false,
      expressiveEnvironments: true,
      reducedMotionOverride: false,
    },
  };
}

/**
 * StorageRepository abstraction so browser localStorage can be replaced
 * cleanly by an authenticated backend database in a future milestone.
 */
export interface StorageRepository {
  load(): Promise<LibrarySnapshot>;
  save(snapshot: LibrarySnapshot): Promise<void>;
  clear(): Promise<void>;
}

class LocalStorageRepository implements StorageRepository {
  async load(): Promise<LibrarySnapshot> {
    const defaults = createDefaultSnapshot();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw) as Partial<LibrarySnapshot>;
      return {
        likedSongs: Array.isArray(parsed.likedSongs) ? parsed.likedSongs : [],
        savedDiscoveries: Array.isArray(parsed.savedDiscoveries)
          ? parsed.savedDiscoveries
          : [],
        collections: Array.isArray(parsed.collections) ? parsed.collections : [],
        recentlyExplored: Array.isArray(parsed.recentlyExplored)
          ? parsed.recentlyExplored
          : [],
        searchHistory: Array.isArray(parsed.searchHistory) ? parsed.searchHistory : [],
        preferences: {
          ...defaults.preferences,
          ...(parsed.preferences ?? {}),
        },
        settings: {
          ...defaults.settings,
          ...(parsed.settings ?? {}),
          apiBaseUrl: parsed.settings?.apiBaseUrl?.trim() || DEFAULT_API_BASE_URL,
        },
      };
    } catch {
      return defaults;
    }
  }

  async save(snapshot: LibrarySnapshot): Promise<void> {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  async clear(): Promise<void> {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage removal errors gracefully
    }
  }
}

export const storageRepository: StorageRepository = new LocalStorageRepository();

export function dedupeBySongId<T extends { song_id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.song_id)) return false;
    seen.add(item.song_id);
    return true;
  });
}

export type {
  AppSettings,
  LibrarySnapshot,
  RecentExploration,
  SavedDiscovery,
  SearchHistoryEntry,
  Song,
  UserCollection,
  UserPreferences,
};
