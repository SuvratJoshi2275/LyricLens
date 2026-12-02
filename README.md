\<div align="center">

# LyricLens

### Model Driven Content-Augmentation with Collaborative Filtering for Music Recommendation

**Discover music by meaning — beyond genres.**

LyricLens is a hybrid music recommendation and discovery system that combines **collaborative filtering, lyric-derived semantic representations, content augmentation, and cross-genre learning** to discover relationships between songs that conventional genre-first recommendation can miss.

\<br>




\


\</div>

---

## Overview

Most music recommenders are driven primarily by listening behaviour, artist similarity, genre labels, or acoustic characteristics.

LyricLens adds another signal: **what a song means**.

The system combines collaborative behaviour with semantic lyric representations, emotion and theme features, and learned cross-genre relationships. This enables discovery through several complementary views:

- **Collaborative taste** — what listeners with related behaviour engage with
- **Lyrical meaning** — semantic relationships between songs rather than exact keyword matches
- **Mood and themes** — emotional and thematic characteristics extracted from lyrical content
- **Cross-genre discovery** — songs from different musical categories connected by meaning
- **Content augmentation** — semantic and contextual features supplement collaborative signals
- **Cold-start discovery** — content representations provide useful information when interaction history is limited

The result is not intended to replace collaborative recommendation with NLP. Instead, LyricLens explores how **content understanding can augment collaborative filtering**.

---

## Interface

\<p align="center">
&#x20; \<img src="docs/screenshots/home-overview\.png" alt="LyricLens home interface" width="100%">
\</p>

The V3.2 interface is built around exploration rather than a single recommendation feed. Users can move between conventional search, semantic discovery, moods and themes, personalized seeds, and cross-genre exploration.

---

## Discover Beyond Genre Labels

LyricLens currently organizes its catalogue across **16 genres**, while allowing semantic discovery to cross those boundaries.

\<p align="center">   \<img src="docs/screenshots/genres.png" alt="LyricLens genre discovery" width="100%"> \</p>

Genre remains useful context, but it is not treated as a hard boundary. A Rock track, for example, can lead to semantically related Soul, Hip-Hop, Metal, Punk, Electronic, or other tracks when their lyrical or emotional representations align.

---

## Mood & Theme Discovery

Lyrics are represented not only through dense semantic embeddings, but also through interpretable emotional and thematic dimensions.

\<p align="center">   \<img src="docs/screenshots/moods-themes.png" alt="LyricLens moods and lyrical themes" width="100%"> \</p>

The interface exposes mood and lyrical-theme discovery directly, allowing listeners to browse concepts such as **sadness, calm, heartbreak, loneliness, self-reflection, ambition, struggle, love, loss and regret** rather than starting with an artist or genre.

---

## Search by Lyrical Meaning

LyricLens supports natural-language semantic retrieval.

Instead of requiring the title, artist, or an exact lyric, a user can describe an idea, story, feeling, or lyrical concept.

\<p align="center">
&#x20; \<img src="docs/screenshots/lyrics-meaning.png" alt="Natural-language lyrical semantic search in LyricLens" width="100%">
\</p>

Queries are compared in semantic representation space, allowing the system to retrieve songs related in **meaning rather than literal word overlap**.

Examples include:

```text
Songs about existential loneliness
Music about growing apart from someone
Songs expressing rebellion and freedom
Melancholic songs about memories
Songs about regret and self-reflection
```

---

## Beyond Genres

**Beyond Genres** is one of the central discovery modes in LyricLens.

A listener selects an anchor track, and the system searches for counterparts outside its original genre that share lyrical, thematic, emotional, or learned representational affinity.

\<p align="center">
&#x20; \<img src="docs/screenshots/beyond-genres-lithium.png" alt="LyricLens Beyond Genres recommendations for Lithium by Nirvana" width="100%">
\</p>

In the example above, **Nirvana — Lithium** acts as the anchor. Rather than simply returning additional Rock tracks, LyricLens surfaces candidates across other genres while preserving a connection through content and learned representations.

This reframes music discovery from:

> *“What sounds like this?”*

to:

> **“What expresses something related to this?”**

---

## Core Capabilities

