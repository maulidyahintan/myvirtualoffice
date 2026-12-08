// Picture for a child sneakily peeking into a cake box (action 'peeking-into-box-sneakily'), in the child's rig
// coordinates (240×400, floor at y≈392): a pink cake box with a little cake label on a wooden stool in front of
// him; its lid swings up round the left corner and a soft warm glow rises from the opening.
import React from 'react';
import { BOX, LID_HINGE, lidAngle, treatGlow } from './sneakyPeek';

const FLOOR_Y = 392;
const LINE_PX = 3;
const COLORS = {
  box: '#F8C9D2',
  boxShade: '#EEB0BE',
  lid: '#F29FB2',
  line: '#C9707F',
  label: '#FFF6EA',
  cake: '#B07A52',
  cream: '#FFFFFF',
  cherry: '#E2475A',
  stool: '#C89466',
  stoolDark: '#A8774E',
  glow: '#FFE39A',
} as const;

/** Wooden stool under the box (rig px). */
const STOOL_TOP = { x: BOX.left - 6, width: BOX.width + 12, height: 10 } as const;
const STOOL_LEG = { width: 9, inset: 8 } as const;
/** The lid is a little wider than the box and this thick (rig px). */
const LID_OVERHANG_PX = 3;
const LID_THICKNESS_PX = 10;
/** Round label on the front of the box with a tiny cake on it (rig px). */
const LABEL = { x: BOX.left + BOX.width / 2, y: BOX.top + BOX.height / 2 + 2, r: 13 } as const;
/** Glow above the opening (rig px). */
const GLOW = { rx: 34, ry: 12, rise: 6 } as const;

const Stool: React.FC = () => {
  const top = BOX.top + BOX.height;
  const legXs = [STOOL_TOP.x + STOOL_LEG.inset, STOOL_TOP.x + STOOL_TOP.width - STOOL_LEG.inset - STOOL_LEG.width];
  return (
    <g>
      {legXs.map((x) => (
        <rect key={x} x={x} y={top} width={STOOL_LEG.width} height={FLOOR_Y - top} rx={3} fill={COLORS.stoolDark} />
      ))}
      <rect x={STOOL_TOP.x} y={top} width={STOOL_TOP.width} height={STOOL_TOP.height} rx={4} fill={COLORS.stool} stroke={COLORS.stoolDark} strokeWidth={2} />
    </g>
  );
};

const CakeLabel: React.FC = () => (
  <g transform={`translate(${LABEL.x} ${LABEL.y})`}>
    <circle r={LABEL.r} fill={COLORS.label} stroke={COLORS.line} strokeWidth={2} />
    <rect x={-8} y={-2} width={16} height={8} rx={2} fill={COLORS.cake} />
    <path d="M-8 -2 Q-4 -6 0 -2 Q4 -6 8 -2 Z" fill={COLORS.cream} stroke={COLORS.line} strokeWidth={0.8} />
    <circle cx={0} cy={-6} r={2.4} fill={COLORS.cherry} />
  </g>
);

/** The cake box on its stool, the lid opened by the given progress of the action. */
export const CakeBox: React.FC<{ elapsed: number }> = ({ elapsed }) => (
  <g>
    <Stool />
    <ellipse cx={BOX.left + BOX.width / 2} cy={BOX.top - GLOW.rise} rx={GLOW.rx} ry={GLOW.ry} fill={COLORS.glow} opacity={treatGlow(elapsed)} />
    <rect x={BOX.left} y={BOX.top} width={BOX.width} height={BOX.height} rx={4} fill={COLORS.box} stroke={COLORS.line} strokeWidth={LINE_PX} />
    <rect x={BOX.left + LINE_PX} y={BOX.top + BOX.height - 10} width={BOX.width - 2 * LINE_PX} height={8} fill={COLORS.boxShade} />
    <CakeLabel />
    <g transform={`rotate(${-lidAngle(elapsed)} ${LID_HINGE.x} ${LID_HINGE.y})`}>
      <rect
        x={BOX.left - LID_OVERHANG_PX}
        y={BOX.top - LID_THICKNESS_PX + LINE_PX}
        width={BOX.width + 2 * LID_OVERHANG_PX}
        height={LID_THICKNESS_PX}
        rx={3}
        fill={COLORS.lid}
        stroke={COLORS.line}
        strokeWidth={LINE_PX}
      />
    </g>
  </g>
);
