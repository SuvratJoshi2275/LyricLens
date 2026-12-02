import type {
  CatalogueInfo,
  DiscoveryRequest,
  ExploreRequest,
  HealthStatus,
  RecommendationResponse,
  ResearchInterestRequest,
  ResearchPersonalizedRequest,
  SemanticRequest,
  Song,
} from '../types/api';
import {
  previewCatalogueInfo,
  previewDiscover,
  previewExplore,
  previewGetSong,
  previewHealthStatus,
  previewSearch,
  previewSemantic,
} from './previewFixtures';

export class ApiError extends Error {
  readonly status: number;
  readonly isNetworkError: boolean;
  readonly detail?: string;

  constructor(
    message: string,
    options: { status?: number; isNetworkError?: boolean; detail?: string } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status ?? 0;
    this.isNetworkError = options.isNetworkError ?? false;
    this.detail = options.detail;
  }
}

export interface ApiClientConfig {
  baseUrl: string;
  previewMode: boolean;
}

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function validateLimit(limit?: number): number {
  const value = limit ?? 20;
  if (!Number.isInteger(value) || value < 1 || value > 100) {
    throw new ApiError('Result limit must be an integer between 1 and 100.', {
      status: 422,
    });
  }
  return value;
}

async function parseErrorDetail(res: Response): Promise<string> {
  try {
    const payload = (await res.json()) as {
      detail?: string | Array<{ msg?: string; loc?: Array<string | number> }>;
    };
    if (typeof payload.detail === 'string') {
      return payload.detail;
    }
    if (Array.isArray(payload.detail) && payload.detail.length > 0) {
      return payload.detail
        .map((item) => item.msg || 'Validation error')
        .join('; ');
    }
  } catch {
    // Non-JSON error body
  }
  return res.statusText || `HTTP ${res.status}`;
}

export class LyricLensApiClient {
  private baseUrl: string;
  private previewMode: boolean;

  constructor(config: ApiClientConfig) {
    this.baseUrl = normalizeBaseUrl(config.baseUrl);
    this.previewMode = config.previewMode;
  }

