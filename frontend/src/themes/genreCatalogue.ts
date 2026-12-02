import type { GenreName } from '../types/api';
import type { MotifVariant } from '../types/theme';

export interface GenreDefinition {
  name: GenreName;
  slug: string;
  tagline: string;
  artDirectionNote: string;
  motif: MotifVariant;
  palette: {
    canvasDeep: string;
    canvasMid: string;
    highlight: string;
    accent: string;
    stroke: string;
    surfaceTint: string;
  };
  defaultAngle: number;
  grainOpacity: number;
  semanticPrompt: string;
}

export const GENRE_CATALOGUE: GenreDefinition[] = [
  {
    name: 'Rock',
    slug: 'rock',
    tagline: 'Monumental horizons & existential resonance',
    artDirectionNote: 'Surrealist monoliths, atmospheric strata, analog halation',
    motif: 'horizon-strata',
    palette: {
      canvasDeep: '#0D1014',
      canvasMid: '#1C232D',
      highlight: '#D98E54',
      accent: '#E29E66',
      stroke: '#8A98AA',
      surfaceTint: 'rgba(28, 35, 45, 0.55)',
    },
    defaultAngle: 128,
    grainOpacity: 0.1,
    semanticPrompt: 'atmospheric rock songs about existential reflection and vast horizons',
  },
  {
    name: 'Metal',
    slug: 'metal',
    tagline: 'Fractured intensity & dark expressionism',
    artDirectionNote: 'Obsidian fault lines, molten embers, controlled chiaroscuro',
    motif: 'fractured-obsidian',
    palette: {
      canvasDeep: '#09090B',
      canvasMid: '#1B1416',
      highlight: '#C4452B',
      accent: '#DC5B3C',
      stroke: '#7B6A6E',
      surfaceTint: 'rgba(31, 20, 22, 0.62)',
    },
    defaultAngle: 152,
    grainOpacity: 0.12,
    semanticPrompt: 'intense heavy songs about inner struggle, mortality, and transcendence',
  },
  {
    name: 'Jazz',
    slug: 'jazz',
    tagline: 'Modernist improvisation & nocturnal phrasing',
    artDirectionNote: 'Cut-paper modernism, brass curves, vintage editorial balance',
    motif: 'modernist-planes',
    palette: {
      canvasDeep: '#0B1117',
      canvasMid: '#162534',
      highlight: '#D7A44B',
      accent: '#E4B865',
      stroke: '#6B8AA3',
      surfaceTint: 'rgba(22, 37, 52, 0.56)',
    },
    defaultAngle: 112,
    grainOpacity: 0.09,
    semanticPrompt: 'nocturnal introspective songs about solitude, twilight cities, and longing',
  },
  {
    name: 'Hip-Hop',
    slug: 'hip-hop',
    tagline: 'Layered storytelling & urban cadence',
    artDirectionNote: 'Editorial wheatpaste collage, ink blocks, crop marks',
    motif: 'editorial-collage',
    palette: {
      canvasDeep: '#0D0C0B',
      canvasMid: '#211C17',
      highlight: '#D85A34',
      accent: '#EB744A',
      stroke: '#9B8C7B',
      surfaceTint: 'rgba(36, 29, 24, 0.58)',
    },
    defaultAngle: 138,
    grainOpacity: 0.11,
    semanticPrompt: 'lyrical storytelling about ambition, survival, memory, and social truth',
  },
  {
    name: 'Folk',
    slug: 'folk',
    tagline: 'Handcrafted narrative & organic stillness',
    artDirectionNote: 'Botanical woodblock contours, ochre and moss warmth',
    motif: 'botanical-contour',
    palette: {
      canvasDeep: '#0E120E',
      canvasMid: '#1F281E',
      highlight: '#C29B58',
      accent: '#CFA867',
      stroke: '#7E9176',
      surfaceTint: 'rgba(31, 40, 30, 0.54)',
    },
    defaultAngle: 118,
    grainOpacity: 0.11,
    semanticPrompt: 'quiet acoustic storytelling about seasons, memory, solitude, and home',
  },
  {
    name: 'Electronic',
    slug: 'electronic',
    tagline: 'Phase interference & sculpted atmosphere',
    artDirectionNote: 'Moiré wave interference, cobalt luminosity, fluid geometry',
    motif: 'interference-wave',
    palette: {
      canvasDeep: '#080C16',
      canvasMid: '#111D38',
      highlight: '#4D94D6',
      accent: '#63AAE8',
      stroke: '#5675A8',
      surfaceTint: 'rgba(17, 29, 56, 0.56)',
    },
    defaultAngle: 145,
    grainOpacity: 0.06,
    semanticPrompt: 'atmospheric nocturnal songs about distance, memory, and late-night cities',
  },
  {
    name: 'Pop',
    slug: 'pop',
    tagline: 'Bold contemporary silhouettes & emotional hooks',
    artDirectionNote: 'Studio color blocking, crisp editorial shadow and form',
    motif: 'studio-silhouette',
    palette: {
      canvasDeep: '#100C15',
      canvasMid: '#271A34',
      highlight: '#E06478',
      accent: '#EE7B8E',
      stroke: '#9B7FB0',
      surfaceTint: 'rgba(39, 26, 52, 0.54)',
    },
    defaultAngle: 122,
    grainOpacity: 0.05,
    semanticPrompt: 'vivid emotional songs about heartbreak, youth, longing, and reinvention',
  },
  {
    name: 'R&B',
    slug: 'r-and-b',
    tagline: 'Velvet intimacy & late-hour confession',
    artDirectionNote: 'Nocturnal aubergine silk contours, subtle crescent rim light',
    motif: 'nocturnal-silk',
    palette: {
      canvasDeep: '#0F0911',
      canvasMid: '#281529',
      highlight: '#B76E92',
      accent: '#CC84A7',
      stroke: '#8D607D',
      surfaceTint: 'rgba(40, 21, 41, 0.58)',
    },
    defaultAngle: 134,
    grainOpacity: 0.08,
    semanticPrompt: 'intimate songs about devotion, vulnerability, healing, and late-night memories',
  },
  {
    name: 'Soul',
    slug: 'soul',
    tagline: 'Timeless warmth & human conviction',
    artDirectionNote: 'Painterly burnt-sienna washes, gold leaf analog grain',
    motif: 'analog-wash',
    palette: {
      canvasDeep: '#120C08',
      canvasMid: '#2C1B10',
      highlight: '#D68B3A',
      accent: '#E39E52',
      stroke: '#9C734B',
      surfaceTint: 'rgba(44, 27, 16, 0.58)',
    },
    defaultAngle: 124,
    grainOpacity: 0.11,
    semanticPrompt: 'soulful songs about hope, perseverance, compassion, and deep love',
  },
  {
    name: 'Blues',
    slug: 'blues',
    tagline: 'Indigo shadows & weathered honesty',
    artDirectionNote: 'Rain-washed indigo striations, Venetian shadows, slate grit',
    motif: 'indigo-rain',
    palette: {
      canvasDeep: '#080C14',
      canvasMid: '#132036',
      highlight: '#5A84B8',
      accent: '#719CD1',
      stroke: '#516B91',
      surfaceTint: 'rgba(19, 32, 54, 0.6)',
    },
    defaultAngle: 162,
    grainOpacity: 0.12,
    semanticPrompt: 'weathered blues songs about heartbreak, crossroads, endurance, and solitude',
  },
  {
    name: 'Country',
    slug: 'country',
    tagline: 'Open horizons & candid storytelling',
    artDirectionNote: 'Golden-hour mesa silhouettes, sun-faded archival patina',
    motif: 'mesa-horizon',
    palette: {
      canvasDeep: '#130D09',
      canvasMid: '#2E1E14',
      highlight: '#CC7D45',
      accent: '#DE925C',
      stroke: '#9B7558',
      surfaceTint: 'rgba(46, 30, 20, 0.56)',
    },
    defaultAngle: 114,
    grainOpacity: 0.1,
    semanticPrompt: 'candid storytelling songs about regret, highways, loyalty, and home',
  },
  {
    name: 'Classical',
    slug: 'classical',
    tagline: 'Sculptural proportion & dramatic stillness',
    artDirectionNote: 'Fluted marble chiaroscuro, architectural gallery light beam',
    motif: 'sculptural-fluting',
    palette: {
      canvasDeep: '#0E0E0E',
      canvasMid: '#22211E',
      highlight: '#C7B89E',
      accent: '#D9CCB5',
      stroke: '#8B8579',
      surfaceTint: 'rgba(34, 33, 30, 0.56)',
    },
    defaultAngle: 130,
    grainOpacity: 0.08,
    semanticPrompt: 'contemplative elegiac music about moonlight, grief, memory, and stillness',
  },
  {
    name: 'Punk',
    slug: 'punk',
    tagline: 'Distressed energy & unapologetic dissent',
    artDirectionNote: 'Torn xerox collage, crimson halftone print grit',
    motif: 'xerox-cutout',
    palette: {
      canvasDeep: '#0D090A',
      canvasMid: '#261216',
      highlight: '#D63B48',
      accent: '#EA515E',
      stroke: '#8F6A6E',
      surfaceTint: 'rgba(38, 18, 22, 0.6)',
    },
    defaultAngle: 148,
    grainOpacity: 0.13,
    semanticPrompt: 'urgent defiant songs about rebellion, independence, crisis, and freedom',
  },
  {
    name: 'Reggae',
    slug: 'reggae',
    tagline: 'Organic pulse & liberated spirit',
    artDirectionNote: 'Sun-baked earthen strata, moss and terracotta wave rhythm',
    motif: 'organic-strata',
    palette: {
      canvasDeep: '#0B110B',
      canvasMid: '#1C2A1A',
      highlight: '#C99A3B',
      accent: '#DCB054',
      stroke: '#7A8E6B',
      surfaceTint: 'rgba(28, 42, 26, 0.56)',
    },
    defaultAngle: 116,
    grainOpacity: 0.1,
    semanticPrompt: 'roots songs about emancipation, freedom of mind, resilience, and peace',
  },
  {
    name: 'Funk',
    slug: 'funk',
    tagline: 'Syncopated geometry & kinetic groove',
    artDirectionNote: 'Retro-modern chevrons, tangerine and deep plum counterpoint',
    motif: 'kinetic-chevron',
    palette: {
      canvasDeep: '#120A12',
      canvasMid: '#2D1628',
      highlight: '#E08636',
      accent: '#F09A4B',
      stroke: '#9A698A',
      surfaceTint: 'rgba(45, 22, 40, 0.56)',
    },
    defaultAngle: 132,
    grainOpacity: 0.09,
    semanticPrompt: 'expressive groove songs about self-awareness, freedom, rhythm, and cosmos',
  },
  {
    name: 'Latin',
    slug: 'latin',
    tagline: 'Sweeping movement & radiant warmth',
    artDirectionNote: 'Sculptural vermilion ribbons, saffron light, dynamic sweep',
    motif: 'ribbon-arc',
    palette: {
      canvasDeep: '#140B09',
      canvasMid: '#311711',
      highlight: '#E06034',
      accent: '#F1784B',
      stroke: '#A36B58',
      surfaceTint: 'rgba(49, 23, 17, 0.56)',
    },
    defaultAngle: 126,
    grainOpacity: 0.09,
    semanticPrompt: 'passionate songs about roots, belonging, celebration, love, and movement',
  },
];

export const GENRE_BY_NAME: Record<string, GenreDefinition> = Object.fromEntries(
  GENRE_CATALOGUE.map((g) => [g.name.toLowerCase(), g]),
);

export const GENRE_BY_SLUG: Record<string, GenreDefinition> = Object.fromEntries(
  GENRE_CATALOGUE.map((g) => [g.slug.toLowerCase(), g]),
);

export function getGenreDefinition(nameOrSlug?: string): GenreDefinition | undefined {
  if (!nameOrSlug) return undefined;
  const key = nameOrSlug.trim().toLowerCase();
  return GENRE_BY_NAME[key] ?? GENRE_BY_SLUG[key];
}
