// Mochi pats a blue toy car until it rolls under the sofa, then peeks after it (action 'pushing-toy-car').
// Drawn in Mochi's rig coordinates (240×400, floor at y≈392): the sofa stands on the left, Mochi a little to the
// right of its usual place, and the car between them is drawn behind the sofa so it vanishes under it.
import React from 'react';
import { Sofa } from './UnderSofa';
import { carX, peekPose, wheelTurn } from './pushingToyCar';

/** The sofa is moved left so its right arm ends just left of the car (rig px). */
const SOFA_SHIFT_PX = -150;
/** Mochi stands a little right of its usual place, its front paw just over the car (rig px). */
const MOCHI_SHIFT_PX = 70;
/** The car's wheels stand on the floor. */
const CAR_Y = 377;
const CAR_BODY = '#5FA8E8';
const CAR_OUTLINE = '#3E7FBF';
const CAR_WINDOW = '#D8F0FB';
const TYRE_COLOR = '#2E2A3B';
const HUBCAP_COLOR = '#C9D3DA';
const WHEEL_XS = [-14, 14];

/** A small blue toy car facing left, its wheels turned by `turn` degrees. */
const BlueToyCar: React.FC<{ x: number; turn: number }> = ({ x, turn }) => (
  <g transform={`translate(${x} ${CAR_Y}) scale(-1 1)`}>
    <path d="M-26 6 L-26 -4 Q-24 -10 -14 -10 L-8 -20 L10 -20 L18 -10 Q26 -10 26 -2 L26 6 Z" fill={CAR_BODY} stroke={CAR_OUTLINE} strokeWidth={2} strokeLinejoin="round" />
    <path d="M-6 -17 L8 -17 L13 -10 L-10 -10 Z" fill={CAR_WINDOW} />
    {WHEEL_XS.map((wx) => (
      <g key={wx} transform={`translate(${wx} 8) rotate(${-turn})`}>
        <circle r={7} fill={TYRE_COLOR} />
        <circle r={3} fill={HUBCAP_COLOR} />
        <path d="M0 -6 L0 -3" stroke={HUBCAP_COLOR} strokeWidth={2} strokeLinecap="round" />
      </g>
    ))}
  </g>
);

interface MochiPushingToyCarProps {
  /** frames since the action started */
  elapsed: number;
  /** draws the cat itself (so this file doesn't depend on the Mochi rig) */
  renderMochi: () => React.ReactNode;
}

/** The car, the sofa it rolls under, and Mochi patting it and peeking after it. */
export const MochiPushingToyCar: React.FC<MochiPushingToyCarProps> = ({ elapsed, renderMochi }) => (
  <g>
    <BlueToyCar x={carX(elapsed)} turn={wheelTurn(elapsed)} />
    <g transform={`translate(${SOFA_SHIFT_PX} 0)`}>
      <Sofa />
    </g>
    <g transform={`translate(${MOCHI_SHIFT_PX + peekPose(elapsed).x} 0)`}>{renderMochi()}</g>
  </g>
);
