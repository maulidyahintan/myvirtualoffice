// Pictures for a child secretly wiping his hands with a napkin (action 'wiping-hands-with-napkin'): the dining chair
// he sits on (its back behind him, its seat over his legs), the dining table in front of him with his hands under it,
// the napkin rubbed in his front hand and the brown soil stains on his fingers that never come off.
import React from 'react';
import { napkinTwist } from './wipingHandsWithNapkin';

const WOOD = '#C98F5A';
const WOOD_DARK = '#9A6538';
const WOOD_LIGHT = '#DDA874';
const SOIL = '#7A5230';
const SOIL_LIGHT = '#946640';
const NAPKIN = '#FFFFFF';
const NAPKIN_CHECK = '#9CC3E0';
const NAPKIN_OUTLINE = '#B9C4CC';
const FLOOR_Y = 392;

/** The chair: back posts beside the shoulders, the top rail behind the neck, the seat over the thighs (rig px). */
const CHAIR = { postLeft: 50, postRight: 180, postWidth: 10, railTopY: 188, railHeight: 14, seatY: 318, seatHeight: 12, seatInset: 8 } as const;
/** The dining table: its top surface, its front edge and its legs at both ends (rig px). */
const DINING_TABLE = { surfaceY: 250, topY: 260, frontY: 272, left: -8, right: 248, legWidth: 14, legInset: 6 } as const;
/** A plate on the table, a little to the child's front side (rig px). */
const PLATE = { x: 150, y: 256, rx: 30, ry: 7 } as const;

/** Soil stains on the fingertips and palm, around the hand drawn by Arm (x, y, radius; held-item coordinates). */
const STAINS: readonly [number, number, number][] = [
  [-7, 8, 3.2],
  [-1, 11, 3.4],
  [5, 10, 3],
  [9, 5, 2.6],
  [-4, 1, 2.4],
];
/** The napkin bunched in the front hand, leaning towards the back hand (held-item coordinates, rig px). */
const NAPKIN_CENTRE = { x: -9, y: 3 } as const;

/** The chair's back posts and top rail, drawn behind the child. */
export const ChairBack: React.FC = () => (
  <g>
    {[CHAIR.postLeft, CHAIR.postRight].map((x) => (
      <rect key={x} x={x} y={CHAIR.railTopY} width={CHAIR.postWidth} height={FLOOR_Y - CHAIR.railTopY} rx={4} fill={WOOD_DARK} />
    ))}
    <rect x={CHAIR.postLeft} y={CHAIR.railTopY} width={CHAIR.postRight + CHAIR.postWidth - CHAIR.postLeft} height={CHAIR.railHeight} rx={6} fill={WOOD} stroke={WOOD_DARK} strokeWidth={2} />
  </g>
);

/** The chair's seat edge across the thighs, the legs hanging down in front of it. */
export const ChairSeat: React.FC = () => (
  <rect
    x={CHAIR.postLeft - CHAIR.seatInset}
    y={CHAIR.seatY}
    width={CHAIR.postRight + CHAIR.postWidth - CHAIR.postLeft + CHAIR.seatInset * 2}
    height={CHAIR.seatHeight}
    rx={5}
    fill={WOOD}
    stroke={WOOD_DARK}
    strokeWidth={2}
  />
);

/** The dining table in front of the child: the top hides the forearms, the hands rub underneath it. */
export const DiningTable: React.FC = () => {
  const t = DINING_TABLE;
  return (
    <g>
      {[t.left + t.legInset, t.right - t.legInset - t.legWidth].map((x) => (
        <rect key={x} x={x} y={t.frontY - 2} width={t.legWidth} height={FLOOR_Y - t.frontY + 2} rx={4} fill={WOOD_DARK} />
      ))}
      <path d={`M${t.left + 10} ${t.surfaceY} L${t.right - 10} ${t.surfaceY} L${t.right} ${t.topY} L${t.left} ${t.topY} Z`} fill={WOOD_LIGHT} stroke={WOOD_DARK} strokeWidth={2} strokeLinejoin="round" />
      <rect x={t.left} y={t.topY} width={t.right - t.left} height={t.frontY - t.topY} rx={3} fill={WOOD} stroke={WOOD_DARK} strokeWidth={2} />
      <ellipse cx={PLATE.x} cy={PLATE.y} rx={PLATE.rx} ry={PLATE.ry} fill="#F7F4EE" stroke="#C9C2B4" strokeWidth={2} />
      <ellipse cx={PLATE.x} cy={PLATE.y} rx={PLATE.rx - 8} ry={PLATE.ry - 3} fill="none" stroke={NAPKIN_CHECK} strokeWidth={1.5} />
    </g>
  );
};

/** Brown soil stains on a hand; they stay however hard the napkin rubs. */
export const SoilStains: React.FC = () => (
  <g>
    {STAINS.map(([x, y, r]) => (
      <circle key={`${x} ${y}`} cx={x} cy={y} r={r} fill={x > 0 ? SOIL : SOIL_LIGHT} opacity={0.9} />
    ))}
  </g>
);

/** The front hand: the crumpled napkin twisting as it is rubbed, the stained fingertips peeking out beside it. */
export const NapkinHand: React.FC<{ elapsed: number }> = ({ elapsed }) => (
  <g>
    <SoilStains />
    <g transform={`translate(${NAPKIN_CENTRE.x} ${NAPKIN_CENTRE.y}) rotate(${napkinTwist(elapsed)})`}>
      <path d="M-14 -8 Q-4 -13 6 -9 Q15 -6 13 3 Q12 11 2 10 Q-8 12 -13 5 Q-18 -2 -14 -8 Z" fill={NAPKIN} stroke={NAPKIN_OUTLINE} strokeWidth={1.8} strokeLinejoin="round" />
      <path d="M-10 -4 Q0 -7 9 -3 M-11 3 Q0 0 10 4" stroke={NAPKIN_CHECK} strokeWidth={1.6} fill="none" strokeLinecap="round" />
      <path d="M-5 -10 Q-2 0 -4 10 M5 -9 Q7 0 4 10" stroke={NAPKIN_CHECK} strokeWidth={1.2} fill="none" strokeLinecap="round" opacity={0.7} />
    </g>
  </g>
);
