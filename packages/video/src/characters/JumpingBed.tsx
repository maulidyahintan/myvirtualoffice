// Pictures for a child jumping on the bed (action 'jumping-on-bed'), in the child's rig coordinates: the bed he
// stands on, its mattress giving under his feet, and the number he counts floating softly beside his head.
import React from 'react';
import { BED_STAND_LIFT_PX, countedNumber, mattressSink } from './jumpingOnBed';

const WOOD = { base: '#C99A6B', shade: '#A9794D' } as const;
const MATTRESS = { base: '#FBF6EA', shade: '#E4DAC4' } as const;
/** Same pink blanket and white pillow as the bed a child sleeps in. */
const BLANKET = { base: '#F2A7B5', shade: '#D98597' } as const;
const PILLOW = { base: '#FFFFFF', shade: '#DCD6CC' } as const;

/** The bed under the child, in rig px; the mattress top is where the feet stand when it lies still. */
const BED = { left: 0, right: 240, floorY: 392, mattressHeight: 30, frameHeight: 12, legWidth: 14 } as const;
const MATTRESS_TOP_Y = BED.floorY - BED_STAND_LIFT_PX;
const CORNER_RADIUS_PX = 10;
/** The pillow lies at the left end, the folded blanket at the right end (rig px). */
const PILLOW_BOX = { x: 6, width: 58, height: 22 } as const;
const BLANKET_BOX = { x: 176, width: 60, height: 14 } as const;

/** Where the counted number floats: beside the head, away from the raised arms (rig px). */
const NUMBER_SPOT = { x: 222, y: -8 } as const;
const NUMBER_BUBBLE_RADIUS_PX = 17;
const NUMBER_FONT_PX = 24;
/** The number drifts up a little as it fades in (rig px). */
const NUMBER_RISE_PX = 6;

/** The bed: wooden frame and legs, the mattress pressed down by `sink`, with a pillow and folded blanket on it. */
export const JumpingBed: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const sink = mattressSink(elapsed);
  const top = MATTRESS_TOP_Y + sink;
  const frameTop = MATTRESS_TOP_Y + BED.mattressHeight;
  const width = BED.right - BED.left;
  return (
    <g>
      <rect x={BED.left + 4} y={frameTop} width={BED.legWidth} height={BED.floorY - frameTop} fill={WOOD.shade} />
      <rect x={BED.right - BED.legWidth - 4} y={frameTop} width={BED.legWidth} height={BED.floorY - frameTop} fill={WOOD.shade} />
      <rect x={BED.left} y={frameTop - 2} width={width} height={BED.frameHeight} rx={5} fill={WOOD.base} stroke={WOOD.shade} strokeWidth={3} />
      <rect x={BED.left} y={top} width={width} height={frameTop - top} rx={CORNER_RADIUS_PX} fill={MATTRESS.base} stroke={MATTRESS.shade} strokeWidth={3} />
      <rect x={PILLOW_BOX.x} y={top - PILLOW_BOX.height + 6} width={PILLOW_BOX.width} height={PILLOW_BOX.height} rx={10} fill={PILLOW.base} stroke={PILLOW.shade} strokeWidth={3} />
      <rect x={BLANKET_BOX.x} y={top - 4} width={BLANKET_BOX.width} height={BLANKET_BOX.height} rx={6} fill={BLANKET.base} stroke={BLANKET.shade} strokeWidth={3} />
    </g>
  );
};

/** The number being counted ("1", "2", "3") in a little bubble, fading softly in and out. */
export const CountedNumber: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const count = countedNumber(elapsed);
  if (!count) return null;
  const y = NUMBER_SPOT.y - count.opacity * NUMBER_RISE_PX;
  return (
    <g transform={`translate(${NUMBER_SPOT.x} ${y})`} opacity={count.opacity}>
      <circle r={NUMBER_BUBBLE_RADIUS_PX} fill="#FFFFFF" stroke="#F3C64B" strokeWidth={3} />
      <text y={NUMBER_FONT_PX * 0.36} textAnchor="middle" fontSize={NUMBER_FONT_PX} fontWeight={800} fontFamily="sans-serif" fill="#5C7FB0">
        {count.value}
      </text>
    </g>
  );
};
