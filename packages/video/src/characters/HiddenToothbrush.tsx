// Picture for Mamas hiding his toothbrush under the pillow (action 'hiding-toothbrush-under-pillow'), in the
// child's rig coordinates (240×400, floor at y≈392): a low bed in front of him with a soft pillow whose near end
// tips up, and the little blue toothbrush, held in the front fist or lying hidden under the pillow.
import React from 'react';
import type { Point } from './scratchingHead';
import { BRUSH_HIDDEN_PALM, MATTRESS_TOP_Y, PILLOW, PILLOW_HINGE, isBrushHidden, pillowLiftDeg } from './hidingToothbrush';

const FLOOR_Y = 392;
const COLORS = {
  frame: '#C89466',
  frameDark: '#A8774E',
  sheet: '#F4EBDD',
  sheetLine: '#D9C9B0',
  pillow: '#FFFFFF',
  pillowShade: '#E3E9F2',
  pillowLine: '#B9C3D3',
  brush: '#5BB6E8',
  brushLine: '#3E8DBA',
  bristle: '#FFFFFF',
  bristleLine: '#C9D6E0',
} as const;

/** The bed across the front of the picture (rig px). */
const BED = { left: 36, right: 240, sheetPx: 34, legWidth: 12, legInset: 10 } as const;
/** The pillow's soft corners bulge out this far (rig px). */
const PILLOW_BULGE_PX = 6;

const Bed: React.FC = () => {
  const width = BED.right - BED.left;
  const frameTop = MATTRESS_TOP_Y + BED.sheetPx;
  const legXs = [BED.left + BED.legInset, BED.right - BED.legInset - BED.legWidth];
  return (
    <g>
      {legXs.map((x) => (
        <rect key={x} x={x} y={frameTop} width={BED.legWidth} height={FLOOR_Y - frameTop} rx={3} fill={COLORS.frameDark} />
      ))}
      <rect x={BED.left} y={MATTRESS_TOP_Y} width={width} height={BED.sheetPx} rx={8} fill={COLORS.sheet} stroke={COLORS.sheetLine} strokeWidth={2.5} />
      <rect x={BED.left - 4} y={frameTop - 4} width={width + 8} height={14} rx={4} fill={COLORS.frame} stroke={COLORS.frameDark} strokeWidth={2} />
    </g>
  );
};

/** A plump pillow drawn from its far bottom corner (the hinge) to the left. */
const Pillow: React.FC<{ liftDeg: number }> = ({ liftDeg }) => {
  const w = PILLOW.length;
  const h = PILLOW.height;
  const b = PILLOW_BULGE_PX;
  const outline = `M0 0 Q${b} ${-h / 2} 0 ${-h} Q${-w / 2} ${-h - b} ${-w} ${-h} Q${-w - b} ${-h / 2} ${-w} 0 Q${-w / 2} ${b / 2} 0 0 Z`;
  return (
    <g transform={`rotate(${liftDeg} ${PILLOW_HINGE.x} ${PILLOW_HINGE.y}) translate(${PILLOW_HINGE.x} ${PILLOW_HINGE.y})`}>
      <path d={outline} fill={COLORS.pillow} stroke={COLORS.pillowLine} strokeWidth={2.5} strokeLinejoin="round" />
      <path d={`M${-w + 10} ${-6} Q${-w / 2} ${-2} -10 -6`} stroke={COLORS.pillowShade} strokeWidth={6} fill="none" strokeLinecap="round" />
    </g>
  );
};

/** The little blue toothbrush lying flat, its handle at the palm and the bristles leading to the right. */
const Toothbrush: React.FC<{ at: Point }> = ({ at }) => (
  <g transform={`translate(${at.x} ${at.y})`}>
    <rect x={-8} y={-2.5} width={40} height={5} rx={2.5} fill={COLORS.brush} stroke={COLORS.brushLine} strokeWidth={1.2} />
    <rect x={30} y={-3} width={10} height={5.5} rx={2} fill={COLORS.brush} stroke={COLORS.brushLine} strokeWidth={1} />
    <rect x={30} y={-8} width={10} height={5} rx={1.5} fill={COLORS.bristle} stroke={COLORS.bristleLine} strokeWidth={1} />
  </g>
);

/** The bed and pillow; once let go, the toothbrush lies under the pillow (drawn first, so the pillow hides it). */
export const BedWithPillow: React.FC<{ elapsed: number }> = ({ elapsed }) => (
  <g>
    <Bed />
    {isBrushHidden(elapsed) ? <Toothbrush at={BRUSH_HIDDEN_PALM} /> : null}
    <Pillow liftDeg={pillowLiftDeg(elapsed)} />
  </g>
);

/** The toothbrush in the front fist (drawn over the arms) until it is let go under the pillow. */
export const HeldToothbrush: React.FC<{ elapsed: number; palm: Point }> = ({ elapsed, palm }) =>
  isBrushHidden(elapsed) ? null : <Toothbrush at={palm} />;
