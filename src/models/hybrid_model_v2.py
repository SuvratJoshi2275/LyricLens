from dataclasses import dataclass

import torch
import torch.nn.functional as F

from hybrid_model import HybridMusicModel, HybridModelConfig


@dataclass(frozen=True)
class HybridV2Config(HybridModelConfig):
    song_id_dropout: float = 0.5
    user_id_dropout: float = 0.5
    max_id_weight: float = 0.2
    score_scale: float = 10.0


class HybridMusicModelV2(HybridMusicModel):

    def __init__(self, config):
        super().__init__(config)

        self.register_buffer(
            "seen_songs",
            torch.zeros(config.num_songs, dtype=torch.bool)
        )

    def id_mask(self, ids, features, dropout, seen=None):
        if ids is None:
            return torch.zeros_like(features[..., :1])

        mask = torch.ones_like(features[..., :1])

        if seen is not None:
            mask = mask * seen[ids.long()].unsqueeze(-1)

        if self.training:
            mask = mask * (
                torch.rand_like(mask) >= dropout
            )

        return mask

    def encode_user(self, user_ids, user_features):
        content = self.user_feature_encoder(user_features)
        content = F.normalize(content, dim=-1)

        if user_ids is None:
            return content

        identity = F.normalize(
            self.user_embedding(user_ids.long()), dim=-1
        )

        mask = self.id_mask(
            user_ids, content, self.config.user_id_dropout
        )

        return F.normalize(
            content + 0.2 * mask * identity, dim=-1
        )

    def encode_song(self, song_ids, song_metadata, lyric_embeddings):
        metadata = F.normalize(
            self.metadata_encoder(song_metadata), dim=-1
        )

        lyrics = F.normalize(
            self.lyric_encoder(lyric_embeddings), dim=-1
        )

        mask = self.id_mask(
            song_ids, metadata,
            self.config.song_id_dropout,
            self.seen_songs
        )

        identity = torch.zeros_like(metadata)

        if song_ids is not None:
            identity = F.normalize(
                self.song_embedding(song_ids.long()), dim=-1
            ) * mask

        logits = self.gate(
            torch.cat([identity, metadata, lyrics], dim=-1)
        )

        id_weight = (
            torch.sigmoid(logits[:, :1])
            * self.config.max_id_weight
            * mask
        )

        content_weights = torch.softmax(
            logits[:, 1:], dim=-1
        ) * (1 - id_weight)

        weights = torch.cat(
            [id_weight, content_weights], dim=-1
        )

        channels = torch.stack(
            [identity, metadata, lyrics], dim=1
        )

        fused = (channels * weights.unsqueeze(-1)).sum(dim=1)

        return F.normalize(fused, dim=-1), weights

    def interact(self, user_vector, song_vector):
        return self.config.score_scale * F.cosine_similarity(
            user_vector, song_vector, dim=-1
        )

    def score_vectors(
        self, user_vector, song_vector,
        user_ids=None, song_ids=None
    ):
        # Avoid ID biases bypassing channel regularization.
        return self.interact(user_vector, song_vector) + self.global_bias
