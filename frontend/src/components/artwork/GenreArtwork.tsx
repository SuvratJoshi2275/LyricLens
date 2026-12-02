import { useId } from 'react';
import type { GenreName } from '../../types/api';

interface GenreArtworkProps {
  genre: GenreName | string;
  className?: string;
}

/**
 * Sixteen individually art-directed miniature album cover compositions.
 * Each genre has its own bespoke compositional language, texture, lighting,
 * and symbolic visual atmosphere—no shared geometric templates.
 */
export function GenreArtwork({ genre, className = '' }: GenreArtworkProps) {
  const uid = useId().replace(/:/g, '');
  const normalized = genre.trim().toLowerCase();

  return (
    <div className={`relative w-full h-full overflow-hidden select-none ${className}`}>
      <svg
        viewBox="0 0 320 220"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block transition-transform duration-500 ease-out group-hover:scale-[1.045]"
        aria-hidden="true"
      >
        <defs>
          <filter id={`grain-${uid}`} x="0%" y="0%" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.78"
              numOctaves="3"
              stitchTiles="stitch"
              result="noise"
            />
            <feColorMatrix type="saturate" values="0" in="noise" result="grayNoise" />
            <feComponentTransfer in="grayNoise" result="faintNoise">
              <feFuncA type="linear" slope="0.09" />
            </feComponentTransfer>
          </filter>
        </defs>

        {renderGenreComposition(normalized, uid)}

        {/* Fine analog print grain overlay */}
        <rect
          width="320"
          height="220"
          filter={`url(#grain-${uid})`}
          opacity="0.75"
          style={{ mixBlendMode: 'overlay' }}
        />
      </svg>
    </div>
  );
}

