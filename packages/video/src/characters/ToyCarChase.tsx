// A little red toy car gliding over the grass with Mochi trotting after it, swatting at it and tumbling over
// (action 'chasing-toy-car-and-tumbling'). Drawn in Mochi's rig coordinates (240×400, floor at y≈392); the car is
// drawn behind the cat so the reaching paw overlaps it.
import React from 'react';
import { carX, chaseTumblePose, wheelTurn, type ChaseTumblePose } from './chasingToyCar';

const FLOOR_Y = 392;
/** Mochi tumbles over around the bottom of its left side, the way it was reaching (rig px). */
const TUMBLE_PIVOT_X = 50;
/** The car's wheels stand on the grass. */
const CAR_Y = 377;
const CAR_BODY = '#E0483E';
const CAR_OUTLINE = '#A8302A';
const CAR_WINDOW = '#D8F0FB';
const CAR_STRIPE = '#FFE07A';
const TYRE_COLOR = '#2E2A3B';
const HUBCAP_COLOR = '#C9D3DA';
const WHEEL_XS = [-14, 14];

/** A small red toy car facing left, its wheels turned by `turn` degrees. */
const RedToyCar: React.FC<{ x: number; turn: number }> = ({ x, turn }) => (
  <g transform={`translate(${x} ${CAR_Y}) scale(-1 1)`}>
    <path d="M-26 6 L-26 -4 Q-24 -10 -14 -10 L-8 -20 L10 -20 L18 -10 Q26 -10 26 -2 L26 6 Z" fill={CAR_BODY} stroke={CAR_OUTLINE} strokeWidth={2} strokeLinejoin="round" />
    <path d="M-6 -17 L8 -17 L13 -10 L-10 -10 Z" fill={CAR_WINDOW} />
    <path d="M-24 0 L24 0" stroke={CAR_STRIPE} strokeWidth={3} strokeLinecap="round" />
    {WHEEL_XS.map((wx) => (
      <g key={wx} transform={`translate(${wx} 8) rotate(${-turn})`}>
        <circle r={7} fill={TYRE_COLOR} />
        <circle r={3} fill={HUBCAP_COLOR} />
        <path d="M0 -6 L0 -3" stroke={HUBCAP_COLOR} strokeWidth={2} strokeLinecap="round" />
      </g>
    ))}
  </g>
);

function bodyTransform(pose: ChaseTumblePose): string {
  return `translate(${pose.x} ${-pose.lift}) rotate(${pose.rollDeg} ${TUMBLE_PIVOT_X} ${FLOOR_Y})`;
}

interface MochiChasingToyCarProps {
  /** frames since the action started */
  elapsed: number;
  /** draws the cat itself in the given pose (so this file doesn't depend on the Mochi rig) */
  renderMochi: (pose: ChaseTumblePose) => React.ReactNode;
}

/** The red toy car rolling away and Mochi chasing it, tumbling over and getting back up. */
export const MochiChasingToyCar: React.FC<MochiChasingToyCarProps> = ({ elapsed, renderMochi }) => {
  const pose = chaseTumblePose(elapsed);
  return (
    <g>
      <RedToyCar x={carX(elapsed)} turn={wheelTurn(elapsed)} />
      <g transform={bodyTransform(pose)}>{renderMochi(pose)}</g>
    </g>
  );
};
