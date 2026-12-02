export type GenreName =
  | 'Blues'
  | 'Classical'
  | 'Country'
  | 'Electronic'
  | 'Folk'
  | 'Funk'
  | 'Hip-Hop'
  | 'Jazz'
  | 'Latin'
  | 'Metal'
  | 'Pop'
  | 'Punk'
  | 'R&B'
  | 'Reggae'
  | 'Rock'
  | 'Soul';

export interface SimilaritySignals {
  semantic: number;
  crossgenre: number;
  theme: number;
  emotion: number;
  collaborative: number;
}

export interface Song {
  song_id: string;
  title: string;
  artist: string;
  genre: GenreName | string;
  cold_start: boolean;
  /** Optional forward-compatible metadata fields populated when future backend extensions supply them. */
  subgenre?: string;
  artwork_url?: string;
  dominant_emotion?: string;
  emotions?: string[];
  themes?: string[];
  spotify_id?: string;
  spotify_url?: string;
}

export interface RecommendationItem extends Song {
  /** Internal ranking score returned by the v3.2.0 serving engine. Never display as a probability or percentage. */
  score?: number;
  /** Multi-signal similarity evidence returned by POST /api/recommend/discover. */
  similarities?: SimilaritySignals;
}

export interface RecommendationResponse {
  method: string;
  count: number;
  results: RecommendationItem[];
  /** Explicitly true only when served from opt-in Development Preview Mode. */
  isPreviewData?: boolean;
}

export interface HealthStatus {
  status: string;
  version: string;
  songs: number;
  collaborative_model: string;
}

export interface CatalogueInfo {
  songs: number;
  genres: string[];
  cold_start_songs: number;
  collaborative_users: number;
}

export interface DiscoveryRequest {
  song_id: string;
  limit?: number;
  cross_genre?: boolean;
}

export interface ExploreRequest {
  song_ids: string[];
  limit?: number;
  cold_only?: boolean;
}

export interface SemanticRequest {
  query: string;
  limit?: number;
}

/** Research-cohort endpoint request (existing ListenBrainz listener indices only; never assign to new app users). */
export interface ResearchPersonalizedRequest {
  user_idx: number;
  limit?: number;
}

/** Research-cohort multi-interest endpoint request (never assign to new app users). */
export interface ResearchInterestRequest extends ResearchPersonalizedRequest {
  cold_only?: boolean;
}

export type BackendConnectionState = 'checking' | 'connected' | 'unreachable' | 'preview';

export interface BackendExtensionContract {
  id: string;
  feature: string;
  method: 'GET' | 'POST';
  proposedPath: string;
  status: 'planned' | 'partial_via_v3_2';
  currentWorkaround: string;
  requestExample: string;
  responseExample: string;
  notes: string;
}
