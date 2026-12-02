import type { MotifVariant } from '../types/theme';

export interface MoodDefinition {
  id: string;
  label: string;
  subtitle: string;
  semanticQuery: string;
  motif: MotifVariant;
  palette: {
    canvasDeep: string;
    canvasMid: string;
    highlight: string;
    accent: string;
    stroke: string;
  };
}

export interface ThemeDefinition {
  id: string;
  label: string;
  subtitle: string;
  semanticQuery: string;
  motif: MotifVariant;
  palette: {
    canvasDeep: string;
    canvasMid: string;
    highlight: string;
    accent: string;
    stroke: string;
  };
}

export const MOOD_DEFINITIONS: MoodDefinition[] = [
  {
    id: 'happy',
    label: 'Happy',
    subtitle: 'Sunlit momentum and unguarded warmth',
    semanticQuery: 'joyful uplifting songs celebrating life, warmth, and bright moments',
    motif: 'ribbon-arc',
    palette: {
      canvasDeep: '#141008',
      canvasMid: '#2D230E',
      highlight: '#E2AC3E',
      accent: '#F0BE55',
      stroke: '#9B8453',
    },
  },
  {
    id: 'sad',
    label: 'Sad',
    subtitle: 'Quiet ache and unhurried grief',
    semanticQuery: 'deeply sad songs about sorrow, tears, loss, and quiet heartbreak',
    motif: 'indigo-rain',
    palette: {
      canvasDeep: '#090D15',
      canvasMid: '#152033',
      highlight: '#597CA8',
      accent: '#7397C2',
      stroke: '#4D6482',
    },
  },
  {
    id: 'angry',
    label: 'Angry',
    subtitle: 'Raw tension and unyielding confrontation',
    semanticQuery: 'angry confrontational songs about fury, injustice, betrayal, and resistance',
    motif: 'fractured-obsidian',
    palette: {
      canvasDeep: '#120809',
      canvasMid: '#2C1214',
      highlight: '#D6453A',
      accent: '#EC5E52',
      stroke: '#8D5858',
    },
  },
  {
    id: 'calm',
    label: 'Calm',
    subtitle: 'Measured stillness and breathing room',
    semanticQuery: 'calm serene songs about stillness, quiet nights, peace, and gentle reflection',
    motif: 'sculptural-fluting',
    palette: {
      canvasDeep: '#0A1111',
      canvasMid: '#162626',
      highlight: '#64A29A',
      accent: '#7DB8B0',
      stroke: '#527874',
    },
  },
  {
    id: 'motivational',
    label: 'Motivational',
    subtitle: 'Forward resolve and rising conviction',
    semanticQuery: 'empowering songs about perseverance, ambition, rising above struggle, and strength',
    motif: 'kinetic-chevron',
    palette: {
      canvasDeep: '#120D08',
      canvasMid: '#2B1F11',
      highlight: '#DA8A34',
      accent: '#EC9E4B',
      stroke: '#92704D',
    },
  },
  {
    id: 'romantic',
    label: 'Romantic',
    subtitle: 'Close-focus devotion and tender longing',
    semanticQuery: 'romantic songs about deep love, intimacy, devotion, and tenderness',
    motif: 'nocturnal-silk',
    palette: {
      canvasDeep: '#130A10',
      canvasMid: '#2D1525',
      highlight: '#C86D8B',
      accent: '#DB84A1',
      stroke: '#8D5B70',
    },
  },
  {
    id: 'nostalgic',
    label: 'Nostalgic',
    subtitle: 'Faded photographs and remembered summers',
    semanticQuery: 'nostalgic songs about memories, youth, passing years, and looking back',
    motif: 'analog-wash',
    palette: {
      canvasDeep: '#130F0B',
      canvasMid: '#2C2217',
      highlight: '#C8925A',
      accent: '#DBA770',
      stroke: '#8C745B',
    },
  },
  {
    id: 'melancholic',
    label: 'Melancholic',
    subtitle: 'Bittersweet beauty in shadowed solitude',
    semanticQuery: 'melancholic bittersweet songs about solitude, twilight memories, and quiet longing',
    motif: 'horizon-strata',
    palette: {
      canvasDeep: '#0C0F14',
      canvasMid: '#1B2230',
      highlight: '#7C8FB3',
      accent: '#94A6C9',
      stroke: '#5E6C84',
    },
  },
  {
    id: 'hopeful',
    label: 'Hopeful',
    subtitle: 'First light breaking through uncertainty',
    semanticQuery: 'hopeful songs about renewal, brighter tomorrows, healing, and quiet optimism',
    motif: 'organic-strata',
    palette: {
      canvasDeep: '#0B120D',
      canvasMid: '#182B1E',
      highlight: '#59B079',
      accent: '#71C690',
      stroke: '#588267',
    },
  },
  {
    id: 'anxious',
    label: 'Anxious',
    subtitle: 'Restless thoughts and racing clocks',
    semanticQuery: 'anxious restless songs about overthinking, pressure, uncertainty, and sleepless nights',
    motif: 'interference-wave',
    palette: {
      canvasDeep: '#0D0C14',
      canvasMid: '#1E1B30',
      highlight: '#8978C4',
      accent: '#A090DA',
      stroke: '#67608C',
    },
  },
  {
    id: 'defiant',
    label: 'Defiant',
    subtitle: 'Unbroken voice against the current',
    semanticQuery: 'defiant rebellious songs about standing firm, independence, and breaking conventions',
    motif: 'xerox-cutout',
    palette: {
      canvasDeep: '#11090B',
      canvasMid: '#2B1319',
      highlight: '#D94B5B',
      accent: '#EC6372',
      stroke: '#8F5B63',
    },
  },
  {
    id: 'euphoric',
    label: 'Euphoric',
    subtitle: 'Weightless release and incandescent peaks',
    semanticQuery: 'euphoric transcendent songs about ecstatic freedom, wonder, and luminous joy',
    motif: 'studio-silhouette',
    palette: {
      canvasDeep: '#0F0B17',
      canvasMid: '#231A38',
      highlight: '#C274D4',
      accent: '#D48AE6',
      stroke: '#83649E',
    },
  },
];