  configure(config: Partial<ApiClientConfig>): void {
    if (typeof config.baseUrl === 'string') {
      this.baseUrl = normalizeBaseUrl(config.baseUrl);
    }
    if (typeof config.previewMode === 'boolean') {
      this.previewMode = config.previewMode;
    }
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  isPreviewMode(): boolean {
    return this.previewMode;
  }

  private async requestJson<T>(
    path: string,
    init: RequestInit = {},
    signal?: AbortSignal,
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    let res: Response;
    try {
      res = await fetch(url, {
        ...init,
        signal,
        headers: {
          ...(init.body ? { 'Content-Type': 'application/json' } : {}),
          ...(init.headers ?? {}),
        },
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      throw new ApiError(
        `Unable to reach the LyricLens backend at ${this.baseUrl}. Start the local FastAPI server or enable Development Preview Mode in Settings.`,
        { isNetworkError: true },
      );
    }

    if (!res.ok) {
      const detail = await parseErrorDetail(res);
      if (res.status === 404) {
        throw new ApiError(detail || 'Song was not found in the catalogue.', {
          status: 404,
          detail,
        });
      }
      if (res.status === 503) {
        throw new ApiError(
          detail ||
            'The local semantic query encoder is currently unavailable on the backend.',
          { status: 503, detail },
        );
      }
      throw new ApiError(detail || `Backend returned status ${res.status}.`, {
        status: res.status,
        detail,
      });
    }

    return (await res.json()) as T;
  }


  async recommendGenre(
    genre: string,
    beyond = false,
    offset = 0,
    limit = 24,
    signal?: AbortSignal,
  ): Promise<RecommendationResponse & {
    total: number;
    has_more: boolean;
  }> {
    return this.requestJson<RecommendationResponse & {
      total: number;
      has_more: boolean;
    }>(
      '/api/recommend/genre',
      {
        method: 'POST',
        body: JSON.stringify({
          genre, beyond, offset, limit
        }),
      },
      signal,
    );
  }


  async recommendEmotion(
    emotion: string,
    previewQuery: string,
    limit = 24,
    signal?: AbortSignal,
  ): Promise<RecommendationResponse> {
    if (this.previewMode) {
      return previewSemantic(previewQuery, limit);
    }

    return this.requestJson<RecommendationResponse>(
      '/api/recommend/emotion',
      {
        method: 'POST',
        body: JSON.stringify({ emotion, limit }),
      },
      signal,
    );
  }

  async recommendTheme(
    theme: string,
    previewQuery: string,
    limit = 24,
    signal?: AbortSignal,
  ): Promise<RecommendationResponse> {
    if (this.previewMode) {
      return previewSemantic(previewQuery, limit);
    }

    return this.requestJson<RecommendationResponse>(
      '/api/recommend/theme',
      {
        method: 'POST',
        body: JSON.stringify({
          theme, limit, cross_genre_diversity: true
        }),
      },
      signal,
    );
  }

  async artistSongs(
    artist: string,
    limit = 50,
    signal?: AbortSignal,
    offset = 0,
  ): Promise<RecommendationResponse & {
    total?: number;
    has_more?: boolean;
  }> {
    if (this.previewMode) {
      const res = previewSearch(artist, limit);
      const results = res.results.filter(
        song => song.artist.toLowerCase().includes(
          artist.toLowerCase()
        )
      );
      return {
        ...res,
        results,
        count: results.length,
        total: results.length,
        has_more: false,
        isPreviewData: true
      };
    }

    const params = new URLSearchParams({
      artist, limit: String(limit), offset: String(offset)
    });

    return this.requestJson<RecommendationResponse & {
      total?: number;
      has_more?: boolean;
    }>(
      `/api/artists/songs?${params}`,
      { method: 'GET' },
      signal,
    );
  }

  async recommendArtist(
    artist: string,
    seedIds: string[],
    limit = 24,
    signal?: AbortSignal,
  ): Promise<RecommendationResponse> {
    if (this.previewMode) {
      return previewExplore(seedIds, limit, false);
    }

    return this.requestJson<RecommendationResponse>(
      '/api/recommend/artist',
      {
        method: 'POST',
        body: JSON.stringify({
          artist, limit, exclude_same_artist: true
        }),
      },
      signal,
    );
  }

  async getHealth(signal?: AbortSignal): Promise<HealthStatus> {
    if (this.previewMode) {
      return previewHealthStatus;
    }
    return this.requestJson<HealthStatus>('/api/health', { method: 'GET' }, signal);
  }

  async getCatalogue(signal?: AbortSignal): Promise<CatalogueInfo> {
    if (this.previewMode) {
      return previewCatalogueInfo;
    }
    return this.requestJson<CatalogueInfo>('/api/catalogue', { method: 'GET' }, signal);
  }

  async search(
    query: string,
    limit = 20,
    signal?: AbortSignal,
  ): Promise<RecommendationResponse> {
    const trimmed = query.trim();
    if (!trimmed || trimmed.length > 200) {
      throw new ApiError('Search query must be between 1 and 200 characters.', {
        status: 422,
      });
    }
    const safeLimit = validateLimit(limit);

    if (this.previewMode) {
      return previewSearch(trimmed, safeLimit);
    }

    const params = new URLSearchParams({
      q: trimmed,
      limit: String(safeLimit),
    });
    return this.requestJson<RecommendationResponse>(
      `/api/search?${params.toString()}`,
      { method: 'GET' },
      signal,
    );
  }

  async getSong(songId: string, signal?: AbortSignal): Promise<Song> {
    const trimmed = songId.trim();
    if (!trimmed) {
      throw new ApiError('A valid song identifier is required.', { status: 422 });
    }
    if (this.previewMode) {
      const song = previewGetSong(trimmed);
      if (!song) {
        throw new ApiError('Song not found in Development Preview catalogue.', {
          status: 404,
        });
      }
      return song;
    }

    return this.requestJson<Song>(
      `/api/songs/${encodeURIComponent(trimmed)}`,
      { method: 'GET' },
      signal,
    );
  }

  async discover(
    body: DiscoveryRequest,
    signal?: AbortSignal,
  ): Promise<RecommendationResponse> {
    const songId = body.song_id.trim();
    if (!songId || songId.length > 128) {
      throw new ApiError('Select a valid song before requesting discovery results.', {
        status: 422,
      });
    }
    const limit = validateLimit(body.limit);
    const crossGenre = body.cross_genre ?? true;

    if (this.previewMode) {
      return previewDiscover(songId, limit, crossGenre);
    }

    return this.requestJson<RecommendationResponse>(
      '/api/recommend/discover',
      {
        method: 'POST',
        body: JSON.stringify({
          song_id: songId,
          limit,
          cross_genre: crossGenre,
        }),
      },
      signal,
    );
  }

  async explore(
    body: ExploreRequest,
    signal?: AbortSignal,
  ): Promise<RecommendationResponse> {
    const ids = body.song_ids.map((id) => id.trim()).filter(Boolean);
    if (ids.length < 1 || ids.length > 50) {
      throw new ApiError('Select between 1 and 50 seed songs to explore.', {
        status: 422,
      });
    }
    const limit = validateLimit(body.limit);
    const coldOnly = body.cold_only ?? false;

    if (this.previewMode) {
      return previewExplore(ids, limit, coldOnly);
    }

    return this.requestJson<RecommendationResponse>(
      '/api/recommend/explore',
      {
        method: 'POST',
        body: JSON.stringify({
          song_ids: ids,
          limit,
          cold_only: coldOnly,
        }),
      },
      signal,
    );
  }

  async semanticSearch(
    body: SemanticRequest,
    signal?: AbortSignal,
  ): Promise<RecommendationResponse> {
    const query = body.query.trim();
    if (!query || query.length > 1000) {
      throw new ApiError('Enter a lyrical phrase or description (1–1000 characters).', {
        status: 422,
      });
    }
    const limit = validateLimit(body.limit);

    if (this.previewMode) {
      return previewSemantic(query, limit);
    }

    return this.requestJson<RecommendationResponse>(
      '/api/recommend/semantic',
      {
        method: 'POST',
        body: JSON.stringify({ query, limit }),
      },
      signal,
    );
  }

  /**
   * Typed contract for existing research-cohort ALS endpoint.
   * Never invoked automatically for new application users.
   */
  async researchPersonalized(
    body: ResearchPersonalizedRequest,
    signal?: AbortSignal,
  ): Promise<RecommendationResponse> {
    if (this.previewMode) {
      throw new ApiError(
        'Research listener indices are intentionally disabled in Preview Mode.',
        { status: 400 },
      );
    }
    return this.requestJson<RecommendationResponse>(
      '/api/recommend/personalized',
      {
        method: 'POST',
        body: JSON.stringify({
          user_idx: body.user_idx,
          limit: validateLimit(body.limit),
        }),
      },
      signal,
    );
  }

  /**
   * Typed contract for existing research-cohort multi-interest endpoint.
   * Never invoked automatically for new application users.
   */
  async researchInterests(
    body: ResearchInterestRequest,
    signal?: AbortSignal,
  ): Promise<RecommendationResponse> {
    if (this.previewMode) {
      throw new ApiError(
        'Research listener indices are intentionally disabled in Preview Mode.',
        { status: 400 },
      );
    }
    return this.requestJson<RecommendationResponse>(
      '/api/recommend/interests',
      {
        method: 'POST',
        body: JSON.stringify({
          user_idx: body.user_idx,
          limit: validateLimit(body.limit),
          cold_only: body.cold_only ?? false,
        }),
      },
      signal,
    );
  }
}
