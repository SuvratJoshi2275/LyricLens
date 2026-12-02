# LyricLens Model Card

## Intended Use

Music discovery and recommendation based on lyrical semantics,
thematic resemblance and collaborative listening behaviour.

## Production Components

- ALS-128 collaborative filtering.
- 384-dimensional full-lyrics SBERT representations.
- 128-dimensional fine-tuned cross-genre representations.
- Emotion and theme feature vectors.
- Multi-interest semantic profiles.

## Experimental Components

- BPR collaborative filtering.
- Neural content augmentation.
- Fixed-weight hybrid ranking.
- LambdaMART learned ranking.

## Training Data

The V3 collaborative dataset contains approximately 9.33 million
cleaned ListenBrainz listening events matched to the song catalogue.

The filtered cohort contains 7,362 listeners and approximately
1.47 million unique user-song pairs across all splits.

Per-user chronological first-listen splitting was used.
Training play counts exclude later held-out listening events.

This is not a global chronological holdout across all users.

## Evaluation

The fine-tuned encoder achieved 99.73% pair accuracy and 92.19%
margin accuracy on mined hard-triplet validation examples.

These are pseudo-labelled evaluation examples derived from
semantic, thematic and collaborative evidence.

The results do not establish independent human lyrical relevance.

The best LambdaMART configuration achieved NDCG@10 of 0.10111,
compared with 0.10152 for ALS on its development validation cohort.

The paired confidence interval included zero. ALS was retained.

## Limitations

- Listening events are implicit feedback, not explicit ratings.
- Unobserved songs are not confirmed dislikes.
- Catalogue matching relies heavily on artist-title matching.
- Listening activity is unevenly distributed across users.
- Genre and language coverage are imbalanced.
- NLP labels are approximate and may be uncertain.
- Cross-genre relevance has not been independently established.
- Cold-start recall remained zero in the final ranker comparison.
- Previously inspected evaluation splits are not fresh holdouts.
- Existing research listener indices are not application accounts.
- The local inference API is not an authenticated public service.

## Responsible Use

Do not present similarity scores as calibrated probabilities.
Do not represent pseudo-labelled triplet accuracy as overall
recommendation accuracy.

Do not redistribute copyrighted lyrics or listener-level records
without appropriate authorization.

Future Spotify integration must comply with the applicable
developer policies and data-use restrictions.
