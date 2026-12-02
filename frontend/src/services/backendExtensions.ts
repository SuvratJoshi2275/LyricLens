import type { BackendExtensionContract } from '../types/api';

/**
 * Authoritative list of discovery capabilities that extend beyond the
 * current LyricLens v3.2.0 FastAPI backend.
 *
 * The frontend implements complete UI surfaces and modular client boundaries
 * for these features so local backend routes can be wired in without UI redesign.
 */
export const BACKEND_EXTENSION_CONTRACTS: BackendExtensionContract[] = [
  {
    id: 'genre-browse-and-recommend',
    feature: 'Dedicated Genre Catalogue & Genre-Scoped Recommendations',
    method: 'POST',
    proposedPath: '/api/recommend/genre',
    status: 'planned',
    currentWorkaround:
      'v3.2.0 exposes supported genre names via GET /api/catalogue and metadata lookup via GET /api/search, but does not yet provide a genre-indexed catalogue listing or genre-scoped recommender.',
    requestExample: JSON.stringify(
      { genre: 'Folk', limit: 24, cross_genre_seed_id: null, cold_only: false },
      null,
      2,
    ),
    responseExample: JSON.stringify(
      {
        method: 'genre_discovery',
        genre: 'Folk',
        count: 24,
        results: [
          {
            song_id: '...',
            title: '...',
            artist: '...',
            genre: 'Folk',
            cold_start: false,
          },
        ],
      },
      null,
      2,
    ),
    notes:
      'Recommended backend addition: expose GET /api/genres/{genre}/songs for browsing and POST /api/recommend/genre for genre-conditioned discovery.',
  },
  {
    id: 'artist-recommend',
    feature: 'Dedicated Artist Profile & Related Artist Discovery',
    method: 'POST',
    proposedPath: '/api/recommend/artist',
    status: 'partial_via_v3_2',
    currentWorkaround:
      'Currently uses GET /api/search?q=<artist> to locate catalogued tracks by an artist and POST /api/recommend/explore with selected artist tracks as seeds.',
    requestExample: JSON.stringify(
      { artist: 'Pink Floyd', limit: 20, exclude_same_artist: true },
      null,
      2,
    ),
    responseExample: JSON.stringify(
      {
        method: 'artist_similarity',
        artist: 'Pink Floyd',
        count: 20,
        related_artists: ['King Crimson', 'Porcupine Tree'],
        results: [],
      },
      null,
      2,
    ),
    notes:
      'Dedicated artist aggregation should group tracks by exact normalized artist name and compute centroid lyrical/collaborative neighbours.',
  },
  {
    id: 'emotion-recommend',
    feature: 'Dedicated Mood / Emotion Classifier Discovery',
    method: 'POST',
    proposedPath: '/api/recommend/emotion',
    status: 'partial_via_v3_2',
    currentWorkaround:
      'Currently queries POST /api/recommend/semantic with curated natural-language emotional prompts (explicitly labelled as semantic lyrical matching).',
    requestExample: JSON.stringify(
      { emotion: 'melancholic', limit: 20, genre_filter: null },
      null,
      2,
    ),
    responseExample: JSON.stringify(
      {
        method: 'emotion_retrieval',
        emotion: 'melancholic',
        count: 20,
        results: [],
      },
      null,
      2,
    ),
    notes:
      'The v3.2.0 engine already loads the 12-dimension normalized emotion matrix (self.emotion) from nlp_features.csv; exposing a dedicated route is straightforward.',
  },
  {
    id: 'theme-recommend',
    feature: 'Dedicated Lyrical Theme Retrieval',
    method: 'POST',
    proposedPath: '/api/recommend/theme',
    status: 'partial_via_v3_2',
    currentWorkaround:
      'Currently queries POST /api/recommend/semantic with descriptive thematic prompts (explicitly labelled as semantic lyrical matching).',
    requestExample: JSON.stringify(
      { theme: 'existentialism', limit: 20, cross_genre_diversity: true },
      null,
      2,
    ),
    responseExample: JSON.stringify(
      {
        method: 'theme_retrieval',
        theme: 'existentialism',
        count: 20,
        results: [],
      },
      null,
      2,
    ),
    notes:
      'The v3.2.0 engine already loads the 16-dimension normalized theme matrix (self.theme) from nlp_features.csv.',
  },
  {
    id: 'song-enriched-metadata',
    feature: 'Enriched Song Detail Metadata (Emotions, Themes, Subgenre, Artwork)',
    method: 'GET',
    proposedPath: '/api/songs/{song_id}',
    status: 'partial_via_v3_2',
    currentWorkaround:
      'v3.2.0 returns { song_id, title, artist, genre, cold_start }. Frontend accepts optional subgenre, emotions, themes, artwork_url, and spotify_id fields automatically when added.',
    requestExample: 'GET /api/songs/1ARuBQQanRmhqgUcombg3g',
    responseExample: JSON.stringify(
      {
        song_id: '1ARuBQQanRmhqgUcombg3g',
        title: 'Brain Damage',
        artist: 'Pink Floyd',
        genre: 'Rock',
        subgenre: 'Progressive Rock',
        cold_start: false,
        emotions: ['Melancholic', 'Anxious'],
        themes: ['Existentialism', 'Identity'],
      },
      null,
      2,
    ),
    notes:
      'Only return emotion/theme tags when nlp_features uncertainty margins pass your configured confidence threshold.',
  },
];
