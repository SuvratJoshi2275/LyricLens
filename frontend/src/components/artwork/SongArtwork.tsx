import { useId, useState } from 'react';
import type { Song } from '../../types/api';
import { getGenreDefinition } from '../../themes/genreCatalogue';
import { createSeededRandom, hashString } from '../../utilities/hash';

interface SongArtworkProps {
  song: Pick<Song, 'song_id' | 'title' | 'artist' | 'genre' | 'artwork_url'>;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<SongArtworkProps['size']>, string> = {
  sm: 'w-11 h-11 rounded-[4px]',
  md: 'w-14 h-14 rounded-[5px]',
  lg: 'w-full aspect-square rounded-[6px]',
  xl: 'w-44 h-44 sm:w-52 sm:h-52 rounded-[6px]',
};

/**
 * Renders legitimate album artwork when supplied by an authorized metadata source,
 * otherwise generates a deterministic, art-directed sleeve placeholder derived from
 * (song_id, genre, title). Never claims to be official album artwork.
 */
export function SongArtwork({ song, size = 'md', className = '' }: SongArtworkProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const uid = useId().replace(/:/g, '');

  if (song.artwork_url && !imageFailed) {
    return (
      <div
        className={`relative overflow-hidden bg-[#1a1a1a] shrink-0 ${SIZE_CLASSES[size]} ${className}`}
      >
        <img
          src={song.artwork_url}
          alt={`${song.title} by ${song.artist}`}
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const genreDef = getGenreDefinition(song.genre);
  const seed = hashString(`${song.song_id}:${song.title}:${song.genre}`);
  const rand = createSeededRandom(seed);

  const deep = genreDef?.palette.canvasDeep ?? '#111317';
  const mid = genreDef?.palette.canvasMid ?? '#22262E';
  const highlight = genreDef?.palette.highlight ?? '#1DB954';
  const accent = genreDef?.palette.accent ?? '#52C47C';
  const stroke = genreDef?.palette.stroke ?? '#6F7785';

  // Choose from 6 distinct fine-art sleeve compositions deterministically per song
  const archetype = seed % 6;
  const cx = 34 + Math.round(rand() * 52);
  const cy = 28 + Math.round(rand() * 56);
  const angle = Math.round(rand() * 180);
  const bandY = 48 + Math.round(rand() * 34);

  return (
    <div
      className={`relative overflow-hidden shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
      title={`Artistic sleeve placeholder for ${song.title}`}
    >
      <svg
        viewBox="0 0 120 120"
        className="w-full h-full block"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id={`sa-bg-${uid}`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
            gradientTransform={`rotate(${angle % 90}, 0.5, 0.5)`}
          >
            <stop offset="0%" stopColor={mid} />
            <stop offset="100%" stopColor={deep} />
          </linearGradient>
          <radialGradient id={`sa-glow-${uid}`} cx={`${cx}%`} cy={`${cy}%`} r="62%">
            <stop offset="0%" stopColor={highlight} stopOpacity="0.65" />
            <stop offset="65%" stopColor={mid} stopOpacity="0.18" />
            <stop offset="100%" stopColor={deep} stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="120" height="120" fill={`url(#sa-bg-${uid})`} />
        <rect width="120" height="120" fill={`url(#sa-glow-${uid})`} />

        {archetype === 0 && (
          // Monolith prism & horizon line
          <g>
            <polygon
              points={`${24 + (seed % 18)},16 ${52 + (seed % 14)},22 ${46 + (seed % 14)},104 ${18 + (seed % 18)},96`}
              fill={deep}
              stroke={accent}
              strokeWidth="0.9"
              strokeOpacity="0.7"
            />
            <line x1="0" y1={bandY} x2="120" y2={bandY} stroke={highlight} strokeWidth="0.8" strokeOpacity="0.5" />
            <circle cx={cx} cy={cy} r="14" fill="none" stroke={accent} strokeWidth="1" strokeOpacity="0.6" />
          </g>
        )}

        {archetype === 1 && (
          // Modernist asymmetric studio blocks & sweeping arc
          <g>
            <rect x="0" y={bandY} width="120" height="120" fill={deep} opacity="0.76" />
            <rect x={14 + (seed % 26)} y="14" width="44" height="62" fill={highlight} opacity="0.65" />
            <path
              d={`M12 114 C24 ${bandY - 22}, 78 ${bandY - 18}, 112 24`}
              fill="none"
              stroke="#F5F5F5"
              strokeWidth="2.2"
              strokeOpacity="0.7"
            />
          </g>
        )}

        {archetype === 2 && (
          // Interference harmonics
          <g fill="none">
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const y = 22 + i * 14;
              return (
                <path
                  key={i}
                  d={`M-6 ${y} C32 ${y - 16 + (i % 2) * 28}, 82 ${y + 16 - (i % 2) * 24}, 126 ${y}`}
                  stroke={i % 2 === 0 ? accent : stroke}
                  strokeOpacity={0.35 + i * 0.08}
                  strokeWidth="1.15"
                />
              );
            })}
          </g>
        )}

        {archetype === 3 && (
          // Architectural fluted light beam
          <g>
            {[16, 36, 56, 76, 96].map((x, idx) => (
              <rect
                key={x}
                x={x}
                y="0"
                width="10"
                height="120"
                fill={deep}
                opacity={0.35 + (idx % 2) * 0.25}
              />
            ))}
            <polygon points="18,0 74,0 120,120 56,120" fill={highlight} opacity="0.28" />
            <circle cx={cx} cy={cy} r="22" fill="none" stroke="#F5F5F5" strokeOpacity="0.45" strokeWidth="1" />
          </g>
        )}

        {archetype === 4 && (
          // Sculptural crescent & silk wave
          <g>
            <path
              d={`M-10 ${bandY} C34 ${bandY - 26}, 82 ${bandY + 28}, 130 ${bandY - 12} L130 130 L-10 130 Z`}
              fill={deep}
              opacity="0.82"
            />
            <path
              d={`M${cx} ${cy - 18} A20 20 0 1 0 ${cx + 22} ${cy + 14} A15 15 0 1 1 ${cx} ${cy - 18} Z`}
              fill={accent}
              opacity="0.82"
            />
          </g>
        )}

        {archetype === 5 && (
          // Diagonal printmaker collage
          <g>
            <polygon points="0,0 78,0 44,120 0,120" fill={deep} opacity="0.72" />
            <polygon points="56,16 108,30 92,102 40,88" fill={highlight} opacity="0.62" />
            <line x1="16" y1="104" x2="104" y2="18" stroke="#F5F5F5" strokeOpacity="0.65" strokeWidth="1.6" />
          </g>
        )}

        {/* Fine inner sleeve hairline */}
        <rect
          x="1"
          y="1"
          width="118"
          height="118"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.08"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}
