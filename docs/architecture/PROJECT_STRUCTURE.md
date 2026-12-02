# LyricLens Project Architecture

## Active application

- frontend/: React and TypeScript interface.
- api/: FastAPI routes and request validation.
- src/serving/: Production inference engine.
- src/retrieval/: Candidate retrieval utilities.
- src/ranking/: Ranking features and artifact loading.
- configs/: Production model configuration.
- tests/: API and discovery regression tests.

## Research and development

- src/features/: NLP feature engineering.
- src/models/: Recommendation model implementations.
- src/training/: Model training utilities.
- src/evaluation/: Evaluation utilities.
- scripts/: Data preparation, training and evaluation.
- notebooks/: Research experiments.
- docs/research/results/: Aggregate evaluation results.

## Local resources

- data/: Datasets and prepared interactions.
- artifacts/: Trained weights and representations.
- archive/: Historical files and recovery copies.
- .runtime/: Application logs and process identifiers.
- .venv/: Python environment.

These directories are excluded from Git where applicable.

## Application lifecycle

Run ./start.sh from the project root to launch
the backend and frontend.

Press Ctrl+C or run ./stop.sh to stop managed services.

## Compatibility

Historical scripts and notebooks retain their original
directory depth to preserve relative path assumptions.

Root-level legacy Python entry points are retained
pending a dedicated compatibility audit.

Production artifact paths are defined in
configs/production.json.

## Future development

- Spotify account integration.
- New-user collaborative personalization.
- Improved cold-start ranking.
- Independent human evaluation of lyrical relevance.
- Automated artifact reproduction and distribution.
