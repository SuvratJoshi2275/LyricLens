import { useId } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { ArtisticEnvironment } from '../../types/theme';

interface ArtisticCanvasProps {
  environment: ArtisticEnvironment;
  immersive?: boolean;
  enabled?: boolean;
}

/**
 * Full-bleed dynamic artistic atmosphere layer for recommendation and song detail views.
 * Transforms composition, lighting geometry, color relationships, and analog texture
 * smoothly whenever the musical or lyrical context changes—while maintaining crisp
 * readability over dark surfaces via calibrated scrims.
 */
export function ArtisticCanvas({
  environment,
  immersive = false,
  enabled = true,
}: ArtisticCanvasProps) {
  const uid = useId().replace(/:/g, '');

  if (!enabled || environment.motif === 'neutral-lens') {
    return null;
  }

  const offset = Math.round((environment.seed - 0.5) * 90);

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={environment.id}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 overflow-hidden transition-[height] duration-500 ${
          immersive ? 'h-[620px]' : 'h-[440px]'
        }`}
      >
        {/* Multi-layered atmospheric gradient */}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(${environment.lightAngle}deg, ${environment.canvasMid} 0%, ${environment.canvasDeep} 74%, #080808 100%)`,
          }}
        />

        {/* Directional highlight aura */}
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 68% 62% at ${68 + offset * 0.15}% 18%, ${environment.highlight}3D 0%, ${environment.canvasMid}22 48%, transparent 80%)`,
          }}
        />

        {/* Compositional SVG fine-art motif layer */}
        <svg
          viewBox="0 0 1200 440"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full opacity-70"
        >
          <defs>
            <filter id={`env-grain-${uid}`}>
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.72"
                numOctaves="2"
                stitchTiles="stitch"
              />
              <feColorMatrix type="saturate" values="0" />
            </filter>
          </defs>

          {renderEnvironmentMotif(environment, offset)}

          {/* Subtle analog print texture */}
          <rect
            width="1200"
            height="440"
            filter={`url(#env-grain-${uid})`}
            opacity={environment.grainOpacity}
            style={{ mixBlendMode: 'overlay' }}
          />
        </svg>

        {/* Measured readability scrim blending seamlessly into the #080808/#121212 surface */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(8,8,8,0.12) 0%, rgba(12,12,12,0.52) 58%, rgba(18,18,18,0.96) 92%, #121212 100%)',
          }}
        />
      </motion.div>
    </AnimatePresence>
  );
}