function renderGenreComposition(genre: string, uid: string) {
  switch (genre) {
    case 'rock':
      // Monumental surrealist monolith over stratified basalt cliffs & tungsten eclipse
      return (
        <g>
          <defs>
            <linearGradient id={`rock-sky-${uid}`} x1="0" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor="#121822" />
              <stop offset="52%" stopColor="#26313F" />
              <stop offset="100%" stopColor="#141114" />
            </linearGradient>
            <radialGradient id={`rock-halo-${uid}`} cx="68%" cy="32%" r="42%">
              <stop offset="0%" stopColor="#F0B174" stopOpacity="0.88" />
              <stop offset="35%" stopColor="#C86D3B" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#1C232D" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="320" height="220" fill={`url(#rock-sky-${uid})`} />
          <rect width="320" height="220" fill={`url(#rock-halo-${uid})`} />
          {/* Eclipse disc */}
          <circle cx="218" cy="70" r="32" fill="#12161E" stroke="#E5A267" strokeWidth="1.2" strokeOpacity="0.65" />
          {/* Atmospheric mist bands */}
          <path d="M0 132 Q80 124 165 130 T320 124 L320 220 L0 220 Z" fill="#18202B" opacity="0.88" />
          <path d="M0 156 L92 138 L156 154 L238 134 L320 150 L320 220 L0 220 Z" fill="#0F131A" />
          <path d="M0 178 L118 164 L204 176 L320 162 L320 220 L0 220 Z" fill="#090B0F" />
          {/* Surreal suspended obelisk */}
          <polygon points="104,28 134,36 126,158 96,148" fill="#10151C" stroke="#D9945E" strokeOpacity="0.45" strokeWidth="0.9" />
          <polygon points="134,36 146,42 138,154 126,158" fill="#2A3340" />
          {/* Refracted horizon beam */}
          <line x1="0" y1="146" x2="320" y2="146" stroke="#E8AA72" strokeOpacity="0.28" strokeWidth="0.8" />
        </g>
      );

    case 'metal':
      // Fractured obsidian tectonic shards with restrained molten fissure glow
      return (
        <g>
          <defs>
            <linearGradient id={`metal-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#08080A" />
              <stop offset="60%" stopColor="#1A1214" />
              <stop offset="100%" stopColor="#0B090A" />
            </linearGradient>
            <linearGradient id={`metal-ember-${uid}`} x1="0.2" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor="#F06B43" />
              <stop offset="50%" stopColor="#A62B1C" />
              <stop offset="100%" stopColor="#3B0E0D" />
            </linearGradient>
          </defs>
          <rect width="320" height="220" fill={`url(#metal-bg-${uid})`} />
          {/* Molten core behind tectonic fracture */}
          <polygon points="122,0 184,0 236,220 150,220" fill={`url(#metal-ember-${uid})`} opacity="0.72" />
          {/* Fractured basalt plates */}
          <polygon points="0,0 146,0 112,92 154,158 128,220 0,220" fill="#0D0D10" />
          <polygon points="0,0 120,0 82,118 0,148" fill="#18171C" opacity="0.9" />
          <polygon points="174,0 320,0 320,220 198,220 226,144 166,76" fill="#0C0B0E" />
          <polygon points="214,0 320,0 320,164 252,112" fill="#1E1A1E" opacity="0.85" />
          {/* Razor highlight edges */}
          <polyline points="146,0 112,92 154,158 128,220" fill="none" stroke="#F07A51" strokeWidth="1.4" strokeOpacity="0.85" />
          <polyline points="174,0 166,76 226,144 198,220" fill="none" stroke="#C8C4CE" strokeWidth="0.9" strokeOpacity="0.45" />
          <path d="M52 220 L112 92 M252 112 L320 74" stroke="#6E6368" strokeWidth="0.7" strokeOpacity="0.4" />
        </g>
      );

    case 'jazz':
      // Mid-century Blue Note modernist cut-paper planes & sweeping brass arc
      return (
        <g>
          <rect width="320" height="220" fill="#101B27" />
          {/* Offset cobalt studio panel */}
          <rect x="0" y="0" width="198" height="220" fill="#172A3D" />
          {/* Asymmetric ochre cut-paper block */}
          <polygon points="154,22 288,22 266,142 134,142" fill="#D49E46" opacity="0.92" />
          {/* Deep slate overlapping silhouette */}
          <rect x="34" y="54" width="128" height="166" fill="#0A121A" />
          {/* Sweeping brass horn-inspired modernist curve */}
          <path
            d="M112 220 C112 128, 178 72, 294 64 L294 94 C198 102, 146 146, 146 220 Z"
            fill="#EFE3C8"
            opacity="0.9"
          />
          <circle cx="240" cy="158" r="24" fill="#B84B32" />
          {/* Crisp editorial hairline rules */}
          <line x1="34" y1="36" x2="294" y2="36" stroke="#EFE3C8" strokeOpacity="0.35" strokeWidth="0.8" />
          <line x1="198" y1="0" x2="198" y2="220" stroke="#080D13" strokeWidth="2" />
        </g>
      );

    case 'hip-hop':
      // Urban editorial wheatpaste collage, concrete grain, bold architectural blocks & crop marks
      return (
        <g>
          <defs>
            <pattern id={`hh-dots-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.05" fill="#E8DCC8" opacity="0.22" />
            </pattern>
          </defs>
          <rect width="320" height="220" fill="#181512" />
          {/* Halftone newsprint field */}
          <rect x="18" y="16" width="184" height="148" fill={`url(#hh-dots-${uid})`} />
          {/* Layered editorial wheatpaste blocks */}
          <rect x="148" y="24" width="150" height="104" fill="#D1512D" />
          <polygon points="0,124 226,96 244,220 0,220" fill="#2A241E" />
          <rect x="52" y="42" width="122" height="122" fill="#EFE4D1" opacity="0.92" />
          {/* Graphic architectural ink bars */}
          <rect x="66" y="58" width="94" height="16" fill="#12100E" />
          <rect x="66" y="84" width="66" height="16" fill="#12100E" />
          <rect x="66" y="110" width="84" height="36" fill="#D1512D" />
          {/* Print crop marks */}
          <path d="M16 14 H30 M16 14 V28 M304 14 H290 M304 14 V28 M304 206 H290 M304 206 V192" stroke="#EFE4D1" strokeWidth="1.2" strokeOpacity="0.65" />
          <line x1="174" y1="0" x2="278" y2="220" stroke="#0C0A09" strokeWidth="3.5" />
        </g>
      );

    case 'folk':
      // Handcrafted woodblock contour rings & botanical relief in ochre, sage, and raw linen
      return (
        <g>
          <defs>
            <linearGradient id={`folk-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1B231A" />
              <stop offset="55%" stopColor="#2A3425" />
              <stop offset="100%" stopColor="#171A13" />
            </linearGradient>
          </defs>
          <rect width="320" height="220" fill={`url(#folk-bg-${uid})`} />
          {/* Woodgrain / topographic contour lines */}
          <g fill="none" stroke="#C9A86A" strokeOpacity="0.34" strokeWidth="1.1">
            <path d="M-20 176 C44 134, 118 192, 188 148 C242 114, 286 138, 340 112" />
            <path d="M-20 154 C48 112, 122 170, 192 126 C246 92, 288 118, 340 90" />
            <path d="M-20 132 C52 90, 126 148, 196 104 C250 70, 290 96, 340 68" />
            <path d="M-20 198 C40 156, 114 214, 184 170 C238 136, 282 160, 340 134" />
          </g>
          {/* Warm handmade ochre moon/medallion */}
          <circle cx="228" cy="78" r="44" fill="#C99652" opacity="0.88" />
          {/* Handcrafted botanical stem & leaves */}
          <path d="M214 218 C206 164, 212 118, 232 54" fill="none" stroke="#182016" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M218 146 C188 134, 174 114, 176 96 C198 104, 212 122, 218 146 Z" fill="#E6D5B4" opacity="0.88" />
          <path d="M222 118 C248 106, 266 88, 268 70 C246 78, 230 96, 222 118 Z" fill="#182016" opacity="0.88" />
          <path d="M212 176 C186 172, 168 158, 162 142 C184 144, 202 156, 212 176 Z" fill="#7D9472" opacity="0.9" />
          {/* Hand-inked inner framing border */}
          <rect x="12" y="12" width="296" height="196" fill="none" stroke="#E6D5B4" strokeOpacity="0.22" strokeWidth="1" />
        </g>
      );

    case 'electronic':
      // Precision optical Moiré wave interference & cobalt phase field
      return (
        <g>
          <defs>
            <radialGradient id={`elec-glow-${uid}`} cx="58%" cy="46%" r="58%">
              <stop offset="0%" stopColor="#3B82D6" stopOpacity="0.6" />
              <stop offset="50%" stopColor="#142954" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#070B16" />
            </radialGradient>
          </defs>
          <rect width="320" height="220" fill="#070B16" />
          <rect width="320" height="220" fill={`url(#elec-glow-${uid})`} />
          {/* Phase-shifted Moiré interference harmonics */}
          <g fill="none" strokeWidth="1.15">
            {Array.from({ length: 13 }).map((_, idx) => {
              const y = 18 + idx * 15;
              const amp = 22 + Math.sin(idx * 0.65) * 18;
              return (
                <path
                  key={idx}
                  d={`M-10 ${y} C68 ${y - amp}, 136 ${y + amp}, 212 ${y - amp * 0.7} S304 ${y + amp * 0.8}, 332 ${y}`}
                  stroke={idx % 2 === 0 ? '#7EC0FF' : '#3C6FB8'}
                  strokeOpacity={0.22 + (idx % 4) * 0.14}
                />
              );
            })}
          </g>
          {/* Crisp optical focal lens cross */}
          <circle cx="216" cy="96" r="46" fill="none" stroke="#B7DCFF" strokeOpacity="0.5" strokeWidth="0.9" />
          <circle cx="216" cy="96" r="24" fill="#6EB6FF" fillOpacity="0.18" stroke="#E0F1FF" strokeOpacity="0.7" strokeWidth="0.8" />
        </g>
      );

    case 'pop':
      // Bold contemporary art-pop editorial studio color blocking & sculptural form
      return (
        <g>
          <defs>
            <linearGradient id={`pop-base-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#261738" />
              <stop offset="100%" stopColor="#130D1E" />
            </linearGradient>
            <linearGradient id={`pop-coral-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F47989" />
              <stop offset="100%" stopColor="#CC4163" />
            </linearGradient>
            <linearGradient id={`pop-sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6DC4E8" />
              <stop offset="100%" stopColor="#3B6AC4" />
            </linearGradient>
          </defs>
          <rect width="320" height="220" fill={`url(#pop-base-${uid})`} />
          {/* Asymmetric editorial studio backdrop */}
          <path d="M168 0 L320 0 L320 220 L122 220 Z" fill={`url(#pop-sky-${uid})`} opacity="0.88" />
          {/* Crisp cast shadow */}
          <ellipse cx="186" cy="176" rx="72" ry="18" fill="#100A1A" opacity="0.45" />
          {/* Sculptural pleated arch */}
          <path d="M98 188 C98 86, 152 38, 212 38 C264 38, 286 78, 286 138 L224 138 C224 108, 214 92, 196 92 C170 92, 156 120, 156 188 Z" fill={`url(#pop-coral-${uid})`} />
          {/* High-contrast studio accent sphere */}
          <circle cx="94" cy="76" r="32" fill="#F8D264" />
          <path d="M94 44 A32 32 0 0 1 94 108 Z" fill="#E3A83B" opacity="0.5" />
        </g>
      );

    case 'r&b':
      // Intimate nocturnal velvet silk folds & luminous plum-rose crescent rim light
      return (
        <g>
          <defs>
            <radialGradient id={`rnb-light-${uid}`} cx="72%" cy="34%" r="60%">
              <stop offset="0%" stopColor="#D982AA" stopOpacity="0.72" />
              <stop offset="44%" stopColor="#5C244A" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#110814" />
            </radialGradient>
            <linearGradient id={`rnb-silk-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3B1936" />
              <stop offset="55%" stopColor="#843E6B" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#170B19" />
            </linearGradient>
          </defs>
          <rect width="320" height="220" fill="#110814" />
          <rect width="320" height="220" fill={`url(#rnb-light-${uid})`} />
          {/* Draped velvet fluid contours */}
          <path d="M-20 88 C68 38, 146 154, 242 98 C280 76, 304 54, 340 44 L340 230 L-20 230 Z" fill={`url(#rnb-silk-${uid})`} opacity="0.82" />
          <path d="M-20 144 C76 96, 154 196, 266 134 C298 116, 320 104, 340 96 L340 230 L-20 230 Z" fill="#1C0C1F" opacity="0.9" />
          {/* Luminous crescent rim light */}
          <path d="M214 38 A42 42 0 1 0 264 104 A34 34 0 1 1 214 38 Z" fill="#F2BED4" opacity="0.85" />
        </g>
      );

    case 'soul':
      // Warm analog painterly sienna & gold-leaf washes with classic press-proof sleeve framing
      return (
        <g>
          <defs>
            <linearGradient id={`soul-bg-${uid}`} x1="0" y1="0" x2="0.9" y2="1">
              <stop offset="0%" stopColor="#3A2010" />
              <stop offset="52%" stopColor="#231209" />
              <stop offset="100%" stopColor="#120905" />
            </linearGradient>
            <radialGradient id={`soul-sun-${uid}`} cx="50%" cy="44%" r="48%">
              <stop offset="0%" stopColor="#F2B85B" stopOpacity="0.92" />
              <stop offset="50%" stopColor="#C96F2D" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#231209" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="320" height="220" fill={`url(#soul-bg-${uid})`} />
          <rect width="320" height="220" fill={`url(#soul-sun-${uid})`} />
          {/* Painterly broad amber & espresso washes */}
          <path d="M-10 74 C72 48, 174 96, 330 46 L330 112 C188 142, 82 94, -10 132 Z" fill="#D98338" opacity="0.45" />
          <path d="M-10 140 C98 110, 210 156, 330 118 L330 220 L-10 220 Z" fill="#1A0E07" opacity="0.86" />
          {/* Gold-leaf press-proof arch */}
          <path d="M98 220 L98 112 A62 62 0 0 1 222 112 L222 220" fill="none" stroke="#F0C577" strokeWidth="1.5" strokeOpacity="0.72" />
          <path d="M116 220 L116 116 A44 44 0 0 1 204 116 L204 220" fill="#E3A14A" fillOpacity="0.24" />
        </g>
      );

    case 'blues':
      // Deep indigo rain-washed striations & nocturnal Venetian shadow bars
      return (
        <g>
          <defs>
            <linearGradient id={`blues-bg-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#09111E" />
              <stop offset="55%" stopColor="#142744" />
              <stop offset="100%" stopColor="#070C15" />
            </linearGradient>
            <radialGradient id={`blues-lamp-${uid}`} cx="74%" cy="38%" r="44%">
              <stop offset="0%" stopColor="#8DB8E8" stopOpacity="0.72" />
              <stop offset="48%" stopColor="#386299" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#09111E" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="320" height="220" fill={`url(#blues-bg-${uid})`} />
          <rect width="320" height="220" fill={`url(#blues-lamp-${uid})`} />
          {/* Venetian shadow slats */}
          <g fill="#060A12" opacity="0.48">
            <rect x="0" y="24" width="320" height="9" />
            <rect x="0" y="48" width="320" height="11" />
            <rect x="0" y="76" width="320" height="12" />
            <rect x="0" y="106" width="320" height="14" />
          </g>
          {/* Rain-washed vertical reflections */}
          <g stroke="#9BC4F0" strokeOpacity="0.34" strokeWidth="1">
            <line x1="212" y1="18" x2="206" y2="196" />
            <line x1="234" y1="12" x2="226" y2="210" />
            <line x1="252" y1="34" x2="246" y2="188" />
            <line x1="186" y1="42" x2="180" y2="178" />
            <line x1="78" y1="22" x2="72" y2="164" />
          </g>
          {/* Wet pavement horizon */}
          <rect x="0" y="156" width="320" height="64" fill="#080F1B" opacity="0.88" />
          <ellipse cx="230" cy="176" rx="56" ry="7" fill="#7CA8DA" opacity="0.28" />
        </g>
      );

    case 'country':
      // Expansive golden-hour desert mesa horizon & sun-faded vintage paper warmth
      return (
        <g>
          <defs>
            <linearGradient id={`ctry-sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2B1C16" />
              <stop offset="48%" stopColor="#6E3F28" />
              <stop offset="72%" stopColor="#D6955A" />
              <stop offset="100%" stopColor="#23140D" />
            </linearGradient>
          </defs>
          <rect width="320" height="220" fill={`url(#ctry-sky-${uid})`} />
          {/* Low desert sun */}
          <circle cx="176" cy="112" r="28" fill="#F6D59A" opacity="0.92" />
          {/* Distant mesa silhouettes */}
          <path d="M0 124 L62 124 L76 102 L134 102 L148 122 L226 122 L242 98 L302 98 L320 116 L320 220 L0 220 Z" fill="#4B2819" />
          <path d="M0 148 L96 136 L194 150 L320 132 L320 220 L0 220 Z" fill="#2A160D" />
          {/* Open desert road perspective lines */}
          <polygon points="154,146 168,146 238,220 84,220" fill="#180D08" />
          <line x1="161" y1="146" x2="161" y2="220" stroke="#E8B978" strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="6 6" />
        </g>
      );

    case 'classical':
      // Architectural neoclassical marble fluting & dramatic gallery light shaft
      return (
        <g>
          <defs>
            <linearGradient id={`clas-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1B1A18" />
              <stop offset="100%" stopColor="#0D0D0C" />
            </linearGradient>
            <linearGradient id={`clas-beam-${uid}`} x1="0" y1="0" x2="1" y2="0.8">
              <stop offset="0%" stopColor="#F0E6D2" stopOpacity="0.62" />
              <stop offset="60%" stopColor="#C9BCA4" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#141311" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="320" height="220" fill={`url(#clas-bg-${uid})`} />
          {/* Fluted stone columns */}
          {Array.from({ length: 11 }).map((_, idx) => {
            const x = 18 + idx * 28;
            return (
              <g key={idx}>
                <rect x={x} y="0" width="16" height="220" fill="#262420" opacity={0.45 + (idx % 3) * 0.14} />
                <line x1={x} y1="0" x2={x} y2="220" stroke="#DFD4BE" strokeOpacity="0.18" strokeWidth="0.9" />
              </g>
            );
          })}
          {/* Oblique gallery chiaroscuro light shaft */}
          <polygon points="44,0 164,0 296,220 144,220" fill={`url(#clas-beam-${uid})`} />
          {/* Classical golden-ratio circular relief */}
          <circle cx="176" cy="96" r="46" fill="none" stroke="#EFE4CE" strokeOpacity="0.58" strokeWidth="1.1" />
          <line x1="26" y1="168" x2="294" y2="168" stroke="#EFE4CE" strokeOpacity="0.3" strokeWidth="0.8" />
        </g>
      );

    case 'punk':
      // Distressed xerox zine print, torn paper diagonal collage & crimson halftone slash
      return (
        <g>
          <defs>
            <pattern id={`punk-grid-${uid}`} width="6" height="6" patternUnits="userSpaceOnUse">
              <rect width="2" height="2" fill="#F2ECE4" opacity="0.16" />
            </pattern>
          </defs>
          <rect width="320" height="220" fill="#130C0E" />
          <rect width="320" height="220" fill={`url(#punk-grid-${uid})`} />
          {/* Torn crimson zine strip */}
          <polygon points="-10,48 330,12 324,104 282,98 240,110 184,96 126,112 64,98 -10,114" fill="#CC293B" />
          {/* Tilted newsprint cutout */}
          <polygon points="154,18 296,46 266,188 124,160" fill="#ECE4D8" opacity="0.92" />
          {/* Aggressive charcoal ink slash */}
          <polygon points="94,202 276,28 298,48 118,222" fill="#0E090A" />
          {/* Distressed stamp crossbars */}
          <line x1="176" y1="68" x2="254" y2="84" stroke="#CC293B" strokeWidth="6" />
          <line x1="168" y1="92" x2="232" y2="106" stroke="#130C0E" strokeWidth="4" />
        </g>
      );

    case 'reggae':
      // Sun-baked earthen strata ribbons in moss, ochre, and warm terracotta
      return (
        <g>
          <rect width="320" height="220" fill="#131D13" />
          {/* Organic hand-layered wave strata */}
          <path d="M-10 56 C74 28, 168 88, 330 42 L330 220 L-10 220 Z" fill="#2A4426" />
          <path d="M-10 102 C82 70, 178 134, 330 88 L330 220 L-10 220 Z" fill="#C99636" opacity="0.88" />
          <path d="M-10 146 C94 114, 186 176, 330 132 L330 220 L-10 220 Z" fill="#9E3B26" opacity="0.9" />
          <path d="M-10 184 C104 160, 206 202, 330 172 L330 220 L-10 220 Z" fill="#151D13" />
          {/* Radiant warm sun disc */}
          <circle cx="242" cy="54" r="24" fill="#F0C869" opacity="0.9" />
        </g>
      );

    case 'funk':
      // Retro-modern kinetic chevrons & syncopated plum/tangerine/mustard tessellation
      return (
        <g>
          <rect width="320" height="220" fill="#1D0E1E" />
          {/* Interlocking kinetic ribbons */}
          <path d="M-10 42 L96 112 L-10 182" fill="none" stroke="#E88234" strokeWidth="26" strokeLinejoin="miter" />
          <path d="M56 26 L174 112 L56 198" fill="none" stroke="#F0BE4F" strokeWidth="22" strokeLinejoin="miter" />
          <path d="M132 18 L256 112 L132 206" fill="none" stroke="#8C336A" strokeWidth="24" strokeLinejoin="miter" />
          <path d="M214 14 L336 112 L214 210" fill="none" stroke="#E05B3C" strokeWidth="20" strokeLinejoin="miter" />
          {/* Counterpoint syncopated circles */}
          <circle cx="268" cy="58" r="14" fill="#F4D37C" />
          <circle cx="268" cy="164" r="9" fill="#E88234" />
        </g>
      );

    case 'latin':
      // Expressive sculptural vermilion & saffron kinetic ribbon sweeps
      return (
        <g>
          <defs>
            <linearGradient id={`lat-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2B120E" />
              <stop offset="60%" stopColor="#1B0D14" />
              <stop offset="100%" stopColor="#10090C" />
            </linearGradient>
            <linearGradient id={`lat-rib-${uid}`} x1="0" y1="0" x2="1" y2="0.8">
              <stop offset="0%" stopColor="#F2A93B" />
              <stop offset="52%" stopColor="#E4532E" />
              <stop offset="100%" stopColor="#9C222B" />
            </linearGradient>
          </defs>
          <rect width="320" height="220" fill={`url(#lat-bg-${uid})`} />
          {/* Sweeping sculptural dancer-like ribbon arcs */}
          <path
            d="M-24 190 C44 64, 152 18, 340 78 L340 122 C178 66, 84 106, 26 226 Z"
            fill={`url(#lat-rib-${uid})`}
          />
          <path
            d="M44 230 C112 126, 206 94, 340 148 L340 176 C222 132, 146 156, 94 230 Z"
            fill="#F6C85F"
            opacity="0.82"
          />
          <path
            d="M-16 86 C76 42, 168 82, 246 28"
            fill="none"
            stroke="#F4D49C"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
          <circle cx="88" cy="64" r="18" fill="#E4532E" opacity="0.88" />
        </g>
      );

    default:
      return (
        <g>
          <rect width="320" height="220" fill="#181818" />
          <path d="M0 156 Q160 96 320 146 L320 220 L0 220 Z" fill="#242424" />
          <circle cx="220" cy="78" r="34" fill="#1DB954" fillOpacity="0.28" />
        </g>
      );
  }
}
