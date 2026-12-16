// The swing a child sits on (action 'swinging'), seen from the front: two ropes rising out of the frame, a wooden
// seat at hip height, and the child's legs over the seat that stretch out and tuck back as the swing moves.
import React from 'react';
import type { ChildPalette } from './Mamas';
import { ROPE_X, soleShare, visibleShin } from './swinging';

/** The ropes run from the seat far up out of the frame (rig px). */
const ROPE_TOP_Y = -1200;
const ROPE_WIDTH_PX = 5;
const ROPE_COLOR = '#A07A52';
const ROPE_LIGHT = '#C9A77E';
/** Wooden seat at hip height, a little wider than the ropes (rig px). */
const SEAT = { left: 22, right: 218, y: 316, height: 14 };
const WOOD = '#B77B46';
const WOOD_DARK = '#8E5A2F';
/** Thighs come towards the viewer over the seat; the knees sit at their front ends (rig px). */
const THIGH = { top: 300, width: 28, kneeY: 338 };
const LEG_X = [104, 136];
const SHOE_PX = 16;

/** The two ropes, drawn behind the child so the hands cover them where they grip. */
export const SwingRopes: React.FC = () => (
  <g>
    {[ROPE_X.left, ROPE_X.right].map((x) => (
      <g key={x}>
        <line x1={x} y1={ROPE_TOP_Y} x2={x} y2={SEAT.y} stroke={ROPE_COLOR} strokeWidth={ROPE_WIDTH_PX} strokeLinecap="round" />
        <line x1={x - 1} y1={ROPE_TOP_Y} x2={x - 1} y2={SEAT.y} stroke={ROPE_LIGHT} strokeWidth={1.5} strokeDasharray="6 8" />
      </g>
    ))}
  </g>
);

/** The wooden seat the child sits on, the ropes knotted at its ends. */
export const SwingSeat: React.FC = () => (
  <g>
    <rect x={SEAT.left} y={SEAT.y} width={SEAT.right - SEAT.left} height={SEAT.height} rx={5} fill={WOOD} stroke={WOOD_DARK} strokeWidth={2.5} />
    <line x1={SEAT.left + 8} y1={SEAT.y + 5} x2={SEAT.right - 8} y2={SEAT.y + 5} stroke="#FFFFFF" strokeWidth={2} opacity={0.2} />
    {[ROPE_X.left, ROPE_X.right].map((x) => (
      <circle key={x} cx={x} cy={SEAT.y + 2} r={5} fill={ROPE_COLOR} stroke={WOOD_DARK} strokeWidth={1.5} />
    ))}
  </g>
);

/** Legs of the seated child: thighs over the seat, shins hanging from the knees, swinging with the swing. */
export const SwingLegs: React.FC<{ k: ChildPalette; id: string; shinDeg: number }> = ({ k, id, shinDeg }) => {
  const shin = visibleShin(shinDeg);
  const sole = soleShare(shinDeg);
  return (
    <g>
      {LEG_X.map((x) => (
        <g key={x}>
          <rect x={x - THIGH.width / 2} y={THIGH.kneeY - 8} width={THIGH.width} height={shin + 8} rx={12} fill={`url(#celana-${id})`} stroke={k.garis} strokeWidth={2} />
          <g transform={`translate(${x} ${THIGH.kneeY + shin + SHOE_PX / 2})`}>
            <path d="M-21 6 Q-23 -12 -2 -14 Q19 -12 19 6 Z" fill={k.sandal} />
            <rect x={-23} y={2} width={44} height={7} rx={3.5} fill="#D9D9D5" />
            <ellipse cx={-2} cy={-3} rx={18} ry={12} fill="#D9D9D5" stroke="#BEBEB8" strokeWidth={1.5} opacity={sole} />
          </g>
          <rect x={x - THIGH.width / 2} y={THIGH.top} width={THIGH.width} height={THIGH.kneeY - THIGH.top} rx={13} fill={`url(#celana-${id})`} stroke={k.garis} strokeWidth={2} />
          <ellipse cx={x} cy={THIGH.kneeY - 4} rx={THIGH.width / 2 - 2} ry={8} fill={k.celanaTerang} />
        </g>
      ))}
    </g>
  );
};
