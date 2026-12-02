# LyricLens

Model Driven Content-Augmentation with Collaborative Filtering for Music Recommendation.

LyricLens is a music recommendation system designed to discover
connections between songs across genres through lyrical semantics,
emotional context, thematic resemblance and collaborative listening
behaviour.

Rather than treating genre as a strict recommendation boundary,
LyricLens explores whether songs with different musical styles
can share meaningful lyrical and thematic characteristics.

## Project Status

Current development version: 3.2.0

The machine learning pipeline and local FastAPI inference backend
are implemented. A React-based frontend is planned for the next
development milestone.

## Dataset

| Component | Size |
|---|---:|
| Song catalogue | 59,959 |
| Musical genres | 16 |
| Clean real listening events | 9,331,081 |
| Matched listeners | 35,683 |
| Filtered training cohort | 7,362 users |
| Training user-song pairs | 1,025,436 |
| Validation pairs | 220,081 |
| Test pairs | 223,898 |
| Lyric embedding dimensions | 384 |

Real listening interactions were obtained from ListenBrainz and
matched against the local song catalogue.

Earlier experiments used synthetic interactions. The V3 collaborative
models were trained using real listening behaviour.

## Architecture

```mermaid
flowchart TD
    A[Song Catalogue] --> B[Full-Lyrics SBERT]
    A --> C[Emotion and Theme Features]
    D[ListenBrainz Interactions] --> E[ALS Collaborative Filtering]
    B --> F[Neural Content Augmentation]
    E --> F
    B --> G[Cross-Genre Contrastive Encoder]
    C --> G
    E --> G
    E --> H[Recommendation Engine]
    F --> H
    G --> H
    B --> H
    C --> H
    H --> I[FastAPI]
    I -.-> J[Planned React Frontend]
```

## Model Development

The project includes:

- Full-lyrics semantic embeddings using Sentence-BERT.
- Emotion and theme feature engineering.
- Implicit-feedback ALS and BPR experiments.
- Behaviour-aligned neural content augmentation.
- Cross-genre contrastive representation learning.
- Hard-negative contrastive fine-tuning.
- Multi-interest user representations.
- Multi-source candidate retrieval.
- LambdaMART learning-to-rank experiments.
- Cold-start content retrieval.

ALS-128 is retained as the default collaborative model.
The fine-tuned cross-genre encoder supports thematic discovery.

The learned ranker and earlier hybrid models are retained as
research experiments rather than default production models.

## Evaluation

### Hard-negative contrastive validation

| Model | Pair accuracy | Margin accuracy |
|---|---:|---:|
| Original SBERT | 42.55% | 0.00% |
| Previous cross-genre encoder | 88.81% | 16.97% |
| Fine-tuned encoder | 99.73% | 92.19% |

These results measure agreement with mined pseudo-labelled triplets.
They are not human-verified lyrical relevance or overall
recommendation accuracy.

### Full-catalogue listening prediction

V3 test evaluation across 7,362 users:

| Model | NDCG@10 | Recall@20 |
|---|---:|---:|
| ALS | 0.08768 | 0.09381 |
| ALS + SBERT | 0.08783 | 0.09374 |
| ALS + augmentation | 0.08803 | 0.09382 |
| LyricLens discovery | 0.08740 | 0.09354 |

### Learned ranking experiment

Development validation across 800 listeners:

| Model | NDCG@10 |
|---|---:|
| ALS | 0.10152 |
| LambdaMART-15 | 0.10111 |
| LambdaMART-31 | 0.09801 |
| LambdaMART-63 | 0.09165 |

The learned ranker did not establish a statistically significant
improvement over ALS. ALS remains the default personalization model.

See [Model Card](docs/MODEL_CARD.md) for evaluation limitations.

## Available API Functionality

- Song and artist metadata search.
- Song details.
- Collaborative recommendations for research listener profiles.
- Cross-genre lyrical and thematic discovery.
- Seed-song content recommendations.
- Multi-interest exploration.
- Cold-start song exploration.
- Natural-language semantic retrieval.

The local API passed all 14 automated integration tests.

## Repository Structure

```text
LyricLens/
├── api/                 FastAPI application and request schemas
├── configs/             Production model configuration
├── src/
│   ├── features/        Semantic and NLP feature engineering
│   ├── models/          Model architectures
│   ├── ranking/         Learning-to-rank components
│   ├── retrieval/       Candidate retrieval
│   ├── serving/         Inference engine
│   ├── training/        Training components
│   └── evaluation/      Evaluation utilities
├── notebooks/           Research experiments (local; audit pending)
├── scripts/             Data and model development pipelines
├── tests/               Automated API tests
├── docs/                Technical documentation
├── frontend_handoff/    Frontend integration contracts
├── data/                Local datasets (excluded)
└── artifacts/           Local model artifacts (excluded)
```

Legacy Streamlit code is preserved for reference.

## Local Setup

Python 3.12 was used for the current development environment.

```bash
git clone https://github.com/SuvratJoshi2275/LyricLens.git
cd LyricLens

python3.12 -m venv .venv
source .venv/bin/activate

pip install -r requirements-api.txt
```

The required local datasets and trained model artifacts must be
available before starting the inference backend.

See [Artifact Requirements](docs/ARTIFACTS.md).

Start the API:

```bash
python -m uvicorn api.main:app --host 127.0.0.1 --port 8000
```

Interactive documentation:

http://127.0.0.1:8000/docs

Run integration tests:

```bash
python -m pytest tests/test_api.py -q
```

## Data and Model Availability

Raw lyrics, listener-level interaction data, large model checkpoints
and generated feature matrices are not distributed through the
current repository.

The repository contains implementation code and documentation.
A complete standalone reproduction still requires the original
data sources and compatible generated artifacts.

## Future Development

- React-based music discovery interface.
- Dedicated artist, genre, emotion and theme recommendation routes.
- New-user personalization and persistent preferences.
- Independent lyrical relevance assessment.
- Improved cold-start ranking.
- Optional Spotify integration within applicable platform policies.

See [ROADMAP.md](ROADMAP.md).

## Data Sources

- ListenBrainz: https://listenbrainz.org/
- MusicBrainz: https://musicbrainz.org/
- Local song metadata and lyrics catalogue.

Dataset-specific licensing and redistribution permissions must
be verified before publishing derived datasets.
