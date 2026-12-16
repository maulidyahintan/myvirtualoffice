// A tower of toy blocks beside a child (action 'blocks-collapsing') that wobbles and then tumbles down,
// the blocks landing scattered on the carpet. Drawn in the child rig's coordinates (240×400).
import React from 'react';
import { BLOCK_SIZE_PX, TOWER_BASE, TOWER_BLOCK_COUNT, blockPlacement, towerSway } from './blocksCollapse';

/** Block colours, bottom first (same toy colours as the building-blocks prop). */
const BLOCK_COLORS = ['#E0504A', '#4F8FD9', '#F5C842', '#5BAE7A', '#A06BC8'];
const HALF_BLOCK_PX = BLOCK_SIZE_PX / 2;
const CORNER_PX = 5;
const SPOT_RADIUS_PX = 7;
const SHADOW_RY_PX = 4;

const Block: React.FC<{ elapsed: number; index: number }> = ({ elapsed, index }) => {
  const b = blockPlacement(elapsed, index);
  return (
    <g transform={`translate(${b.x} ${b.y}) rotate(${b.angle})`}>
      <rect
        x={-HALF_BLOCK_PX}
        y={-HALF_BLOCK_PX}
        width={BLOCK_SIZE_PX}
        height={BLOCK_SIZE_PX}
        rx={CORNER_PX}
        fill={BLOCK_COLORS[index % BLOCK_COLORS.length]}
        stroke="rgba(0,0,0,0.15)"
        strokeWidth={2}
      />
      <circle r={SPOT_RADIUS_PX} fill="#FFFFFF" opacity={0.35} />
    </g>
  );
};

export const BlockTower: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const blocks = Array.from({ length: TOWER_BLOCK_COUNT }, (_, i) => i);
  return (
    <g>
      {blocks.map((i) => (
        <ellipse key={`shadow-${i}`} cx={blockPlacement(elapsed, i).x} cy={TOWER_BASE.y} rx={HALF_BLOCK_PX} ry={SHADOW_RY_PX} fill="#000000" opacity={0.1} />
      ))}
      <g transform={`rotate(${towerSway(elapsed)} ${TOWER_BASE.x} ${TOWER_BASE.y})`}>
        {blocks.map((i) => (
          <Block key={i} elapsed={elapsed} index={i} />
        ))}
      </g>
    </g>
  );
};
