import { useId } from 'react';
import type { MotifVariant } from '../../types/theme';

interface MoodThemeArtworkProps {
  motif: MotifVariant;
  palette: {
    canvasDeep: string;
    canvasMid: string;
    highlight: string;
    accent: string;
    stroke: string;
  };
  seed?: number;
  className?: string;
}

/**
 * Expressive fine-art compositional cards for LyricLens Moods (12) and Lyrical Themes (16).
 */
export function MoodThemeArtwork({
  motif,
  palette,
  seed = 0.5,
  className = '',
}: MoodThemeArtworkProps) {
  const uid = useId().replace(/:/g, '');
  const shift = Math.round((seed - 0.5) * 32);

  return (
    <div className={`relative w-full h-full overflow-hidden select-none ${className}`}>
      <svg
        viewBox="0 0 280 160"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`mt-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={palette.canvasMid} />
            <stop offset="100%" stopColor={palette.canvasDeep} />
          </linearGradient>
          <radialGradient id={`mt-glow-${uid}`} cx={`${62 + shift * 0.4}%`} cy="36%" r="58%">
            <stop offset="0%" stopColor={palette.highlight} stopOpacity="0.65" />
            <stop offset="60%" stopColor={palette.canvasMid} stopOpacity="0.2" />
            <stop offset="100%" stopColor={palette.canvasDeep} stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="280" height="160" fill={`url(#mt-bg-${uid})`} />
        <rect width="280" height="160" fill={`url(#mt-glow-${uid})`} />

        {renderMotifArtwork(motif, palette, shift)}

        <rect width="280" height="160" fill="none" stroke="#FFFFFF" strokeOpacity="0.06" />
      </svg>
    </div>
  );
}

function renderMotifArtwork(
  motif: MotifVariant,
  palette: MoodThemeArtworkProps['palette'],
  shift: number,
) {
  switch (motif) {
    case 'indigo-rain':
      return (
        <g>
          <g stroke={palette.accent} strokeOpacity="0.34" strokeWidth="1">
            {[46, 82, 134, 178, 210, 236].map((x) => (
              <line key={x} x1={x + shift * 0.3} y1="10" x2={x - 10 + shift * 0.3} y2="152" />
            ))}
          </g>
          <rect x="0" y="112" width="280" height="48" fill={palette.canvasDeep} opacity="0.72" />
          <line x1="0" y1="112" x2="280" y2="112" stroke={palette.highlight} strokeOpacity="0.45" strokeWidth="0.9" />
        </g>
      );

    case 'fractured-obsidian':
      return (
        <g>
          <polygon points={`${124 + shift},0 ${178 + shift},0 218,160 144,160`} fill={palette.highlight} opacity="0.42" />
          <polygon points={`0,0 ${136 + shift},0 ${108 + shift},84 132,160 0,160`} fill={palette.canvasDeep} opacity="0.86" />
          <polyline
            points={`${136 + shift},0 ${108 + shift},84 132,160`}
            fill="none"
            stroke={palette.accent}
            strokeWidth="1.4"
            strokeOpacity="0.85"
          />
        </g>
      );

    case 'interference-wave':
      return (
        <g fill="none">
          {[22, 42, 62, 82, 102, 122, 140].map((y, idx) => (
            <path
              key={y}
              d={`M-10 ${y} C70 ${y - 20 + (idx % 2) * 32}, 180 ${y + 20 - (idx % 2) * 32}, 290 ${y}`}
              stroke={idx % 2 === 0 ? palette.accent : palette.stroke}
              strokeOpacity={0.28 + (idx % 3) * 0.14}
              strokeWidth="1.15"
            />
          ))}
        </g>
      );

    case 'sculptural-fluting':
      return (
        <g>
          {[22, 54, 86, 118, 150, 182, 214, 246].map((x, idx) => (
            <rect
              key={x}
              x={x}
              y="0"
              width="14"
              height="160"
              fill={palette.canvasDeep}
              opacity={0.3 + (idx % 2) * 0.25}
            />
          ))}
          <polygon points="48,0 156,0 264,160 134,160" fill={palette.highlight} opacity="0.24" />
        </g>
      );

    case 'xerox-cutout':
      return (
        <g>
          <polygon points="0,38 280,14 280,78 0,94" fill={palette.highlight} opacity="0.48" />
          <polygon points={`${124 + shift},16 254,36 232,144 ${102 + shift},124`} fill={palette.canvasDeep} opacity="0.82" />
          <line x1="94" y1="154" x2="254" y2="18" stroke={palette.accent} strokeWidth="2.5" strokeOpacity="0.78" />
        </g>
      );

    case 'kinetic-chevron':
      return (
        <g fill="none">
          <path d="M16 14 L112 80 L16 146" stroke={palette.highlight} strokeWidth="14" strokeOpacity="0.58" />
          <path d="M84 14 L180 80 L84 146" stroke={palette.accent} strokeWidth="12" strokeOpacity="0.42" />
          <path d="M156 14 L252 80 L156 146" stroke={palette.stroke} strokeWidth="10" strokeOpacity="0.32" />
        </g>
      );

    case 'ribbon-arc':
      return (
        <g>
          <path
            d={`M-16 142 C68 38, 168 18, 296 66 L296 98 C178 56, 88 76, 26 164 Z`}
            fill={palette.highlight}
            opacity="0.55"
          />
          <path
            d="M54 164 C122 92, 202 82, 296 120"
            fill="none"
            stroke={palette.accent}
            strokeWidth="2"
            strokeOpacity="0.75"
          />
        </g>
      );

    case 'botanical-contour':
      return (
        <g fill="none" stroke={palette.accent} strokeOpacity="0.4" strokeWidth="1.1">
          <path d="M-10 124 C64 82, 134 140, 214 96 C248 76, 268 88, 292 74" />
          <path d="M-10 98 C68 58, 138 116, 218 72 C252 54, 270 64, 292 50" />
          <circle cx={206 + shift * 0.4} cy="56" r="28" fill={palette.highlight} fillOpacity="0.45" stroke="none" />
        </g>
      );

    default:
      return (
        <g>
          <path
            d={`M-10 106 C72 ${74 + shift * 0.4}, 178 ${132 - shift * 0.4}, 290 88 L290 166 L-10 166 Z`}
            fill={palette.canvasDeep}
            opacity="0.74"
          />
          <circle
            cx={198 + shift * 0.5}
            cy="58"
            r="34"
            fill="none"
            stroke={palette.accent}
            strokeOpacity="0.55"
            strokeWidth="1.2"
          />
          <line x1="0" y1="104" x2="280" y2="104" stroke={palette.stroke} strokeOpacity="0.3" strokeWidth="0.8" />
        </g>
      );
  }
}
