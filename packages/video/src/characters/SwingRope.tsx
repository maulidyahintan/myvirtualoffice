import React from 'react';
import { ROPE_GAP_PX, ROPE_X, SEAT_Y } from './swingRopeGrip';

/** The ropes come down from above the picture (rig px). */
const ROPE_TOP_Y = -320;
const ROPE_WIDTH_PX = 6;
const ROPE = '#7A5E44';
const ROPE_LIGHT = '#A88A68';
const SEAT_OVERHANG_PX = 14;
const SEAT_HEIGHT_PX = 16;
const SEAT = '#F5C842';
const SEAT_DARK = '#D9A82A';

/** A swing beside the child: two straight ropes hanging from above and the yellow seat between them. */
export const SwingRope: React.FC = () => {
  const farX = ROPE_X + ROPE_GAP_PX;
  return (
    <g>
      {[ROPE_X, farX].map((x) => (
        <g key={x}>
          <line x1={x} y1={ROPE_TOP_Y} x2={x} y2={SEAT_Y} stroke={ROPE} strokeWidth={ROPE_WIDTH_PX} strokeLinecap="round" />
          <line x1={x - 1} y1={ROPE_TOP_Y} x2={x - 1} y2={SEAT_Y} stroke={ROPE_LIGHT} strokeWidth={ROPE_WIDTH_PX / 3} strokeDasharray="6 6" />
        </g>
      ))}
      <rect
        x={ROPE_X - SEAT_OVERHANG_PX}
        y={SEAT_Y - SEAT_HEIGHT_PX / 2}
        width={ROPE_GAP_PX + SEAT_OVERHANG_PX * 2}
        height={SEAT_HEIGHT_PX}
        rx={6}
        fill={SEAT}
        stroke={SEAT_DARK}
        strokeWidth={3}
      />
    </g>
  );
};