function renderEnvironmentMotif(env: ArtisticEnvironment, offset: number) {
  switch (env.motif) {
    case 'horizon-strata':
      return (
        <g>
          <circle
            cx={880 + offset}
            cy="128"
            r="96"
            fill={env.canvasDeep}
            fillOpacity="0.6"
            stroke={env.highlight}
            strokeOpacity="0.38"
            strokeWidth="1.2"
          />
          <polygon
            points={`${640 + offset},38 ${710 + offset},52 ${688 + offset},320 ${618 + offset},302`}
            fill={env.canvasDeep}
            fillOpacity="0.45"
            stroke={env.stroke}
            strokeOpacity="0.28"
          />
          <path
            d="M0 288 Q320 256 640 282 T1200 260 L1200 440 L0 440 Z"
            fill={env.canvasDeep}
            fillOpacity="0.58"
          />
          <line x1="0" y1="274" x2="1200" y2="274" stroke={env.highlight} strokeOpacity="0.2" />
        </g>
      );

    case 'fractured-obsidian':
      return (
        <g>
          <polygon
            points={`${680 + offset},0 ${820 + offset},0 980,440 760,440`}
            fill={env.highlight}
            fillOpacity="0.16"
          />
          <polyline
            points={`${710 + offset},0 ${650 + offset},185 ${745 + offset},320 ${690 + offset},440`}
            fill="none"
            stroke={env.highlight}
            strokeWidth="1.4"
            strokeOpacity="0.45"
          />
          <polyline
            points={`${820 + offset},0 ${796 + offset},160 ${910 + offset},310 ${864 + offset},440`}
            fill="none"
            stroke={env.stroke}
            strokeWidth="1"
            strokeOpacity="0.32"
          />
        </g>
      );

    case 'modernist-planes':
      return (
        <g>
          <rect x={680 + offset} y="24" width="260" height="210" fill={env.highlight} fillOpacity="0.12" />
          <path
            d={`M${580 + offset} 440 C${580 + offset} 220, ${740 + offset} 110, 1140 96`}
            fill="none"
            stroke={env.accent}
            strokeWidth="2"
            strokeOpacity="0.32"
          />
          <line x1="0" y1="118" x2="1200" y2="118" stroke={env.stroke} strokeOpacity="0.18" />
        </g>
      );

    case 'interference-wave':
      return (
        <g fill="none">
          {[48, 86, 124, 162, 200, 238, 276, 314].map((y, idx) => (
            <path
              key={y}
              d={`M0 ${y} C320 ${y - 46 + (idx % 2) * 72}, 760 ${y + 46 - (idx % 2) * 72}, 1200 ${y}`}
              stroke={idx % 2 === 0 ? env.accent : env.stroke}
              strokeOpacity={0.14 + (idx % 3) * 0.08}
              strokeWidth="1.2"
            />
          ))}
        </g>
      );

    case 'botanical-contour':
    case 'organic-strata':
      return (
        <g fill="none">
          {[110, 152, 194, 236, 278].map((y, idx) => (
            <path
              key={y}
              d={`M-40 ${y} C260 ${y - 54}, 580 ${y + 62}, 890 ${y - 24} S1140 ${y + 24}, 1240 ${y - 12}`}
              stroke={idx % 2 === 0 ? env.highlight : env.stroke}
              strokeOpacity={0.18 + idx * 0.03}
              strokeWidth="1.3"
            />
          ))}
          <circle cx={910 + offset} cy="126" r="78" fill={env.highlight} fillOpacity="0.12" />
        </g>
      );

    case 'sculptural-fluting':
      return (
        <g>
          {Array.from({ length: 14 }).map((_, idx) => (
            <rect
              key={idx}
              x={idx * 90 + 20}
              y="0"
              width="34"
              height="440"
              fill={env.canvasDeep}
              fillOpacity="0.28"
            />
          ))}
          <polygon
            points={`${440 + offset},0 ${760 + offset},0 1120,440 720,440`}
            fill={env.highlight}
            fillOpacity="0.14"
          />
        </g>
      );

    case 'indigo-rain':
      return (
        <g>
          {Array.from({ length: 18 }).map((_, idx) => {
            const x = 60 + idx * 66 + (offset % 20);
            return (
              <line
                key={idx}
                x1={x}
                y1="0"
                x2={x - 24}
                y2="440"
                stroke={env.accent}
                strokeOpacity={0.08 + (idx % 4) * 0.05}
                strokeWidth="1"
              />
            );
          })}
          <line x1="0" y1="298" x2="1200" y2="298" stroke={env.highlight} strokeOpacity="0.24" />
        </g>
      );

    case 'xerox-cutout':
    case 'editorial-collage':
      return (
        <g>
          <polygon
            points={`0,118 1200,48 1200,176 0,236`}
            fill={env.highlight}
            fillOpacity="0.11"
          />
          <line
            x1={520 + offset}
            y1="420"
            x2={980 + offset}
            y2="16"
            stroke={env.accent}
            strokeOpacity="0.34"
            strokeWidth="2"
          />
          <rect
            x={760 + offset}
            y="44"
            width="280"
            height="190"
            fill="none"
            stroke={env.stroke}
            strokeOpacity="0.24"
          />
        </g>
      );

    case 'kinetic-chevron':
    case 'ribbon-arc':
      return (
        <g fill="none">
          <path
            d={`M-40 340 C260 110, 620 40, 1240 160`}
            stroke={env.highlight}
            strokeWidth="26"
            strokeOpacity="0.14"
          />
          <path
            d={`M120 420 C420 190, 740 120, 1240 230`}
            stroke={env.accent}
            strokeWidth="12"
            strokeOpacity="0.18"
          />
        </g>
      );

    default:
      return (
        <g>
          <path
            d={`M-40 248 C280 144, 640 330, 1240 184 L1240 440 L-40 440 Z`}
            fill={env.canvasDeep}
            fillOpacity="0.45"
          />
          <circle
            cx={880 + offset}
            cy="132"
            r="110"
            fill="none"
            stroke={env.accent}
            strokeOpacity="0.24"
            strokeWidth="1.2"
          />
        </g>
      );
  }
}
