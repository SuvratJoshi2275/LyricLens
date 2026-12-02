# LyricLens

## Model Driven Content-Augmentation with Collaborative Filtering for Music Recommendation

**Discover music by meaning — beyond genres.**

LyricLens is a hybrid music recommendation and discovery system that combines **collaborative filtering, semantic lyric representations, content augmentation, and cross-genre representation learning**.

Instead of treating genre as the primary boundary between songs, LyricLens explores music through multiple complementary signals: **listener behaviour, lyrical meaning, emotion, themes, metadata, and learned cross-genre relationships**.

![LyricLens Home and Discovery Interface](docs/screenshots/home-overview.png)

---

## Table of Contents

- [Overview](#overview)
- [Why LyricLens?](#why-lyriclens)
- [Key Features](#key-features)
- [Music Discovery Interface](#music-discovery-interface)
- [Semantic Lyric Search](#semantic-lyric-search)
- [Beyond Genres](#beyond-genres)
- [Recommendation Approach](#recommendation-approach)
- [System Architecture](#system-architecture)
- [Model Stack](#model-stack)
- [Dataset and Model Scale](#dataset-and-model-scale)
- [Evaluation](#evaluation)
- [Repository Structure](#repository-structure)
- [Local Setup](#local-setup)
- [Documentation](#documentation)
- [Limitations](#limitations)
- [Future Work](#future-work)

---

## Overview

Traditional music recommendation systems commonly rely on signals such as:

- user-item interaction history,
- artist similarity,
- genre labels,
- popularity,
- and acoustic characteristics.

These signals are useful, but they do not fully capture **what a song is expressing**.

Two tracks may belong to different genres and sound very different while still exploring similar ideas such as loneliness, grief, rebellion, nostalgia, love, alienation, ambition, or self-reflection.

LyricLens introduces lyrical and semantic information alongside collaborative recommendation to investigate these relationships.

The central idea is:

> **Collaborative filtering models what listeners tend to prefer. Content augmentation helps model what songs are about.**

LyricLens combines both perspectives rather than treating them as competing approaches.

---

## Why LyricLens?

A conventional recommendation pipeline might ask:

> *What do people who listened to this song also listen to?*

A content-based system might ask:

> *What songs have similar characteristics?*

LyricLens extends this with another question:

> **What other songs express something related, even if they belong to a different musical world?**

This leads to three complementary recommendation objectives:

| Objective | Primary Signal |
|---|---|
| **Preference modelling** | Collaborative filtering |
| **Meaning-based discovery** | Semantic lyric embeddings |
| **Cross-genre exploration** | Content augmentation + learned cross-genre representations |

The objective is not to replace collaborative filtering with NLP.

Instead, LyricLens investigates how **semantic content can augment collaborative recommendation and enable forms of discovery that interaction data or genre labels alone may miss**.

---

# Key Features

### Collaborative Recommendation

Learns latent user-item preference structure from interaction data using **Alternating Least Squares (ALS)**.

### Semantic Lyric Retrieval

Represents lyrical content using dense Sentence-BERT embeddings, allowing retrieval by semantic similarity rather than exact keyword overlap.

### Natural-Language Music Search

Users can describe a concept, emotion, story, or lyrical idea in ordinary language and retrieve semantically related songs.

### Cross-Genre Discovery

An anchor track can lead to songs from other genres based on lyrical, thematic, emotional, and learned representational affinity.

### Mood Discovery

Users can explore music through emotional dimensions instead of beginning with an artist or genre.

### Lyrical Theme Discovery

Songs can be explored through recurring concepts such as heartbreak, loneliness, self-reflection, struggle, ambition, love, loss, and regret.

### Seed-Based Personalization

Users can select favourite songs as taste seeds to generate personalized discovery without requiring a complete account-based listening history.

### Cold-Start Support

Content representations provide useful song information even when collaborative interaction history is sparse or unavailable.

### Recommendation Explanations

Discovery results can expose contextual information explaining why a candidate song is relevant.

### Local Music Library

The interface supports liked songs, saved discoveries, collections, and recently explored tracks.

---

# Music Discovery Interface

LyricLens V3.2 provides a React-based discovery interface designed around multiple ways of exploring the catalogue rather than a single recommendation feed.

Users can move between:

- search,
- song discovery,
- artist discovery,
- genre exploration,
- moods and themes,
- lyrical meaning,
- personalized taste seeds,
- and cross-genre discovery.

## Genre Exploration

The current catalogue is organized across **16 genres**.

![LyricLens Genre Discovery](docs/screenshots/genres.png)

Genre remains useful metadata and an important navigation mechanism, but LyricLens does **not** treat it as a hard recommendation boundary.

This distinction is important: genre can describe a song without completely defining which songs it can meaningfully relate to.

---

## Mood and Theme Exploration

LyricLens exposes interpretable content dimensions alongside dense embeddings.

![LyricLens Mood and Theme Discovery](docs/screenshots/moods-themes.png)

The discovery interface allows listeners to navigate through moods and lyrical themes rather than requiring an artist, song title, or genre as the starting point.

Examples include:

**Moods**

- Happy
- Sad
- Angry
- Calm

**Lyrical themes**

- Heartbreak
- Loneliness
- Loss and grief
- Guilt and regret
- Self-reflection
- Ambition
- Struggle
- Love

These dimensions provide an interpretable layer over the underlying semantic representation system.

---

# Semantic Lyric Search

LyricLens supports **natural-language semantic retrieval** over lyrical content.

Instead of requiring an exact song title, artist, or lyric fragment, users can describe an idea in ordinary language.

Examples:

```text
Songs about existential loneliness

Music about growing apart from someone

Songs expressing rebellion and freedom

Melancholic songs about memories

Songs about regret and self-reflection
```

The query is represented in semantic space and compared against song representations, allowing retrieval based on **meaning rather than literal word overlap**.

![LyricLens Natural Language Lyric Search](docs/screenshots/lyrics-meaning.png)

This means a query does not necessarily need to contain words appearing directly in the retrieved lyrics.

The retrieval problem becomes approximately:

```text
Natural-language query
        ↓
Semantic representation
        ↓
Embedding-space retrieval
        ↓
Candidate songs
        ↓
Metadata / discovery filters
        ↓
Ranked results
```

This component is intended primarily for **exploratory retrieval**, where users know the kind of idea they want to hear but may not know a particular song or artist.

---

# Beyond Genres

**Beyond Genres** is one of the central discovery modes in LyricLens.

A user chooses an anchor song, and LyricLens searches for candidates outside the anchor's immediate genre neighbourhood while preserving relationships through semantic, thematic, emotional, or learned content representations.

The goal is to move from:

> *What sounds like this song?*

toward:

> **What expresses something related to this song?**

![LyricLens Cross Genre Discovery](docs/screenshots/beyond-genres-lithium.png)

In the example above, **Lithium by Nirvana** is used as the anchor track.

Instead of restricting discovery to Rock, the system can surface candidates from categories such as:

- Hip-Hop,
- Metal,
- Soul,
- Punk,
- Electronic,
- Reggae,
- Country,
- Pop,
- and other represented genres.

This does **not** imply that songs from these genres are acoustically similar to *Lithium*.

The relationship being explored is broader: lyrical, thematic, emotional, and representational affinity.

---

# Recommendation Approach

LyricLens separates recommendation into several complementary information sources.

## 1. Collaborative Signal

Collaborative filtering models patterns in user-song interaction data.

For a user \(u\) and song \(i\), latent-factor recommendation can be viewed conceptually as:

```text
score(u, i) = user_factor(u) · item_factor(i)
```

The production collaborative component uses **ALS with 128-dimensional latent factors**.

Collaborative filtering is particularly useful when sufficient interaction history exists.

---

## 2. Semantic Content Signal

Lyrics are encoded into dense semantic vectors using Sentence-BERT.

The semantic representation has:

```text
384 dimensions
```

Similarity between normalized representations can be measured using cosine similarity:

```text
similarity(a, b) = (a · b) / (||a|| ||b||)
```

This representation supports:

- lyric-to-lyric similarity,
- natural-language retrieval,
- semantic discovery,
- and content information for interaction-sparse songs.

---

## 3. Content Augmentation

Semantic embeddings are supplemented with additional song-side information, including:

- emotion representations,
- lyrical themes,
- genre information,
- catalogue metadata,
- and other available content features.

This provides additional context beyond a single dense lyric vector.

---

## 4. Cross-Genre Representation Learning

LyricLens includes a fine-tuned contrastive representation component for cross-genre discovery.

The learned representation uses:

```text
128-dimensional cross-genre embeddings
```

The objective is to place semantically or contextually related songs closer together while separating inappropriate candidates.

This representation supports discovery where the desired relationship is **not simply same-genre similarity**.

---

## 5. Experimental Ranking

LightGBM LambdaMART and additional hybrid ranking configurations were evaluated experimentally.

These models were **not promoted to the primary collaborative recommender merely because they were more complex**.

The experiments did not establish a sufficiently reliable improvement over the collaborative baseline.

Therefore:

> **ALS remains the selected collaborative model.**

This is a deliberate modelling decision: additional complexity is retained only when evaluation provides evidence that it improves the relevant objective.

---

# System Architecture

```text
┌─────────────────────────────────────────────┐
│              React + TypeScript             │
│                 Vite Frontend               │
└─────────────────────┬───────────────────────┘
                      │
                   REST API
                      │
┌─────────────────────▼───────────────────────┐
│                   FastAPI                   │
│          Search / Discovery Endpoints       │
└─────────────────────┬───────────────────────┘
                      │
┌─────────────────────▼───────────────────────┐
│               Inference Layer               │
└─────────────────────┬───────────────────────┘
                      │
       ┌──────────────┼──────────────┐
       │              │              │
       ▼              ▼              ▼
 Collaborative     Semantic      Cross-Genre
   Filtering       Retrieval       Learning
   ALS-128          SBERT         Contrastive
       │              │              │
       │              ▼              │
       │        384-d Semantic       │
       │          Embeddings         │
       │                             │
       │              ┌──────────────┘
       │              │
       ▼              ▼
 User Preference   Content Representations
 Representation    Emotion · Theme · Metadata
       │              │
       └──────┬───────┘
              │
              ▼
     Recommendation / Discovery
              │
              ▼
       React User Interface
```

At a high level:

```text
User interaction
      ↓
React application
      ↓
FastAPI
      ↓
Retrieval / recommendation layer
      ↓
Collaborative + semantic + cross-genre signals
      ↓
Ranked discovery results
```

---

# Model Stack

| Component | Implementation |
|---|---|
| **Collaborative Filtering** | ALS |
| **Collaborative Factors** | 128 dimensions |
| **Semantic Representation** | Sentence-BERT / MiniLM-L6-v2 |
| **Semantic Embeddings** | 384 dimensions |
| **Cross-Genre Representation** | Fine-tuned contrastive encoder |
| **Cross-Genre Embeddings** | 128 dimensions |
| **Content Augmentation** | Emotion, theme and catalogue metadata |
| **Experimental Ranking** | LightGBM LambdaMART |
| **Backend** | FastAPI / Python |
| **Frontend** | React / TypeScript / Vite |
| **Interface Styling** | Tailwind CSS |

---

# Dataset and Model Scale

| Component | Scale |
|---|---:|
| **Songs** | 59,959 |
| **Genres** | 16 |
| **Collaborative user cohort** | 7,362 |
| **Cold-start songs** | 13,983 |
| **Semantic embedding dimensions** | 384 |
| **Collaborative factor dimensions** | 128 |
| **Cross-genre embedding dimensions** | 128 |

The catalogue includes both interaction-rich and interaction-sparse songs.

This matters because the different components solve different parts of the recommendation problem:

```text
Interaction-rich song
        ↓
Collaborative + content information

Interaction-sparse / cold-start song
        ↓
Primarily content-derived information
```

---

# Evaluation

LyricLens does **not** report one generic “recommendation accuracy” number.

The collaborative recommender and representation-learning components solve different tasks and are therefore evaluated separately.

## Collaborative Filtering Evaluation

| Metric | Result |
|---|---:|
| **Held-out Recall@10** | 0.06005 |
| **Held-out Recall@20** | 0.09381 |
| **Held-out Recall@100** | 0.23024 |
| **Held-out NDCG@10** | 0.08768 |

### Recall@K

Recall@K measures how many relevant held-out items are recovered within the first \(K\) recommendations.

Conceptually:

```text
Recall@K =
relevant items retrieved in top K
─────────────────────────────────
total relevant held-out items
```

### NDCG@K

NDCG additionally rewards ranking relevant items higher in the recommendation list.

---

## Cross-Genre Representation Evaluation

| Metric | Result |
|---|---:|
| **Triplet validation accuracy** | 99.729% |
| **Margin accuracy** | 92.188% |

**Important:** the 99.729% result is **not overall recommendation accuracy**.

Triplet validation accuracy measures performance on mined validation examples for the representation-learning objective.

It should therefore be interpreted as evidence about the trained representation on that validation task, not as a claim that LyricLens recommends the correct song 99.729% of the time.

---

## Engineering Validation

| Validation | Result |
|---|---:|
| **Backend regression tests** | 52 / 52 |

Regression testing is used alongside offline model evaluation to verify that the discovery API and application behaviour remain stable as the system evolves.

---

# Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React · TypeScript · Vite · Tailwind CSS |
| **Backend** | FastAPI · Python |
| **Collaborative ML** | Alternating Least Squares |
| **NLP** | Sentence-BERT · Semantic Embeddings |
| **Representation Learning** | Contrastive Learning |
| **Experimental Ranking** | LightGBM LambdaMART |
| **Content Features** | Emotion · Themes · Catalogue Metadata |
| **Evaluation** | Recall@K · NDCG@K · Triplet Validation · Margin Accuracy |
| **Testing** | Backend Regression Tests |

---

# Repository Structure

```text
LyricLens/
│
├── api/
│   └── FastAPI discovery and inference endpoints
│
├── configs/
│   └── Production and model configuration
│
├── docs/
│   ├── architecture/
│   ├── integration/
│   ├── research/
│   └── screenshots/
│
├── frontend/
│   └── React + TypeScript application
│
├── notebooks/
│   └── Data analysis, training and model experiments
│
├── scripts/
│   └── Preparation, training and evaluation pipelines
│
├── src/
│   └── ML, retrieval and inference implementation
│
├── tests/
│   └── Backend regression tests
│
├── requirements-api.txt
├── requirements.txt
├── start.sh
├── stop.sh
├── ROADMAP.md
├── CHANGELOG.md
└── README.md
```

A detailed architecture breakdown is available in:

[Project Structure](docs/architecture/PROJECT_STRUCTURE.md)

---

# Local Setup

## Requirements

The current local application expects:

- Python **3.12**
- Node.js
- npm
- required local datasets
- compatible trained model artifacts

Raw datasets and large trained artifacts are intentionally excluded from Git.

---

## 1. Clone the Repository

```bash
git clone https://github.com/SuvratJoshi2275/LyricLens.git
cd LyricLens
```

---

## 2. Create the Python Environment

```bash
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
```

---

## 3. Install the Frontend

```bash
cd frontend
npm ci
cp .env.example .env.local
cd ..
```

---

## 4. Restore Required Artifacts

The live recommendation system requires compatible local model artifacts.

See:

[Artifact Requirements](docs/ARTIFACTS.md)

for the expected files and structure.

---

## 5. Start LyricLens

```bash
./start.sh
```

The application is served at:

```text
http://127.0.0.1:5173
```

FastAPI documentation is available at:

```text
http://127.0.0.1:8000/docs
```

---

## 6. Stop LyricLens

```bash
./stop.sh
```

The current launcher targets **macOS**.

---

# Research and Experimentation

LyricLens is structured as both an application and an ML experimentation project.

The repository contains notebooks covering areas such as:

- catalogue analysis,
- model experiments,
- hybrid training,
- final evaluation,
- advanced data preparation,
- advanced model training,
- and production retrieval optimization.

Experimental results are stored separately from production inference logic so that unsuccessful experiments do not silently become production behaviour.

This distinction is particularly relevant to the experimental hybrid and LambdaMART ranking work.

---

# Documentation

| Resource | Description |
|---|---|
| [Architecture](docs/architecture/PROJECT_STRUCTURE.md) | Detailed repository and system architecture |
| [Model Card](docs/MODEL_CARD.md) | Model behaviour, assumptions and evaluation |
| [Artifact Requirements](docs/ARTIFACTS.md) | Local model and data artifact requirements |
| [Research Results](docs/research/results/) | Experimental evaluation outputs |
| [API Contract](docs/integration/api_contract/openapi.json) | OpenAPI definition |
| [Roadmap](ROADMAP.md) | Planned development |
| [Changelog](CHANGELOG.md) | Version history |

---

# Limitations

LyricLens remains an experimental recommendation and music-discovery system.

Current limitations include:

- Spotify account integration is not yet part of the production workflow.
- New-user collaborative personalization remains limited without interaction history.
- Cold-start ranking can be improved further.
- Semantic and cross-genre relevance has not yet undergone independent large-scale human evaluation.
- Raw datasets are not distributed through the Git repository.
- Large trained model artifacts are also excluded from Git.
- A fresh clone therefore requires compatible local artifacts for full live inference.

These limitations are documented explicitly because they define meaningful directions for further work.

---

# Future Work

Planned and potential directions include:

- Spotify listening-history integration
- stronger new-user personalization
- improved cold-start ranking
- independent human evaluation of lyrical relevance
- deeper evaluation of cross-genre recommendations
- catalogue expansion and improved genre balance
- artifact reproducibility
- automated model packaging
- richer recommendation explanations
- improved personalized ranking

See [ROADMAP.md](ROADMAP.md) for the maintained development roadmap.

---

# Version

**LyricLens V3.2.0**

Current application architecture:

```text
React + TypeScript
        ↓
      FastAPI
        ↓
Collaborative + Semantic + Cross-Genre Discovery
```

---

## LyricLens

**Music similarity does not have to end at the genre boundary.**

LyricLens explores what happens when **collaborative behaviour meets lyrical meaning**.
