import React from 'react';
import { fluffProgress, leftGrip, pillowBend } from './pillowShake';

/** The pillow hangs from the hands: its width (corner to corner, past the hands) and height (rig px). */
const PILLOW_HALF_WIDTH = 66;
const PILLOW_HEIGHT = 64;
/** How far the bottom edge bulges at a full bend, and how much its corners follow (rig px). */
const BEND_PX = 16;
const CORNER_SWING_PX = 5;
const RIG_CENTRE_X = 120;

/** Little fluffs drifting off the pillow after the flap: start offset and drift (rig px). */
const FLUFFS = [
  { x: -52, y: 60, dx: -22, dy: 18 },
  { x: 4, y: 70, dx: 4, dy: 26 },
  { x: 50, y: 58, dx: 24, dy: 16 },
];

function pillowPath(bend: number): string {
  const w = PILLOW_HALF_WIDTH;
  const bottom = PILLOW_HEIGHT + bend * CORNER_SWING_PX;
  const belly = PILLOW_HEIGHT + 10 + bend * BEND_PX;
  return `M${-w} 4 Q0 -8 ${w} 4 Q${w + 8} ${PILLOW_HEIGHT / 2} ${w - 2} ${bottom} Q0 ${belly} ${-w + 2} ${bottom} Q${-w - 8} ${PILLOW_HEIGHT / 2} ${-w} 4 Z`;
}

/** The pillow Mamas holds by its top corners and shakes once, with a few fluffs floating off after the flap. */
export const ShakenPillow: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const top = leftGrip(elapsed).y;
  const bend = pillowBend(elapsed);
  const fluff = fluffProgress(elapsed);
  return (
    <g transform={`translate(${RIG_CENTRE_X} ${top})`}>
      <path d={pillowPath(bend)} fill="#7FB2D9" stroke="#5E93BC" strokeWidth={3} strokeLinejoin="round" />
      <path d={`M-40 ${20 + bend * 3} Q0 ${12 + bend * 6} 40 ${20 + bend * 3}`} stroke="#FFFFFF" strokeWidth={4} fill="none" opacity={0.5} strokeLinecap="round" />
      {fluff === null
        ? null
        : FLUFFS.map((p, i) => (
            <circle key={i} cx={p.x + p.dx * fluff} cy={p.y + p.dy * fluff} r={4} fill="#FFFFFF" opacity={(1 - fluff) * 0.8} />
          ))}
    </g>
  );
};
