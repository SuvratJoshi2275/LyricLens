import type { ArtisticEnvironment, ThemeContextInput } from '../types/theme';
import { unitSeed } from '../utilities/hash';
import { getGenreDefinition } from './genreCatalogue';
import { MOOD_DEFINITIONS, THEME_DEFINITIONS } from './moodsAndThemes';

export const NEUTRAL_HOME_ENVIRONMENT: ArtisticEnvironment = {
  id: 'neutral-home',
  label: 'LyricLens',
  motif: 'neutral-lens',
  canvasDeep: '#080808',
  canvasMid: '#121212',
  highlight: '#1DB954',
  accent: '#1DB954',
  stroke: '#303030',
  surfaceTint: 'rgba(18, 18, 18, 0.85)',
  lightAngle: 135,
  grainOpacity: 0.03,
  seed: 0.5,
  atmosphereNote: 'Classic discovery canvas',
};

function shiftHexColor(hex: string, delta: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, parseInt(clean.slice(0, 2), 16) + delta));
  const g = Math.max(0, Math.min(255, parseInt(clean.slice(2, 4), 16) + Math.round(delta * 0.7)));
  const b = Math.max(0, Math.min(255, parseInt(clean.slice(4, 6), 16) - Math.round(delta * 0.5)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

/**
 * Deterministic visual theme resolver.
 *
 * Computes a nuanced artistic atmosphere from:
 * - Explicit mood or theme selection (highest specificity on Mood/Theme pages)
 * - Available song emotion/theme attributes (when legitimately supplied by backend)
 * - Genre art-direction identity
 * - Deterministic song-level seed so two songs in the same genre still yield
 *   distinct lighting angles, atmospheric balance, and subtle hue variation.
 */
export function resolveArtisticEnvironment(input?: ThemeContextInput): ArtisticEnvironment {
  if (!input) return NEUTRAL_HOME_ENVIRONMENT;

  const songSeed = input.songId
    ? unitSeed(`${input.songId}:${input.title ?? ''}:${input.artist ?? ''}`)
    : 0.5;
  const angleShift = Math.round((songSeed - 0.5) * 44);
  const toneShift = Math.round((songSeed - 0.5) * 26);

  if (input.moodId) {
    const mood = MOOD_DEFINITIONS.find(
      (m) => m.id === input.moodId?.toLowerCase() || m.label.toLowerCase() === input.moodId?.toLowerCase(),
    );
    if (mood) {
      return {
        id: `mood-${mood.id}`,
        label: mood.label,
        motif: mood.motif,
        canvasDeep: mood.palette.canvasDeep,
        canvasMid: mood.palette.canvasMid,
        highlight: mood.palette.highlight,
        accent: mood.palette.accent,
        stroke: mood.palette.stroke,
        surfaceTint: 'rgba(18, 18, 18, 0.56)',
        lightAngle: 126 + angleShift,
        grainOpacity: 0.09,
        seed: songSeed,
        atmosphereNote: mood.subtitle,
      };
    }
  }

  if (input.themeId) {
    const theme = THEME_DEFINITIONS.find(
      (t) => t.id === input.themeId?.toLowerCase() || t.label.toLowerCase() === input.themeId?.toLowerCase(),
    );
    if (theme) {
      return {
        id: `theme-${theme.id}`,
        label: theme.label,
        motif: theme.motif,
        canvasDeep: theme.palette.canvasDeep,
        canvasMid: theme.palette.canvasMid,
        highlight: theme.palette.highlight,
        accent: theme.palette.accent,
        stroke: theme.palette.stroke,
        surfaceTint: 'rgba(18, 18, 18, 0.56)',
        lightAngle: 132 + angleShift,
        grainOpacity: 0.09,
        seed: songSeed,
        atmosphereNote: theme.subtitle,
      };
    }
  }

  const genreDef = getGenreDefinition(input.genre);
  const firstEmotion = input.emotions?.[0]?.toLowerCase();
  const matchedEmotion = firstEmotion
    ? MOOD_DEFINITIONS.find(
        (m) => m.id === firstEmotion || m.label.toLowerCase() === firstEmotion,
      )
    : undefined;

  if (genreDef) {
    // Blend subtle emotional highlight when genuine emotion metadata is present,
    // while keeping genre compositional DNA recognizable.
    const highlight = matchedEmotion
      ? matchedEmotion.palette.highlight
      : shiftHexColor(genreDef.palette.highlight, toneShift);
    const accent = matchedEmotion
      ? matchedEmotion.palette.accent
      : shiftHexColor(genreDef.palette.accent, toneShift);
    const canvasMid = matchedEmotion
      ? matchedEmotion.palette.canvasMid
      : genreDef.palette.canvasMid;

    return {
      id: `genre-${genreDef.slug}-${input.songId ? Math.round(songSeed * 999) : 'base'}`,
      label: genreDef.name,
      motif: genreDef.motif,
      canvasDeep: genreDef.palette.canvasDeep,
      canvasMid,
      highlight,
      accent,
      stroke: genreDef.palette.stroke,
      surfaceTint: genreDef.palette.surfaceTint,
      lightAngle: genreDef.defaultAngle + angleShift,
      grainOpacity: genreDef.grainOpacity,
      seed: songSeed,
      atmosphereNote: matchedEmotion
        ? `${genreDef.name} · ${matchedEmotion.label} atmosphere`
        : genreDef.tagline,
    };
  }

  return NEUTRAL_HOME_ENVIRONMENT;
}
