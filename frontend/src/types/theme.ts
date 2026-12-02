import type { GenreName } from './api';

export type MotifVariant =
  | 'horizon-strata'
  | 'fractured-obsidian'
  | 'modernist-planes'
  | 'editorial-collage'
  | 'botanical-contour'
  | 'interference-wave'
  | 'studio-silhouette'
  | 'nocturnal-silk'
  | 'analog-wash'
  | 'indigo-rain'
  | 'mesa-horizon'
  | 'sculptural-fluting'
  | 'xerox-cutout'
  | 'organic-strata'
  | 'kinetic-chevron'
  | 'ribbon-arc'
  | 'neutral-lens';

export interface ArtisticEnvironment {
  id: string;
  label: string;
  motif: MotifVariant;
  /** Primary deep background atmospheric tone */
  canvasDeep: string;
  /** Mid-layer architectural gradient tone */
  canvasMid: string;
  /** Luminous secondary highlight */
  highlight: string;
  /** Refined interactive accent color within the environment */
  accent: string;
  /** Muted secondary tone for fine lines and geometric structures */
  stroke: string;
  /** Subtle surface tint for header elevation */
  surfaceTint: string;
  /** Deterministic rotation/angle offset in degrees */
  lightAngle: number;
  /** Fine film/paper grain opacity (0.04 - 0.14) */
  grainOpacity: number;
  /** Deterministic seed (0..1) for subtle song-level atmospheric variation */
  seed: number;
  /** Secondary mood/theme descriptor when active */
  atmosphereNote: string;
}

export interface ThemeContextInput {
  genre?: GenreName | string;
  songId?: string;
  title?: string;
  artist?: string;
  moodId?: string;
  themeId?: string;
  emotions?: string[];
  themes?: string[];
}
