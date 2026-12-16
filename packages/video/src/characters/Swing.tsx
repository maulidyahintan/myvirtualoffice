// A wooden swing that Mochi hops onto and sits on (action 'sitting-on-swing'), in Mochi's rig coordinates
// (240×400, floor at y≈392). The frame stands still; the seat, its ropes and Mochi sway together.
import React from 'react';
import { swingHop, swingSway, tailWag } from './swingMotion';
import { tailPath } from './groomingTail';

const WOOD = { fill: '#C98A55', line: '#8A5A33' } as const;
const ROPE_COLOR = '#B9A27E';
/** Top bar the ropes hang from; the swing pivots around its middle. */
const PIVOT = { x: 120, y: 10 } as const;
const TOP_BAR = { x: -40, width: 320, height: 18 } as const;
/** Splayed frame legs, from the floor up to the top bar. */
const LEG_PATHS = ['M-70 392 L-20 14', 'M310 392 L260 14'];
const LEG_PX = 14;
const LEG_OUTLINE_PX = 20;
/** Seat plank; its top is where Mochi's feet rest. */
const SEAT = { x: 28, y: 330, width: 184, height: 16, corner: 6 } as const;
const ROPE_XS = [44, 196];
const ROPE_PX = 4;
const OUTLINE_PX = 3;

/** Tail dangling over the back of the seat (Mochi's rig px, base at the rump). */
const TAIL_BASE: readonly [number, number] = [184, 352];
const TAIL_JOINTS: readonly (readonly [number, number])[] = [TAIL_BASE, [214, 368], [224, 410], [214, 452]];
const TAIL_OUTLINE_PX = 24;
const TAIL_FUR_PX = 18;
const TAIL_D = tailPath(TAIL_JOINTS);

export interface SwingColors {
  fur: string;
  stripe: string;
}

/** Mochi's tail hanging down over the edge of the seat, wagging gently. */
export const SwingTail: React.FC<{ f: number; colors: SwingColors }> = ({ f, colors }) => (
  <g transform={`rotate(${tailWag(f)} ${TAIL_BASE[0]} ${TAIL_BASE[1]})`}>
    <path d={TAIL_D} stroke={colors.stripe} strokeWidth={TAIL_OUTLINE_PX} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d={TAIL_D} stroke={colors.fur} strokeWidth={TAIL_FUR_PX} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

/** The standing frame: two splayed legs and the top bar. */
const SwingFrame: React.FC = () => (
  <g>
    {LEG_PATHS.map((d) => (
      <g key={d}>
        <path d={d} stroke={WOOD.line} strokeWidth={LEG_OUTLINE_PX} strokeLinecap="round" />
        <path d={d} stroke={WOOD.fill} strokeWidth={LEG_PX} strokeLinecap="round" />
      </g>
    ))}
    <rect x={TOP_BAR.x} y={PIVOT.y - TOP_BAR.height / 2} width={TOP_BAR.width} height={TOP_BAR.height} rx={TOP_BAR.height / 2} fill={WOOD.fill} stroke={WOOD.line} strokeWidth={OUTLINE_PX} />
  </g>
);

/** Ropes from the top bar down to the seat plank. */
const SwingSeat: React.FC = () => (
  <g>
    {ROPE_XS.map((x) => (
      <line key={x} x1={x} y1={PIVOT.y} x2={x} y2={SEAT.y + SEAT.height / 2} stroke={ROPE_COLOR} strokeWidth={ROPE_PX} strokeLinecap="round" />
    ))}
    <rect x={SEAT.x} y={SEAT.y} width={SEAT.width} height={SEAT.height} rx={SEAT.corner} fill={WOOD.fill} stroke={WOOD.line} strokeWidth={OUTLINE_PX} />
  </g>
);

interface MochiOnSwingProps {
  /** frames since the action started */
  elapsed: number;
  /** the cat itself, drawn standing on the floor of its rig */
  children: React.ReactNode;
}

/** Mochi hopping onto the swing and sitting on its seat while it sways slowly. */
export const MochiOnSwing: React.FC<MochiOnSwingProps> = ({ elapsed, children }) => {
  const hop = swingHop(elapsed);
  return (
    <g>
      <SwingFrame />
      <g transform={`rotate(${swingSway(elapsed)} ${PIVOT.x} ${PIVOT.y})`}>
        <SwingSeat />
        <g transform={`translate(${hop.x} ${-hop.lift})`}>{children}</g>
      </g>
    </g>
  );
};
