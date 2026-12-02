import type { Song } from '../types/api';

const SPOTIFY_TRACK_ID_REGEX = /^[A-Za-z0-9]{22}$/;

export interface SpotifyAccountStatus {
  connected: false;
  oauthConfigured: false;
  displayName?: undefined;
}

export interface SpotifyPlaylistExportDraft {
  name: string;
  description: string;
  trackUris: string[];
}

/**
 * Clean, isolated integration boundary for future Spotify connectivity.
 *
 * Current version policy:
 * - Does NOT require Spotify credentials or secrets.
 * - Does NOT implement fake authentication or simulated playback.
 * - Provides safe external "Open in Spotify" links ONLY when a valid
 *   22-character Spotify track ID or verified open.spotify.com track URL is present.
 * - Never implies official affiliation with Spotify.
 */
export const spotifyAdapter = {
  /**
   * Resolves a verified external Spotify track URL when available.
   * Note: LyricLens catalogue song_ids are frequently 22-character Base62 Spotify track IDs
   * (e.g., "1ARuBQQanRmhqgUcombg3g"). We verify the format strictly before exposing a link.
   */
  getExternalTrackUrl(song: Pick<Song, 'song_id' | 'spotify_id' | 'spotify_url'>): string | null {
    if (song.spotify_url && song.spotify_url.startsWith('https://open.spotify.com/track/')) {
      return song.spotify_url;
    }

    const candidateId = song.spotify_id ?? song.song_id;
    if (candidateId && SPOTIFY_TRACK_ID_REGEX.test(candidateId)) {
      return `https://open.spotify.com/track/${candidateId}`;
    }

    return null;
  },

  getAccountStatus(): SpotifyAccountStatus {
    return {
      connected: false,
      oauthConfigured: false,
    };
  },

  /**
   * Future extension point: prepares a playlist export payload from songs
   * that have valid Spotify track identifiers.
   */
  preparePlaylistExport(name: string, songs: Song[]): SpotifyPlaylistExportDraft {
    const trackUris = songs
      .map((song) => {
        const candidateId = song.spotify_id ?? song.song_id;
        return SPOTIFY_TRACK_ID_REGEX.test(candidateId)
          ? `spotify:track:${candidateId}`
          : null;
      })
      .filter((uri): uri is string => uri !== null);

    return {
      name: name.trim() || 'LyricLens Discoveries',
      description: 'Curated cross-genre discoveries exported from LyricLens.',
      trackUris,
    };
  },
};
