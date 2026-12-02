# LyricLens Frontend Handoff

## Objective

Build a React and TypeScript music discovery application using
the existing LyricLens FastAPI recommendation backend.

The application brand name is LyricLens.

## API Integration

Local API base URL:

http://127.0.0.1:8000

Use VITE_API_BASE_URL for frontend configuration.

Files:

- openapi.json: authoritative API contract.
- catalogue_info.json: supported genres and catalogue statistics.
- example_response.json: actual metadata response structure.

## Existing Functionality

- Metadata search
- Song details
- Collaborative recommendations
- Cross-genre discovery
- Seed-song exploration
- Multi-interest exploration
- Cold-start exploration
- Natural-language semantic search

## Required Extensions

Dedicated artist, genre, emotion and theme recommendation endpoints
require additional backend implementation.

New application users must not be assigned existing research
listener indices.

## Design Direction

Use a classic black-and-green, Spotify-inspired application shell.

Recommendation pages should transition into original artistic
environments based on available genre, emotion and theme information.

Genre cards should resemble individually art-directed miniature
album covers rather than repetitive coloured rectangles.

Do not copy existing album covers or proprietary Spotify assets.

## Integration Constraints

- Preserve the existing Python recommendation backend.
- Do not recreate trained models in JavaScript.
- Do not fabricate recommendations or metadata.
- Keep preview fixtures explicitly separated from real API mode.
- Do not implement fake playback or authentication.
- Keep Spotify integration optional and extensible.
- Handle backend unavailability gracefully.

The hosted frontend preview may not be able to access localhost.
Local integration will be performed after frontend export.
