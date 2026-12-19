// Picture for a child climbing carefully off the bed (action 'climbing-off-bed-carefully'), in the child's rig
// coordinates: the near end of a low bed at the child's right, and the blanket corner trailing from it to the hand.
import React from 'react';
import { BED, trailingBlanketPath } from './climbingOffBed';

const WOOD = { base: '#C99A6B', shade: '#A9794D' } as const;
const MATTRESS = { base: '#FBF6EA', shade: '#E4DAC4' } as const;
/** Same pink, dotted blanket as the one a child sleeps under. */
const BLANKET = { base: '#F2A7B5', shade: '#D98597', fold: '#FBD3DA' } as const;
/** The blanket lies over the mattress this far down its front (rig px). */
const BLANKET_OVERHANG_PX = 14;
/** Width of the trailing blanket band and of its lighter fold (rig px). */
const TRAIL_WIDTH_PX = 18;
const TRAIL_FOLD_WIDTH_PX = 7;
const LEG_WIDTH_PX = 14;
const CORNER_RADIUS_PX = 10;

/** The bed's near end: wooden legs and frame, the mattress and the blanket lying on it (behind the child). */
export const BedEdge: React.FC = () => {
  const frameTop = BED.mattressTop + BED.mattressHeight;
  const width = BED.right - BED.left;
  return (
    <g>
      <rect x={BED.left + 4} y={frameTop} width={LEG_WIDTH_PX} height={BED.legHeight} fill={WOOD.shade} />
      <rect x={BED.right - LEG_WIDTH_PX - 4} y={frameTop} width={LEG_WIDTH_PX} height={BED.legHeight} fill={WOOD.shade} />
      <rect x={BED.left} y={frameTop - 6} width={width} height={14} rx={5} fill={WOOD.base} stroke={WOOD.shade} strokeWidth={3} />
      <rect x={BED.left} y={BED.mattressTop} width={width} height={BED.mattressHeight} rx={CORNER_RADIUS_PX} fill={MATTRESS.base} stroke={MATTRESS.shade} strokeWidth={3} />
      <rect x={BED.left + 10} y={BED.mattressTop - 4} width={width - 10} height={BLANKET_OVERHANG_PX + 4} rx={6} fill={BLANKET.base} stroke={BLANKET.shade} strokeWidth={3} />
    </g>
  );
};

/** The blanket corner, from the mattress edge down to the hand holding it (in front of the child's body). */
export const TrailingBlanket: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const d = trailingBlanketPath(elapsed);
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke={BLANKET.shade} strokeWidth={TRAIL_WIDTH_PX + 4} />
      <path d={d} stroke={BLANKET.base} strokeWidth={TRAIL_WIDTH_PX} />
      <path d={d} stroke={BLANKET.fold} strokeWidth={TRAIL_FOLD_WIDTH_PX} opacity={0.8} />
    </g>
  );
};