| Capability                       | Description                                                             |
| -------------------------------- | ----------------------------------------------------------------------- |
| **Collaborative Recommendation** | Learns latent user-item preference structure from interaction data      |
| **Semantic Lyric Retrieval**     | Retrieves songs using dense lyrical meaning representations             |
| **Cross-Genre Discovery**        | Searches for related songs beyond the anchor track's genre              |
| **Mood Discovery**               | Explores music through emotional characteristics                        |
| **Theme Discovery**              | Organizes songs through recurring lyrical concepts                      |
| **Song & Artist Discovery**      | Supports catalogue-level song and artist exploration                    |
| **Taste Seeds**                  | Generates personalized discovery from selected favourite tracks         |
| **Cold-Start Support**           | Uses content representations where collaborative history is unavailable |
| **Local Collections**            | Supports liked songs, saved discoveries and recently explored tracks    |
| **Recommendation Explanations**  | Exposes contextual reasoning around discovery results                   |

---

## System Architecture

```text
                         ┌────────────────────────────┐
                         │      React + TypeScript    │
                         │        Vite Frontend       │
                         └─────────────┬──────────────┘
                                       │
                                  REST API
                                       │
                         ┌─────────────▼──────────────┐
                         │          FastAPI           │
                         │     Discovery / Search     │
                         └─────────────┬──────────────┘
                                       │
                         ┌─────────────▼──────────────┐
                         │      Inference Layer       │
                         └─────────────┬──────────────┘
                                       │
             ┌─────────────────────────┼─────────────────────────┐
             │                         │                         │
             ▼                         ▼                         ▼
      Collaborative             Semantic Content          Cross-Genre
        Filtering                  Retrieval                Learning
        ALS-128                  Sentence-BERT            Contrastive
             │                         │                         │
             └──────────────┬──────────┴──────────┬──────────────┘
                            │                     │
                            ▼                     ▼
                     Emotion / Theme       Content Features
                       Representations       & Augmentation
                            │                     │
                            └──────────┬──────────┘
                                       ▼
                              Recommendation &
                               Discovery Layer
```

The architecture deliberately keeps multiple recommendation signals available rather than collapsing the system into a single opaque score.

---

## Model Stack

| Component                      | Implementation                          |
| ------------------------------ | --------------------------------------- |
| **Collaborative Filtering**    | ALS with 128-dimensional latent factors |
| **Semantic Representation**    | Sentence-BERT / `MiniLM-L6-v2`          |
| **Semantic Embeddings**        | 384 dimensions                          |
| **Cross-Genre Representation** | Fine-tuned contrastive encoder          |
| **Cross-Genre Embeddings**     | 128 dimensions                          |
| **Content Augmentation**       | Emotion, theme and catalogue metadata   |
| **Experimental Ranking**       | LightGBM LambdaMART                     |
| **API Layer**                  | FastAPI                                 |
| **Application**                | React + TypeScript + Vite               |

---

## Dataset & Model Scale

| Component                            |  Scale |
| ------------------------------------ | -----: |
| **Songs**                            | 59,959 |
| **Genres**                           |     16 |
| **Collaborative user cohort**        |  7,362 |
| **Cold-start songs**                 | 13,983 |
| **Semantic embedding dimensions**    |    384 |
| **Collaborative factor dimensions**  |    128 |
| **Cross-genre embedding dimensions** |    128 |

The catalogue combines collaborative and content-side information so that the system can operate across both interaction-rich and interaction-sparse regions of the dataset.

---

## Evaluation

LyricLens evaluates the collaborative and representation-learning components separately rather than presenting a single ambiguous “recommendation accuracy” number.

### Collaborative Filtering

| Metric                   |  Result |
| ------------------------ | ------: |
| **Held-out Recall\@10**  | 0.06005 |
| **Held-out Recall\@20**  | 0.09381 |
| **Held-out Recall\@100** | 0.23024 |
| **Held-out NDCG\@10**    | 0.08768 |

### Cross-Genre Representation Learning

| Metric                          |  Result |
| ------------------------------- | ------: |
| **Triplet validation accuracy** | 99.729% |
| **Margin accuracy**             | 92.188% |

### Engineering Validation

| Check                        |  Result |
| ---------------------------- | ------: |
| **Backend regression tests** | 52 / 52 |

> **Important:** Triplet validation accuracy measures performance on mined validation examples for the representation-learning task. It should **not** be interpreted as 99.729% overall music recommendation accuracy.

Experimental hybrid ranking and LambdaMART configurations were also evaluated. They did not establish a sufficiently reliable improvement over the collaborative baseline, so **ALS remains the selected collaborative model** rather than promoting a more complex model solely for architectural novelty.

This distinction is intentional: model complexity is retained only where evaluation supports it.

---

## Recommendation Philosophy

LyricLens separates three related but different questions:

### 1. What do similar listeners prefer?

Handled primarily through **collaborative filtering**.

### 2. What songs express similar ideas?

Handled through **semantic lyrical representations**.

### 3. What meaningful connections exist outside the obvious genre neighbourhood?

