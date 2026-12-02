# LyricLens

**Discover music by meaning, beyond genres.**

LyricLens is a music recommendation and discovery system
combining collaborative filtering, lyric-derived semantic
representations, content augmentation and cross-genre learning.

## Features

- Song and artist discovery
- Genre-based recommendations across 16 genres
- Cross-genre lyrical discovery
- Natural-language lyrics search
- Emotion and lyrical theme recommendations
- Seed-based personalized exploration
- Cold-start song discovery
- Dynamic artistic environments
- Local music collections and saved discoveries

## System Overview

| Component | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | FastAPI, Python |
| Collaborative filtering | ALS-128 |
| Semantic representation | Sentence-BERT, MiniLM-L6-v2 |
| Cross-genre learning | Fine-tuned contrastive encoder |
| Content features | Emotion and theme representations |
| Experimental ranking | LightGBM LambdaMART |

## Dataset and Model Scale

| Component | Scale |
|---|---:|
| Songs | 59,959 |
| Genres | 16 |
| Collaborative user cohort | 7,362 |
| Cold-start songs | 13,983 |
| Semantic embedding dimensions | 384 |
| Collaborative factor dimensions | 128 |
| Cross-genre embedding dimensions | 128 |

## Evaluation

| Metric | Result |
|---|---:|
| ALS held-out Recall@10 | 0.06005 |
| ALS held-out Recall@20 | 0.09381 |
| ALS held-out Recall@100 | 0.23024 |
| ALS held-out NDCG@10 | 0.08768 |
| Fine-tuned encoder triplet validation accuracy | 99.729% |
| Fine-tuned encoder margin accuracy | 92.188% |
| Backend regression tests | 52/52 |

Triplet accuracy measures performance on mined validation
examples, not overall recommendation accuracy.

ALS remains the selected collaborative model because
experimental hybrid ranking and LambdaMART did not establish
a reliable improvement over the collaborative baseline.

## Architecture

    React + TypeScript
            |
        REST API
            |
         FastAPI
            |
      Inference Engine
            |
    ALS | SBERT | Cross-Genre | NLP Features
            |
      Local Model Artifacts

## Project Structure

    frontend/    React application
    api/         FastAPI endpoints
    src/         ML and inference implementation
    scripts/     Training and evaluation pipelines
    notebooks/   Research experiments
    configs/     Production configuration
    tests/       Regression tests
    docs/        Architecture and research documentation

## Local Setup

Requirements: Python 3.12, compatible Node.js and npm,
and the required local datasets and trained model artifacts.

    python3.12 -m venv .venv
    .venv/bin/python -m pip install -r requirements.txt
    cd frontend
    npm ci
    cp .env.example .env.local
    cd ..

Restore the compatible model artifacts before launching.

    ./start.sh

Application: http://127.0.0.1:5173

API documentation: http://127.0.0.1:8000/docs

Stop the application using Ctrl+C or ./stop.sh.

The launcher currently targets macOS.

## Documentation

- [Architecture](docs/architecture/PROJECT_STRUCTURE.md)
- [Model Card](docs/MODEL_CARD.md)
- [Artifact Requirements](docs/ARTIFACTS.md)
- [Research Results](docs/research/results/)
- [API Contract](docs/integration/api_contract/openapi.json)
- [Roadmap](ROADMAP.md)
- [Changelog](CHANGELOG.md)

## Limitations and Future Work

- Spotify account integration
- Improved cold-start ranking
- New-user collaborative personalization
- Independent human evaluation of lyrical relevance
- Automated artifact reproduction and distribution

Raw datasets and trained model artifacts are excluded
from Git. A fresh clone requires compatible local
artifacts for live inference.

## Current Version

V3.2.0
