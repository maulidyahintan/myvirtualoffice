// Toy blocks lying scattered on the play carpet around the child's feet (action 'stomping-pointing-at-cat'),
// drawn in the child rig's coordinates (240×400, feet at y 392).
import React from 'react';

/** Side of one small toy block (rig px). */
const BLOCK_PX = 26;
const HALF_BLOCK_PX = BLOCK_PX / 2;
const CORNER_PX = 4;
const SPOT_RADIUS_PX = 5;
const SHADOW_RY_PX = 3;
/** The carpet surface the blocks lie on (rig y). */
const CARPET_Y = 392;

/** Where each block lies: centre x, how far it sits back on the carpet (px) and its turn (degrees). */
const SPOTS = [
  { x: 30, backPx: 10, angle: -16, color: '#E0504A' },
  { x: 62, backPx: 2, angle: 22, color: '#F5C842' },
  { x: 184, backPx: 4, angle: 12, color: '#4F8FD9' },
  { x: 218, backPx: 12, angle: -28, color: '#5BAE7A' },
  { x: 250, backPx: 0, angle: 38, color: '#A06BC8' },
];

/** A handful of toy blocks tumbled on the carpet, some on each side of the child. */
export const ScatteredBlocks: React.FC = () => (
  <g>
    {SPOTS.map((s) => {
      const y = CARPET_Y - s.backPx - HALF_BLOCK_PX;
      return (
        <g key={s.x}>
          <ellipse cx={s.x} cy={CARPET_Y - s.backPx} rx={HALF_BLOCK_PX} ry={SHADOW_RY_PX} fill="#000000" opacity={0.1} />
          <g transform={`translate(${s.x} ${y}) rotate(${s.angle})`}>
            <rect x={-HALF_BLOCK_PX} y={-HALF_BLOCK_PX} width={BLOCK_PX} height={BLOCK_PX} rx={CORNER_PX} fill={s.color} stroke="rgba(0,0,0,0.15)" strokeWidth={2} />
            <circle r={SPOT_RADIUS_PX} fill="#FFFFFF" opacity={0.35} />
          </g>
        </g>
      );
    })}
  </g>
);