Handled through **cross-genre representation learning and content augmentation**.

These signals allow the system to support both conventional recommendation and exploratory music discovery.

---

## Technology Stack

\<table>
\<tr>
\<td>\<strong>Frontend\</strong>\</td>
\<td>React · TypeScript · Vite · Tailwind CSS\</td>
\</tr>
\<tr>
\<td>\<strong>Backend\</strong>\</td>
\<td>FastAPI · Python\</td>
\</tr>
\<tr>
\<td>\<strong>Machine Learning\</strong>\</td>
\<td>ALS · Sentence-BERT · Contrastive Learning · LightGBM\</td>
\</tr>
\<tr>
\<td>\<strong>NLP\</strong>\</td>
\<td>Semantic embeddings · Emotion representations · Lyrical themes\</td>
\</tr>
\<tr>
\<td>\<strong>Evaluation\</strong>\</td>
\<td>Recall\@K · NDCG\@K · Triplet validation · Margin accuracy\</td>
\</tr>
\</table>

---

## Repository Structure

```text
LyricLens/
│
├── api/             # FastAPI endpoints and discovery API
├── configs/         # Production and model configuration
├── docs/            # Architecture, model and research documentation
│   ├── architecture/
│   ├── integration/
│   ├── research/
│   └── screenshots/
│
├── frontend/        # React + TypeScript application
├── notebooks/       # Data analysis and model experiments
├── scripts/         # Training, preparation and evaluation pipelines
├── src/             # ML, retrieval and inference implementation
├── tests/           # Backend regression tests
│
├── start.sh
├── stop.sh
├── requirements.txt
└── README.md
```

For a more detailed breakdown, see the [Project Structure](docs/architecture/PROJECT_STRUCTURE.md).

---

## Local Setup

### Requirements

- Python **3.12**
- Compatible Node.js + npm installation
- Required local datasets
- Compatible trained model artifacts

### 1. Clone the repository

```bash
git clone https://github.com/SuvratJoshi2275/LyricLens.git
cd LyricLens
```

### 2. Create the Python environment

```bash
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
```

### 3. Install the frontend

```bash
cd frontend
npm ci
cp .env.example .env.local
cd ..
```

### 4. Restore model artifacts

Raw datasets and trained model artifacts are intentionally excluded from Git.

Restore the compatible local artifacts before starting live inference. See [Artifact Requirements](docs/ARTIFACTS.md) for details.

### 5. Launch LyricLens

```bash
./start.sh
```

Then open:

**Application**

```text
http://127.0.0.1:5173
```

**Interactive API documentation**

```text
http://127.0.0.1:8000/docs
```

Stop the application with:

```bash
./stop.sh
```

or `Ctrl+C` where appropriate.

> The current launcher targets macOS.

---

## Research & Documentation

The repository includes the implementation as well as supporting experimental and architectural documentation.

- [System Architecture](docs/architecture/PROJECT_STRUCTURE.md)
- [Model Card](docs/MODEL_CARD.md)
- [Artifact Requirements](docs/ARTIFACTS.md)
- [Research Results](docs/research/results/)
- [OpenAPI Contract](docs/integration/api_contract/openapi.json)
- [Development Roadmap](ROADMAP.md)
- [Changelog](CHANGELOG.md)

The `notebooks/` directory contains the research and experimentation pipeline used for catalogue analysis, model experiments, hybrid training, evaluation, advanced data preparation and retrieval optimization.

---

## Limitations

LyricLens remains an experimental recommendation and discovery system. Current limitations include:

- Spotify account integration is not yet part of the production workflow.
- New-user collaborative personalization remains constrained without interaction history.
- Cold-start ranking can be improved further.
- Lyrical relevance has not yet undergone independent large-scale human evaluation.
- Raw datasets and trained model artifacts are not distributed through the Git repository.
- Reproducing live inference from a fresh clone therefore requires compatible local artifacts.

These limitations are documented rather than hidden because they define the next useful areas of work.

---

## Roadmap

Current directions include:

- Spotify listening-history integration
- stronger new-user personalization
- improved cold-start ranking
- human evaluation of semantic and cross-genre relevance
- catalogue and genre-balance expansion
- artifact reproducibility and automated model packaging
- deeper recommendation explanations

See the full [Roadmap](ROADMAP.md) for planned work.

---

## Version

**LyricLens V3.2.0**

Current release architecture:

`React + TypeScript → FastAPI → Collaborative + Semantic + Cross-Genre Discovery`

---

\<div align="center">

### Music similarity does not have to end at the genre boundary.

**LyricLens explores what happens when collaborative behaviour meets lyrical meaning.**

\</div>
