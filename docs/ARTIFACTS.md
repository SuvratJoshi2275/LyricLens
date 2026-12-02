# Local Artifact Requirements

The current inference engine depends on local datasets and
trained model artifacts that are excluded from Git.

The authoritative paths are defined in configs/production.json.

Required components include:

- Song catalogue CSV.
- Prepared training interaction matrix.
- Ordered song identifiers.
- Full-lyrics semantic embeddings.
- Selected collaborative user and item factors.
- Fine-tuned cross-genre embeddings.
- Emotion and theme features.
- Multi-interest user representations.

Song ordering must remain consistent across all feature matrices.

The semantic query encoder must also be available in the local
SentenceTransformer model cache.

Research notebooks and scripts document the development pipeline.

A fresh clone cannot perform inference until compatible artifacts
have been generated or restored. Fully automated artifact
reproduction and distribution remain future work.
