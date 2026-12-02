# LyricLens Frontend

A modular React, TypeScript, Vite, and Tailwind CSS music discovery frontend built for the existing **LyricLens** Python FastAPI inference backend (`v3.2.0-backend`).

## Local Setup & Execution

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and point `VITE_API_BASE_URL` to your local LyricLens FastAPI server:
   ```bash
   cp .env.example .env
   ```
   ```env
   VITE_API_BASE_URL="http://127.0.0.1:8000"
   ```

3. **Start the existing Python FastAPI backend** (from your `LyricLens` repository):
   ```bash
   uvicorn api.main:app --host 127.0.0.1 --port 8000
   ```
   Ensure `LYRICLENS_CORS_ORIGINS` includes `http://localhost:3000` (already included in the default `v3.2.0` CORS list).

4. **Run the frontend locally**:
   ```bash
   npm run dev
   ```
   The app runs on `http://localhost:3000`.

5. **Production build & TypeScript check**:
   ```bash
   npm run lint
   npm run build
   ```

---

## Backend API Integration (`v3.2.0`)

All HTTP communication is centralized in `src/services/apiClient.ts` with request validation, `AbortController` cancellation, and typed responses matching `api/main.py` and `openapi.json`:

| Endpoint | Frontend Usage |
| :--- | :--- |
| `GET /api/health` | Connection verification in `Settings` and startup check |
| `GET /api/catalogue` | Catalogue count & supported genre verification |
| `GET /api/search` | Global Search (Songs & Artists), Beyond Genres anchor picker, Personalized Seed search, Artist catalogue lookup |
| `GET /api/songs/{song_id}` | Song Detail page metadata lookup |
| `POST /api/recommend/discover` | Beyond Genres (`cross_genre: true`) and Similar Songs (`cross_genre: false`), including multi-signal `similarities` translated into plain-language explanations |
| `POST /api/recommend/explore` | Personalized seed-song discovery (`song_ids`, optional `cold_only`) and Artist seed exploration |
| `POST /api/recommend/semantic` | Natural-language lyrical discovery (`Search → Lyrics`, `Discover → Lyrics & Meaning`, and clearly labelled semantic bridges for Moods/Themes) |

> **Important**: `POST /api/recommend/personalized` and `POST /api/recommend/interests` target existing research ListenBrainz listener indices (`user_idx`) and are intentionally never assigned to new application users.

### Opt-In Development Preview Mode

When inspecting this frontend inside a hosted environment where `http://127.0.0.1:8000` is unreachable, you can explicitly toggle **Development Preview Mode** from the connection banner or **Settings**. Preview fixtures (`src/services/previewFixtures.ts`) are strictly isolated, visibly badged whenever enabled, and **never** silently substituted for real FastAPI responses in Live Mode.

---

## Features Requiring Local Backend Extensions

Frontend views and modular integration contracts (`src/services/backendExtensions.ts`) are already prepared for the following planned routes beyond `v3.2.0`:

1. **`POST /api/recommend/genre` & `GET /api/genres/{genre}/songs`** — Dedicated genre-indexed catalogue browsing and genre-conditioned discovery.
2. **`POST /api/recommend/artist`** — Exact artist aggregation and related-artist discovery beyond metadata search + seed exploration.
3. **`POST /api/recommend/emotion`** — Direct retrieval over the backend's 12-dimension normalized `self.emotion` matrix (currently bridged via `/api/recommend/semantic` with clear labelling).
4. **`POST /api/recommend/theme`** — Direct retrieval over the backend's 16-dimension normalized `self.theme` matrix (currently bridged via `/api/recommend/semantic` with clear labelling).
5. **Enriched `GET /api/songs/{song_id}`** — Optional `subgenre`, confidence-filtered `emotions` / `themes`, and authorized `artwork_url` / `spotify_id` fields. The UI already supports these optional properties cleanly without fabricating values.

---

## Future Spotify Integration Notes

Spotify connectivity is isolated behind `src/services/spotifyAdapter.ts`:

- Currently provides safe external **Open in Spotify** links whenever a song carries a verified 22-character Spotify track ID or `https://open.spotify.com/track/...` URL.
- Does not require Spotify credentials, implement fake login flows, simulate audio playback, or imply official Spotify affiliation.
- Future OAuth PKCE sign-in, permitted playlist export (`preparePlaylistExport`), and supported playback can be added inside the adapter without refactoring recommendation views or ingesting Spotify data into LyricLens ML models.
