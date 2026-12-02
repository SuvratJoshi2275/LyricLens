import type { RecommendationItem, SimilaritySignals, Song } from '../types/api';

export interface PlainLanguageExplanation {
  headline: string;
  reasons: string[];
  evidenceTags: string[];
}

interface SignalEntry {
  key: keyof SimilaritySignals;
  value: number;
}

/**
 * Translates raw similarity evidence returned by POST /api/recommend/discover
 * into plain, human-understandable discovery explanations.
 *
 * Deliberately avoids displaying raw scores as calibrated probabilities or percentages.
 */
export function buildSongExplanation(
  item: RecommendationItem,
  anchor?: Pick<Song, 'title' | 'artist' | 'genre'>,
): PlainLanguageExplanation | null {
  const sig = item.similarities;
  if (!sig) {
    if (item.cold_start) {
      return {
        headline: 'Lesser-explored catalogue track',
        reasons: [
          'This track has no collaborative training interactions in the current dataset.',
        ],
        evidenceTags: ['Lyrical discovery', 'Lesser-explored'],
      };
    }
    return null;
  }

  const ranked: SignalEntry[] = (
    ['semantic', 'crossgenre', 'theme', 'emotion', 'collaborative'] as const
  )
    .map((key) => ({ key, value: Number(sig[key] ?? 0) }))
    .filter((entry) => Number.isFinite(entry.value) && entry.value > 0.15)
    .sort((a, b) => b.value - a.value);

  const reasons: string[] = [];
  const evidenceTags: string[] = [];
  const isCrossGenre = Boolean(anchor && anchor.genre !== item.genre);

  if (sig.semantic >= 0.42) {
    reasons.push(
      'Shares closely aligned lyrical ideas, phrasing, and narrative perspective with your selected song.',
    );
    evidenceTags.push('Lyrical meaning');
  } else if (sig.semantic >= 0.25) {
    reasons.push('Echoes related imagery and storytelling motifs in its lyrics.');
    evidenceTags.push('Lyrical resonance');
  }

  if (isCrossGenre && sig.crossgenre >= 0.35) {
    reasons.push(
      `Bridges ${anchor?.genre} and ${item.genre} through shared underlying songwriting character despite different musical styles.`,
    );
    evidenceTags.push('Cross-genre bridge');
  }

  if (sig.theme >= 0.45) {
    reasons.push('Explores overlapping central lyrical themes and subject matter.');
    evidenceTags.push('Shared themes');
  }

  if (sig.emotion >= 0.48) {
    reasons.push('Carries a closely matching emotional undertone and atmosphere.');
    evidenceTags.push('Emotional tone');
  }

  if (sig.collaborative >= 0.28) {
    reasons.push('Has a similar learned collaborative representation to your anchor song.');
    evidenceTags.push('Collaborative affinity');
  } else if (item.cold_start) {
    reasons.push(
      'This track has no collaborative training interactions; content features can still support discovery.',
    );
    evidenceTags.push('Hidden gem');
  }

  if (reasons.length === 0) {
    reasons.push(
      isCrossGenre
        ? `Connects ${anchor?.genre} and ${item.genre} through combined lyrical and thematic proximity.`
        : 'Selected for its combined lyrical, thematic, and emotional affinity.',
    );
    evidenceTags.push('Combined affinity');
  }

  const top = ranked[0]?.key;
  let headline = 'Connected through lyrical meaning';
  if (isCrossGenre && (top === 'crossgenre' || top === 'semantic')) {
    headline = `A ${item.genre} counterpart to ${anchor?.genre} storytelling`;
  } else if (top === 'theme') {
    headline = 'Bound by shared lyrical themes';
  } else if (top === 'emotion') {
    headline = 'Mirrors the emotional atmosphere';
  } else if (top === 'collaborative') {
    headline = 'Connected through collaborative affinity';
  }

  return {
    headline,
    reasons: reasons.slice(0, 3),
    evidenceTags: evidenceTags.slice(0, 3),
  };
}
