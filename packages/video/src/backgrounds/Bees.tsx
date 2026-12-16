// Bees for stories about the bee (surah An-Nahl): a small faceless bee buzzing around a spot, a wild hive
// hanging from a branch, a garden with a hive tree, and a close-up of the honeycomb with dripping honey.
import React from 'react';
import { useCurrentFrame } from 'remotion';
import { BungaGoyang, DaunJatuh } from './Ambience';
import { beePose } from './beeFlight';

const W = 1920;
const H = 1080;
const HONEY = '#F2A81D';
const HONEY_LIGHT = '#FFD261';
const HONEY_DARK = '#C9800E';

/** One bee buzzing around (`x`, `y`): striped body, two beating wings, no face (like every character). */
export const Bee: React.FC<{ seed: number; x: number; y: number; radiusX?: number; radiusY?: number; scale?: number }> = ({
  seed,
  x,
  y,
  radiusX = 90,
  radiusY = 60,
  scale = 1,
}) => {
  const frame = useCurrentFrame();
  const pose = beePose(frame, seed, x, y, radiusX, radiusY);
  return (
    <g transform={`translate(${pose.x} ${pose.y}) scale(${pose.facing * scale} ${scale})`}>
      {/* wings */}
      <g opacity={0.75}>
        <ellipse cx={-4} cy={-14} rx={10} ry={6 + pose.wing * 8} fill="#EAF6FF" stroke="#BFD9EA" strokeWidth={1.5} transform="rotate(-20 -4 -14)" />
        <ellipse cx={6} cy={-14} rx={9} ry={5 + pose.wing * 7} fill="#F4FBFF" stroke="#BFD9EA" strokeWidth={1.5} transform="rotate(20 6 -14)" />
      </g>
      {/* striped body and a small stinger */}
      <ellipse cx={0} cy={0} rx={18} ry={12} fill="#FFC93C" stroke="#3A2E22" strokeWidth={2} />
      <path d="M-6 -11 Q-8 0 -6 11" stroke="#3A2E22" strokeWidth={4} fill="none" />
      <path d="M4 -11 Q2 0 4 11" stroke="#3A2E22" strokeWidth={4} fill="none" />
      <path d="M-18 0 L-25 2 L-18 4 Z" fill="#3A2E22" />
      <circle cx={16} cy={-1} r={8} fill="#3A2E22" />
    </g>
  );
};

/** A wild hive hanging from a branch at (`x`, `y`), honey dripping from its tip. */
export const Beehive: React.FC<{ x: number; y: number; scale?: number }> = ({ x, y, scale = 1 }) => {
  const frame = useCurrentFrame();
  const drip = (frame % 90) / 90;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x={-6} y={-20} width={12} height={26} rx={4} fill="#7A5236" />
      {[0, 1, 2, 3, 4].map((i) => (
        <ellipse key={i} cx={0} cy={18 + i * 30} rx={62 - Math.abs(i - 1.6) * 14} ry={20} fill={i % 2 ? '#E4A93A' : '#EDBB4E'} stroke="#B9822A" strokeWidth={3} />
      ))}
      <ellipse cx={0} cy={86} rx={14} ry={10} fill="#5A3A22" />
      {/* honey drop running down from the tip */}
      <ellipse cx={18} cy={150 + drip * 60} rx={6} ry={8 + drip * 3} fill={HONEY} opacity={1 - drip} />
      <path d="M12 140 Q18 150 24 140 Z" fill={HONEY} />
    </g>
  );
};

