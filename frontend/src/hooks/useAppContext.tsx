import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { LyricLensApiClient } from '../services/apiClient';
import {
  createDefaultSnapshot,
  dedupeBySongId,
  storageRepository,
} from '../services/storageRepository';
import type {
  BackendConnectionState,
  CatalogueInfo,
  HealthStatus,
  Song,
} from '../types/api';
import type {
  AppSettings,
  LibrarySnapshot,
  SavedDiscovery,
  SearchMode,
  UserCollection,
  UserPreferences,
} from '../types/library';

export interface ToastItem {
  id: string;
  message: string;
}

interface AppContextValue {
  api: LyricLensApiClient;
  connectionState: BackendConnectionState;
  health: HealthStatus | null;
  catalogue: CatalogueInfo | null;
  connectionError: string | null;
  checkConnection: () => Promise<void>;
  snapshot: LibrarySnapshot;
  isHydrated: boolean;
  isSongLiked: (songId: string) => boolean;
  isSongSaved: (songId: string) => boolean;
  toggleLikeSong: (song: Song) => void;
  saveDiscovery: (
    song: Song,
    context?: {
      anchorSong?: Pick<Song, 'song_id' | 'title' | 'artist' | 'genre'>;
      contextLabel?: string;
    },
  ) => void;
  removeSavedDiscovery: (songId: string) => void;
  createCollection: (name: string, description?: string, initialSong?: Song) => UserCollection;
  deleteCollection: (collectionId: string) => void;
  addSongToCollection: (collectionId: string, song: Song) => void;
  removeSongFromCollection: (collectionId: string, songId: string) => void;
  recordExploration: (song: Song) => void;
  recordSearch: (query: string, mode: SearchMode) => void;
  clearSearchHistory: () => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  toggleSeedSong: (song: Song) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetLocalData: () => Promise<void>;
  collectionModalSong: Song | null;
  openCollectionModal: (song: Song) => void;
  closeCollectionModal: () => void;
  toasts: ToastItem[];
  showToast: (message: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<LibrarySnapshot>(() => createDefaultSnapshot());
  const [isHydrated, setIsHydrated] = useState(false);
  const [connectionState, setConnectionState] =
    useState<BackendConnectionState>('checking');
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [catalogue, setCatalogue] = useState<CatalogueInfo | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [collectionModalSong, setCollectionModalSong] = useState<Song | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const apiRef = useRef(
    new LyricLensApiClient({
      baseUrl: snapshot.settings.apiBaseUrl,
      previewMode: snapshot.settings.previewMode,
    }),
  );

  // Hydrate persisted library & settings on mount
  useEffect(() => {
    let active = true;
    storageRepository.load().then((loaded) => {
      if (!active) return;
      apiRef.current.configure({
        baseUrl: loaded.settings.apiBaseUrl,
        previewMode: loaded.settings.previewMode,
      });
      setSnapshot(loaded);
      setIsHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist snapshot updates after initial hydration
  useEffect(() => {
    if (!isHydrated) return;
    void storageRepository.save(snapshot);
  }, [snapshot, isHydrated]);

  // Keep API client synchronized with settings
  useEffect(() => {
    apiRef.current.configure({
      baseUrl: snapshot.settings.apiBaseUrl,
      previewMode: snapshot.settings.previewMode,
    });
  }, [snapshot.settings.apiBaseUrl, snapshot.settings.previewMode]);

  const showToast = useCallback((message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3000);
  }, []);

  const checkConnection = useCallback(async () => {
    const client = apiRef.current;
    if (client.isPreviewMode()) {
      const [h, c] = await Promise.all([client.getHealth(), client.getCatalogue()]);
      setHealth(h);
      setCatalogue(c);
      setConnectionError(null);
      setConnectionState('preview');
      return;
    }

    setConnectionState('checking');
    setConnectionError(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 5000);

    try {
      const [h, c] = await Promise.all([
        client.getHealth(controller.signal),
        client.getCatalogue(controller.signal),
      ]);
      setHealth(h);
      setCatalogue(c);
      setConnectionState('connected');
    } catch (err) {
      setHealth(null);
      setCatalogue(null);
      setConnectionState('unreachable');
      setConnectionError(
        err instanceof Error
          ? err.message
          : 'Could not reach the local LyricLens backend.',
      );
    } finally {
      window.clearTimeout(timeoutId);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    void checkConnection();
  }, [
    isHydrated,
    snapshot.settings.apiBaseUrl,
    snapshot.settings.previewMode,
    checkConnection,
  ]);

  const likedIds = useMemo(
    () => new Set(snapshot.likedSongs.map((s) => s.song_id)),
    [snapshot.likedSongs],
  );
  const savedIds = useMemo(
    () => new Set(snapshot.savedDiscoveries.map((d) => d.song.song_id)),
    [snapshot.savedDiscoveries],
  );

  const isSongLiked = useCallback(
    (songId: string) => likedIds.has(songId),
    [likedIds],
  );
  const isSongSaved = useCallback(
    (songId: string) => savedIds.has(songId),
    [savedIds],
  );

  const toggleLikeSong = useCallback(
    (song: Song) => {
      setSnapshot((prev) => {
        const exists = prev.likedSongs.some((s) => s.song_id === song.song_id);
        const likedSongs = exists
          ? prev.likedSongs.filter((s) => s.song_id !== song.song_id)
          : [song, ...prev.likedSongs];
        return { ...prev, likedSongs };
      });
      showToast(
        likedIds.has(song.song_id)
          ? `Removed "${song.title}" from Liked Songs`
          : `Added "${song.title}" to Liked Songs`,
      );
    },
    [likedIds, showToast],
  );

  const saveDiscovery = useCallback(
    (
      song: Song,
      context?: {
        anchorSong?: Pick<Song, 'song_id' | 'title' | 'artist' | 'genre'>;
        contextLabel?: string;
      },
    ) => {
      setSnapshot((prev) => {
        const filtered = prev.savedDiscoveries.filter(
          (entry) => entry.song.song_id !== song.song_id,
        );
        const nextEntry: SavedDiscovery = {
          song,
          savedAt: new Date().toISOString(),
          anchorSong: context?.anchorSong,
          contextLabel: context?.contextLabel,
        };
        return { ...prev, savedDiscoveries: [nextEntry, ...filtered] };
      });
      showToast(`Saved "${song.title}" to Discoveries`);
    },
    [showToast],
  );

  const removeSavedDiscovery = useCallback(
    (songId: string) => {
      setSnapshot((prev) => ({
        ...prev,
        savedDiscoveries: prev.savedDiscoveries.filter(
          (d) => d.song.song_id !== songId,
        ),
      }));
      showToast('Removed from Saved Discoveries');
    },
    [showToast],
  );

  const createCollection = useCallback(
    (name: string, description = '', initialSong?: Song): UserCollection => {
      const created: UserCollection = {
        id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim() || 'Untitled Collection',
        description: description.trim(),
        createdAt: new Date().toISOString(),
        songs: initialSong ? [initialSong] : [],
      };
      setSnapshot((prev) => ({
        ...prev,
        collections: [created, ...prev.collections],
      }));
      showToast(`Created collection "${created.name}"`);
      return created;
    },
    [showToast],
  );

  const deleteCollection = useCallback(
    (collectionId: string) => {
      setSnapshot((prev) => ({
        ...prev,
        collections: prev.collections.filter((c) => c.id !== collectionId),
      }));
      showToast('Collection deleted');
    },
    [showToast],
  );

  const addSongToCollection = useCallback(
    (collectionId: string, song: Song) => {
      setSnapshot((prev) => ({
        ...prev,
        collections: prev.collections.map((c) => {
          if (c.id !== collectionId) return c;
          return {
            ...c,
            songs: dedupeBySongId([song, ...c.songs]),
          };
        }),
      }));
      showToast(`Saved "${song.title}" to collection`);
    },
    [showToast],
  );

  const removeSongFromCollection = useCallback((collectionId: string, songId: string) => {
    setSnapshot((prev) => ({
      ...prev,
      collections: prev.collections.map((c) =>
        c.id === collectionId
          ? { ...c, songs: c.songs.filter((s) => s.song_id !== songId) }
          : c,
      ),
    }));
  }, []);

  const recordExploration = useCallback((song: Song) => {
    setSnapshot((prev) => {
      const rest = prev.recentlyExplored.filter(
        (entry) => entry.song.song_id !== song.song_id,
      );
      return {
        ...prev,
        recentlyExplored: [
          { song, exploredAt: new Date().toISOString() },
          ...rest,
        ].slice(0, 30),
      };
    });
  }, []);

  const recordSearch = useCallback((query: string, mode: SearchMode) => {
    const clean = query.trim();
    if (!clean) return;
    setSnapshot((prev) => {
      const rest = prev.searchHistory.filter(
        (item) =>
          !(item.query.toLowerCase() === clean.toLowerCase() && item.mode === mode),
      );
      return {
        ...prev,
        searchHistory: [
          { query: clean, mode, searchedAt: new Date().toISOString() },
          ...rest,
        ].slice(0, 20),
      };
    });
  }, []);

  const clearSearchHistory = useCallback(() => {
    setSnapshot((prev) => ({ ...prev, searchHistory: [] }));
    showToast('Search history cleared');
  }, [showToast]);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setSnapshot((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  }, []);

  const toggleSeedSong = useCallback(
    (song: Song) => {
      setSnapshot((prev) => {
        const exists = prev.preferences.seedSongs.some(
          (s) => s.song_id === song.song_id,
        );
        const seedSongs = exists
          ? prev.preferences.seedSongs.filter((s) => s.song_id !== song.song_id)
          : [song, ...prev.preferences.seedSongs].slice(0, 50);
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            seedSongs,
            onboardingCompleted: seedSongs.length > 0 || prev.preferences.onboardingCompleted,
          },
        };
      });
    },
    [],
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSnapshot((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const resetLocalData = useCallback(async () => {
    await storageRepository.clear();
    const fresh = createDefaultSnapshot();
    setSnapshot(fresh);
    showToast('Local library and preferences cleared');
  }, [showToast]);

  const value = useMemo<AppContextValue>(
    () => ({
      api: apiRef.current,
      connectionState,
      health,
      catalogue,
      connectionError,
      checkConnection,
      snapshot,
      isHydrated,
      isSongLiked,
      isSongSaved,
      toggleLikeSong,
      saveDiscovery,
      removeSavedDiscovery,
      createCollection,
      deleteCollection,
      addSongToCollection,
      removeSongFromCollection,
      recordExploration,
      recordSearch,
      clearSearchHistory,
      updatePreferences,
      toggleSeedSong,
      updateSettings,
      resetLocalData,
      collectionModalSong,
      openCollectionModal: setCollectionModalSong,
      closeCollectionModal: () => setCollectionModalSong(null),
      toasts,
      showToast,
    }),
    [
      connectionState,
      health,
      catalogue,
      connectionError,
      checkConnection,
      snapshot,
      isHydrated,
      isSongLiked,
      isSongSaved,
      toggleLikeSong,
      saveDiscovery,
      removeSavedDiscovery,
      createCollection,
      deleteCollection,
      addSongToCollection,
      removeSongFromCollection,
      recordExploration,
      recordSearch,
      clearSearchHistory,
      updatePreferences,
      toggleSeedSong,
      updateSettings,
      resetLocalData,
      collectionModalSong,
      toasts,
      showToast,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside AppProvider');
  }
  return ctx;
}
