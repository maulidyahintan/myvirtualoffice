// The child's hand turning over while Mother checks it (action 'checking-child-hands'): drawn over the hand of the
// Arm as its held item (kept upright). It narrows as the hand turns, shows the back of the hand first and, once
// turned, the palm with chocolate smeared on the fingertips.
import React from 'react';

/** Size of the child's hand at the end of the arm (Arm: 0.58 × the 23 px arm thickness). */
const HAND_RADIUS = 13;
const HAND_RX = 12;
/** The palm sits a little below where the held item is drawn. */
const HAND_CENTRE_Y = 4;
/** Narrowest the hand gets while edge-on, so it never vanishes (share of its width). */
const MIN_WIDTH = 0.12;
const HALF_TURN = 0.5;
const CHOCOLATE = '#6B3E26';
const CHOCOLATE_LIGHT = '#8A5634';
const PALM_LIGHT = '#FFE3D0';

/** The smears on the fingertips and a small one on the palm (x, y, radius). */
const SMEARS: readonly [number, number, number][] = [
  [-7, -8, 3.4],
  [-2, -11, 3.6],
  [3, -11, 3.4],
  [8, -8, 3],
  [1, 2, 4],
];

export const ChocolateHand: React.FC<{ flip: number; skin: string; outline: string }> = ({ flip, skin, outline }) => {
  const width = Math.max(MIN_WIDTH, Math.abs(Math.cos(flip * Math.PI)));
  const palmUp = flip >= HALF_TURN;
  return (
    <g transform={`translate(0 ${HAND_CENTRE_Y}) scale(${width} 1)`}>
      <ellipse cx={0} cy={0} rx={HAND_RX} ry={HAND_RADIUS} fill={palmUp ? PALM_LIGHT : skin} stroke={outline} strokeWidth={2.5} />
      {palmUp ? (
        SMEARS.map(([x, y, r]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={r} fill={x > 0 ? CHOCOLATE : CHOCOLATE_LIGHT} opacity={0.9} />)
      ) : (
        <path d="M-7 -6 Q0 -9 7 -6" stroke={outline} strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.6} />
      )}
    </g>
  );
};
