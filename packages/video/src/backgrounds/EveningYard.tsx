// The yard of the house just after maghrib: the sun has set, the sky glows low in the west and a thin new
// crescent (hilal) hangs there, the house windows are lit. For stories about seeing the new moon.
import React from 'react';
import { useCurrentFrame } from 'remotion';

const W = 1920;
const H = 1080;
/** Where the new crescent hangs, low over the western horizon. */
const HILAL = { x: 640, y: 330, r: 64 };
/** How far the dark disc slides over the moon: the larger, the thinner the crescent. */
const HILAL_COVER_SHIFT = 0.32;
const STARS: readonly (readonly [x: number, y: number, r: number])[] = [
  [180, 90, 4], [420, 170, 3], [900, 70, 4], [1120, 160, 3], [1340, 60, 4], [1600, 130, 3], [1820, 210, 3], [1000, 260, 2],
];
/** One slow twinkle of the stars takes this many frames (2π). */
const TWINKLE_FRAMES = 40;

const Hilal: React.FC = () => {
  const { x, y, r } = HILAL;
  return (
    <g>
      <defs>
        <mask id="hilal-senja">
          <rect x={x - r * 2} y={y - r * 2} width={r * 4} height={r * 4} fill="white" />
          <circle cx={x + r * HILAL_COVER_SHIFT} cy={y - r * 0.12} r={r} fill="black" />
        </mask>
      </defs>
      <circle cx={x} cy={y} r={r * 2.2} fill="#FFF3C4" opacity={0.08} />
      <circle cx={x} cy={y} r={r} fill="#FFF1B8" mask="url(#hilal-senja)" />
    </g>
  );
};

export const EveningYard: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <>
      <defs>
        <linearGradient id="langitSenja" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1E2752" />
          <stop offset="0.45" stopColor="#4A4C8C" />
          <stop offset="0.7" stopColor="#B5739A" />
          <stop offset="0.82" stopColor="#F2A36B" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#langitSenja)" />
      {STARS.map(([x, y, r], i) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#FFF6D6" opacity={0.5 + 0.4 * Math.sin(frame / TWINKLE_FRAMES * Math.PI * 2 + i)} />
      ))}
      <Hilal />
      {/* rumah, jendelanya menyala */}
      <rect x={1180} y={330} width={600} height={430} fill="#8C7A8E" />
      <path d="M1130 350 L1480 140 L1830 350 Z" fill="#7A3E48" />
      <rect x={1420} y={540} width={130} height={220} rx={10} fill="#5A3E33" />
      <circle cx={1530} cy={650} r={8} fill="#E8B04A" />
      {[1240, 1610].map((x) => (
        <g key={x}>
          <rect x={x - 20} y={410} width={170} height={150} rx={20} fill="#FFD98A" opacity={0.18} />
          <rect x={x} y={430} width={130} height={110} rx={8} fill="#FFD98A" stroke="#D9CBB8" strokeWidth={10} />
        </g>
      ))}
      {/* pagar */}
      {Array.from({ length: 22 }, (_, i) => (
        <path key={i} d={`M${i * 56 - 10} 820 L${i * 56 - 10} 690 L${i * 56 + 10} 670 L${i * 56 + 30} 690 L${i * 56 + 30} 820 Z`} fill="#CFC6D6" stroke="#A89DB4" strokeWidth={3} />
      ))}
      <rect y={720} width={W} height={18} fill="#CFC6D6" />
      <rect y={800} width={W} height={280} fill="#3E6A4C" />
      <path d="M1400 1080 L1460 800 L1520 800 L1600 1080 Z" fill="#8E8270" />
      {/* pohon mangga, gelap karena senja */}
      <rect x={250} y={420} width={60} height={400} rx={20} fill="#4A3428" />
      <circle cx={280} cy={380} r={170} fill="#2F5A3C" />
      <circle cx={180} cy={450} r={100} fill="#376544" />
    </>
  );
};