export const THEME_DEFINITIONS: ThemeDefinition[] = [
  {
    id: 'heartbreak',
    label: 'Heartbreak',
    subtitle: 'Fractured bonds and the quiet after parting',
    semanticQuery: 'songs about heartbreak, growing apart, unrequited love, and letting go',
    motif: 'nocturnal-silk',
    palette: {
      canvasDeep: '#130A0E',
      canvasMid: '#2B151F',
      highlight: '#C45B74',
      accent: '#D8728A',
      stroke: '#8A5866',
    },
  },
  {
    id: 'loneliness',
    label: 'Loneliness',
    subtitle: 'Empty rooms and solitude inside a crowd',
    semanticQuery: 'songs about existential loneliness, isolation, solitude, and feeling unseen',
    motif: 'indigo-rain',
    palette: {
      canvasDeep: '#090D14',
      canvasMid: '#141E2E',
      highlight: '#5E80AD',
      accent: '#7697C4',
      stroke: '#516582',
    },
  },
  {
    id: 'loss-and-grief',
    label: 'Loss and grief',
    subtitle: 'Elegies for absence and enduring love',
    semanticQuery: 'songs about loss, grief, mourning someone gone, and remembering them',
    motif: 'sculptural-fluting',
    palette: {
      canvasDeep: '#0D0E10',
      canvasMid: '#1D1F24',
      highlight: '#969DA8',
      accent: '#B0B7C2',
      stroke: '#696F78',
    },
  },
  {
    id: 'guilt-and-regret',
    label: 'Guilt and regret',
    subtitle: 'Words unsaid and roads not taken',
    semanticQuery: 'songs about regret, guilt, looking back at mistakes, and seeking forgiveness',
    motif: 'mesa-horizon',
    palette: {
      canvasDeep: '#120D0A',
      canvasMid: '#281C15',
      highlight: '#BD7548',
      accent: '#D18B5E',
      stroke: '#8A6752',
    },
  },
  {
    id: 'self-reflection',
    label: 'Self-reflection',
    subtitle: 'Turning inward to examine who we become',
    semanticQuery: 'introspective songs about self-reflection, personal truth, conscience, and change',
    motif: 'modernist-planes',
    palette: {
      canvasDeep: '#0B1115',
      canvasMid: '#17252E',
      highlight: '#70A3B8',
      accent: '#88BACF',
      stroke: '#577785',
    },
  },
  {
    id: 'ambition',
    label: 'Ambition',
    subtitle: 'Relentless hunger and the climb upward',
    semanticQuery: 'songs about ambition, determination, chasing greatness, and building a legacy',
    motif: 'editorial-collage',
    palette: {
      canvasDeep: '#120E09',
      canvasMid: '#292012',
      highlight: '#D69A3D',
      accent: '#E8AE54',
      stroke: '#91774C',
    },
  },
  {
    id: 'struggle',
    label: 'Struggle',
    subtitle: 'Endurance under pressure and hard-won survival',
    semanticQuery: 'songs about hardship, perseverance, carrying heavy burdens, and surviving struggle',
    motif: 'fractured-obsidian',
    palette: {
      canvasDeep: '#100B0B',
      canvasMid: '#261817',
      highlight: '#C25942',
      accent: '#D67058',
      stroke: '#855E57',
    },
  },
  {
    id: 'love',
    label: 'Love',
    subtitle: 'Devotion, closeness, and luminous connection',
    semanticQuery: 'songs about enduring love, devotion, affection, and deep emotional connection',
    motif: 'analog-wash',
    palette: {
      canvasDeep: '#140B0C',
      canvasMid: '#2E171B',
      highlight: '#D66D75',
      accent: '#E8848C',
      stroke: '#946166',
    },
  },
  {
    id: 'friendship',
    label: 'Friendship',
    subtitle: 'Shared history, loyalty, and kindred spirits',
    semanticQuery: 'songs about friendship, loyalty, companions, growing up together, and support',
    motif: 'botanical-contour',
    palette: {
      canvasDeep: '#0D120D',
      canvasMid: '#1C291C',
      highlight: '#8FB06A',
      accent: '#A5C482',
      stroke: '#677D59',
    },
  },
  {
    id: 'freedom',
    label: 'Freedom',
    subtitle: 'Breaking constraints and claiming open sky',
    semanticQuery: 'songs about freedom, liberation, breaking free, and living on your own terms',
    motif: 'organic-strata',
    palette: {
      canvasDeep: '#091112',
      canvasMid: '#152A2C',
      highlight: '#4EA8A2',
      accent: '#66BEB8',
      stroke: '#4D7D7B',
    },
  },
  {
    id: 'identity',
    label: 'Identity',
    subtitle: 'Unmasking the self and belonging',
    semanticQuery: 'songs about identity, self-discovery, authenticity, roots, and who you are',
    motif: 'studio-silhouette',
    palette: {
      canvasDeep: '#0F0C14',
      canvasMid: '#231B30',
      highlight: '#9875C7',
      accent: '#AE8CDD',
      stroke: '#725E8F',
    },
  },
  {
    id: 'existentialism',
    label: 'Existentialism',
    subtitle: 'Mortality, meaning, and the weight of time',
    semanticQuery: 'songs about existentialism, mortality, time passing, consciousness, and meaning of life',
    motif: 'horizon-strata',
    palette: {
      canvasDeep: '#0C0F14',
      canvasMid: '#1B222E',
      highlight: '#D18E5A',
      accent: '#E3A472',
      stroke: '#707F96',
    },
  },
  {
    id: 'social-commentary',
    label: 'Social commentary',
    subtitle: 'Witnessing power, conscience, and collective truth',
    semanticQuery: 'songs with social commentary about society, injustice, war, peace, and human dignity',
    motif: 'editorial-collage',
    palette: {
      canvasDeep: '#100E0C',
      canvasMid: '#24201B',
      highlight: '#C96643',
      accent: '#DC7C59',
      stroke: '#877A6C',
    },
  },
  {
    id: 'rebellion',
    label: 'Rebellion',
    subtitle: 'Refusal to conform and sparks of defiance',
    semanticQuery: 'songs expressing rebellion, defiance, freedom, and challenging authority',
    motif: 'xerox-cutout',
    palette: {
      canvasDeep: '#11090A',
      canvasMid: '#2A1216',
      highlight: '#DB444F',
      accent: '#EE5D67',
      stroke: '#8D585E',
    },
  },
  {
    id: 'spirituality',
    label: 'Spirituality',
    subtitle: 'Wonder, transcendence, and quiet grace',
    semanticQuery: 'songs about spirituality, grace, faith, transcendence, and the infinite',
    motif: 'interference-wave',
    palette: {
      canvasDeep: '#0B0E16',
      canvasMid: '#182136',
      highlight: '#C9A86B',
      accent: '#DCBE82',
      stroke: '#67799B',
    },
  },
  {
    id: 'memories',
    label: 'Memories',
    subtitle: 'Echoes preserved in time and place',
    semanticQuery: 'melancholic songs about memories, nostalgia, places left behind, and remembered love',
    motif: 'ribbon-arc',
    palette: {
      canvasDeep: '#120E0B',
      canvasMid: '#281F18',
      highlight: '#C78A5B',
      accent: '#DA9F71',
      stroke: '#8A705D',
    },
  },
];

export const NATURAL_LANGUAGE_EXAMPLES: string[] = [
  'Songs about existential loneliness',
  'Music about growing apart from someone',
  'Songs expressing rebellion and freedom',
  'Melancholic songs about memories',
  'Songs about regret and self-reflection',
];