/** A sunny garden with a big tree holding a hive, bees busy around the hive and the flowers. */
export const BeeGarden: React.FC = () => (
  <>
    <defs>
      <linearGradient id="langitLebah" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#9ED8F5" />
        <stop offset="1" stopColor="#E8F7FC" />
      </linearGradient>
    </defs>
    <rect width={W} height={H} fill="url(#langitLebah)" />
    <circle cx={1680} cy={170} r={86} fill="#FFE08A" />
    <circle cx={1680} cy={170} r={130} fill="#FFE08A" opacity={0.25} />
    <ellipse cx={500} cy={1020} rx={1100} ry={300} fill="#8FCB7C" />
    <ellipse cx={1600} cy={1060} rx={900} ry={300} fill="#7BBE6A" />
    {/* the hive tree */}
    <rect x={230} y={360} width={84} height={460} rx={26} fill="#8C5E3C" />
    <path d="M300 430 Q420 400 520 420" stroke="#8C5E3C" strokeWidth={30} fill="none" strokeLinecap="round" />
    <circle cx={270} cy={300} r={210} fill="#5FA35A" />
    <circle cx={140} cy={380} r={120} fill="#6DB566" />
    <circle cx={420} cy={340} r={130} fill="#6DB566" />
    <Beehive x={480} y={440} scale={0.9} />
    {[0, 1, 2].map((i) => (
      <Bee key={`hive-${i}`} seed={i + 1} x={490} y={540} radiusX={110} radiusY={80} />
    ))}
    {/* flowers the bees visit */}
    {[640, 820, 1000, 1360, 1520, 1720].map((x, i) => (
      <BungaGoyang key={x} x={x} y={900 + (i % 2) * 40} warnaKelopak={['#F7A6C1', '#FFD36E', '#C9A6F7'][i % 3]} i={i} />
    ))}
    <DaunJatuh jumlah={4} warnaDaun="#7CBF6E" />
  </>
);

/**
 * Bees drawn in front of the characters (on the same stage and camera), buzzing just above Mamas and Mother and
 * between them: low bees by the flowers were hidden by the characters, the bushes and the subtitles.
 */
const BEES_ABOVE_CHARACTERS = [
  { seed: 7, x: 760, y: 300, radiusX: 80, radiusY: 45 },
  { seed: 8, x: 1060, y: 340, radiusX: 70, radiusY: 40 },
  { seed: 9, x: 1420, y: 300, radiusX: 80, radiusY: 45 },
];

export const BeesAboveCharacters: React.FC = () => (
  <svg viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none' }}>
    {BEES_ABOVE_CHARACTERS.map((bee) => (
      <Bee key={bee.seed} {...bee} scale={1.3} />
    ))}
  </svg>
);

const CELL_RADIUS = 58;
const CELL_COLUMNS = 21;
const CELL_ROWS = 14;

/** A hexagon of the honeycomb at (`x`, `y`). */
const cellPath = (x: number, y: number, r: number) =>
  Array.from({ length: 6 }, (_, k) => {
    const angle = (Math.PI / 3) * k + Math.PI / 6;
    return `${k ? 'L' : 'M'}${(x + r * Math.cos(angle)).toFixed(1)} ${(y + r * Math.sin(angle)).toFixed(1)}`;
  }).join(' ') + ' Z';

/** Close-up of the honeycomb: golden cells full of honey, honey dripping, bees crawling over it. */
export const Honeycomb: React.FC = () => {
  const frame = useCurrentFrame();
  const stepX = CELL_RADIUS * Math.sqrt(3);
  const stepY = CELL_RADIUS * 1.5;
  return (
    <>
      <rect width={W} height={H} fill="#8A5A1A" />
      {Array.from({ length: CELL_ROWS }, (_, row) =>
        Array.from({ length: CELL_COLUMNS }, (_, col) => {
          const x = col * stepX + (row % 2 ? stepX / 2 : 0);
          const y = row * stepY;
          const full = (row * 7 + col * 3) % 5 !== 0;
          return (
            <g key={`${row}-${col}`}>
              <path d={cellPath(x, y, CELL_RADIUS - 4)} fill={full ? HONEY : '#D9A04A'} stroke={HONEY_DARK} strokeWidth={6} />
              {full ? <ellipse cx={x - 14} cy={y - 16} rx={14} ry={8} fill={HONEY_LIGHT} opacity={0.7} /> : null}
            </g>
          );
        }),
      )}
      {/* honey dripping down */}
      {[380, 960, 1500].map((x, i) => {
        const drip = ((frame + i * 37) % 120) / 120;
        return (
          <g key={x}>
            <path d={`M${x - 16} 0 L${x + 16} 0 L${x + 6} ${120 + drip * 160} Q${x} ${140 + drip * 170} ${x - 6} ${120 + drip * 160} Z`} fill={HONEY} opacity={0.9} />
            <ellipse cx={x} cy={150 + drip * 180} rx={12} ry={16} fill={HONEY} opacity={1 - drip * 0.6} />
          </g>
        );
      })}
      <Bee seed={11} x={560} y={560} radiusX={50} radiusY={30} scale={2.2} />
      <Bee seed={12} x={1300} y={440} radiusX={60} radiusY={30} scale={2.4} />
      <Bee seed={13} x={1650} y={760} radiusX={40} radiusY={30} scale={2} />
    </>
  );
};
