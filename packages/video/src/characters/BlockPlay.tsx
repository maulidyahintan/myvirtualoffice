import React from 'react';
import type { ChildPalette } from './Mamas';
import { BLOCK_SIZE_PX, FLOOR_Y, HEAP_SLOTS, TOWER_BLOCKS, TOWER_X, heapCount, stackingState, towerBlockTop } from './stackingBlocks';

/** Bright toy-block colors, bottom of the tower first. */
const BLOCK_COLORS = ['#E0504A', '#4F8FD9', '#F5C842', '#5BAE7A', '#A06BC8', '#F28C6B'];
const HALF_BLOCK = BLOCK_SIZE_PX / 2;

/** Color of the block that ends up at `towerIndex`, so it keeps its color from heap to tower. */
const blockColor = (towerIndex: number): string => BLOCK_COLORS[towerIndex % BLOCK_COLORS.length];

/** One toy block with its top edge centered on (0, 0). */
const ToyBlock: React.FC<{ color: string }> = ({ color }) => (
  <g>
    <rect x={-HALF_BLOCK} y={0} width={BLOCK_SIZE_PX} height={BLOCK_SIZE_PX} rx={4} fill={color} stroke="rgba(0,0,0,0.18)" strokeWidth={2} />
    <rect x={-HALF_BLOCK + 3} y={3} width={BLOCK_SIZE_PX - 6} height={5} rx={2.5} fill="#FFFFFF" opacity={0.3} />
    <circle cx={0} cy={HALF_BLOCK + 2} r={5} fill="#FFFFFF" opacity={0.35} />
  </g>
);

/** Round play carpet the child sits on. */
export const PlayRug: React.FC = () => (
  <g>
    <ellipse cx={140} cy={FLOOR_Y + 2} rx={126} ry={16} fill="#E9B872" />
    <ellipse cx={140} cy={FLOOR_Y + 2} rx={108} ry={11} fill="none" stroke="#C98F4A" strokeWidth={3} strokeDasharray="10 7" />
  </g>
);

/** Legs folded cross-legged on the carpet, in front of the body. */
export const CrossedLegs: React.FC<{ k: ChildPalette }> = ({ k }) => (
  <g>
    <rect x={58} y={300} width={80} height={28} rx={14} fill={k.celana} stroke={k.garis} strokeWidth={2} transform="rotate(-4 98 314)" />
    <rect x={102} y={300} width={80} height={28} rx={14} fill={k.celanaTerang} stroke={k.garis} strokeWidth={2} transform="rotate(4 142 314)" />
    <ellipse cx={108} cy={323} rx={13} ry={7} fill={k.sandal} stroke="#D9D9D5" strokeWidth={2} />
    <ellipse cx={134} cy={323} rx={13} ry={7} fill={k.sandal} stroke="#D9D9D5" strokeWidth={2} />
  </g>
);

/**
 * The child's crossed legs, the loose blocks and the growing tower (all in front of the body), `elapsed`
 * frames after the action started.
 */
export const BlockPlay: React.FC<{ k: ChildPalette; elapsed: number }> = ({ k, elapsed }) => {
  const state = stackingState(elapsed);
  const loose = HEAP_SLOTS.slice(0, heapCount(state));
  return (
    <g>
      <CrossedLegs k={k} />
      {loose.map((s, i) => (
        <g key={`heap-${i}`} transform={`translate(${s.x} ${s.bottomY - BLOCK_SIZE_PX}) rotate(${s.tiltDeg} 0 ${HALF_BLOCK})`}>
          <ToyBlock color={blockColor(TOWER_BLOCKS - 1 - i)} />
        </g>
      ))}
      {Array.from({ length: state.placed }, (_, i) => (
        <g key={`tower-${i}`} transform={`translate(${TOWER_X} ${towerBlockTop(i)})`}>
          <ToyBlock color={blockColor(i)} />
        </g>
      ))}
    </g>
  );
};

/** The block in the front hand while it is carried to the tower (drawn upright under the palm). */
export function heldBlock(elapsed: number): React.ReactNode {
  const state = stackingState(elapsed);
  return state.holding ? <ToyBlock color={blockColor(state.placed)} /> : null;
}
