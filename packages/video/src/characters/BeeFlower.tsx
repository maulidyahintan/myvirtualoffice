import React from 'react';
import type { ArmPose } from './motion';
import { beeState, FLOWER_BASE, FLOWER_HEAD, pointingFinger } from './pointingAtBee';

/** Thickness of the pointing index finger (rig px). */
const FINGER_WIDTH_PX = 8;
const FINGER_OUTLINE_PX = 2;

/** The index finger sticking out of the front fist, along the forearm. */
export const PointingFinger: React.FC<{ pose: ArmPose; skin: string; outline: string }> = ({ pose, skin, outline }) => {
  const { from, to } = pointingFinger(pose);
  const d = `M${from.x} ${from.y} L${to.x} ${to.y}`;
  return (
    <g>
      <path d={d} stroke={outline} strokeWidth={FINGER_WIDTH_PX + FINGER_OUTLINE_PX * 2} strokeLinecap="round" />
      <path d={d} stroke={skin} strokeWidth={FINGER_WIDTH_PX} strokeLinecap="round" />
    </g>
  );
};

const PETAL_ANGLES_DEG = [0, 60, 120, 180, 240, 300];
/** Petals around the flower centre (rig px). */
const PETAL_DISTANCE_PX = 13;
const PETAL_RX_PX = 8;
const PETAL_RY_PX = 12;
const CENTRE_R_PX = 8;

/** A tall garden flower standing on the floor, its stem with two leaves. */
const Flower: React.FC = () => {
  const stemHeight = FLOWER_BASE.y - FLOWER_HEAD.y;
  return (
    <g>
      <path d={`M${FLOWER_BASE.x} ${FLOWER_BASE.y} Q${FLOWER_BASE.x - 6} ${FLOWER_BASE.y - stemHeight / 2} ${FLOWER_HEAD.x} ${FLOWER_HEAD.y}`} stroke="#4E9A5A" strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d={`M${FLOWER_BASE.x - 3} ${FLOWER_BASE.y - 34} q-22 -6 -26 -22 q18 0 26 22`} fill="#5FA35A" />
      <path d={`M${FLOWER_BASE.x - 2} ${FLOWER_BASE.y - 56} q20 -8 24 -24 q-18 2 -24 24`} fill="#6DB266" />
      <g transform={`translate(${FLOWER_HEAD.x} ${FLOWER_HEAD.y})`}>
        {PETAL_ANGLES_DEG.map((a) => (
          <ellipse key={a} cx={0} cy={-PETAL_DISTANCE_PX} rx={PETAL_RX_PX} ry={PETAL_RY_PX} fill="#F7A6C1" stroke="#E4889F" strokeWidth={1.5} transform={`rotate(${a})`} />
        ))}
        <circle r={CENTRE_R_PX} fill="#FFD36E" stroke="#E9B44C" strokeWidth={1.5} />
      </g>
    </g>
  );
};

/** A small, friendly striped bee with soft see-through wings; drawn facing right. */
const Bee: React.FC<{ wingDeg: number }> = ({ wingDeg }) => (
  <g>
    <ellipse cx={-2} cy={-7} rx={5} ry={7} fill="#FFFFFF" opacity={0.75} stroke="#B9D6EA" strokeWidth={1} transform={`rotate(${-20 + wingDeg} -2 -2)`} />
    <ellipse cx={3} cy={-7} rx={4} ry={6} fill="#FFFFFF" opacity={0.6} stroke="#B9D6EA" strokeWidth={1} transform={`rotate(${15 - wingDeg} 3 -2)`} />
    <ellipse cx={0} cy={0} rx={9} ry={6.5} fill="#FFCF3F" stroke="#5A4630" strokeWidth={1.5} />
    <path d="M-3 -6 L-3 6 M2 -6.2 L2 6.2" stroke="#5A4630" strokeWidth={2.6} />
    <circle cx={8} cy={-1} r={4} fill="#5A4630" />
    <path d="M-9 0 L-12 0" stroke="#5A4630" strokeWidth={1.6} strokeLinecap="round" />
  </g>
);

/** The flower in front of the child, with the bee resting on it, then slowly circling it (behind or in front). */
export const BeeFlower: React.FC<{ f: number; elapsed: number }> = ({ f, elapsed }) => {
  const bee = beeState(elapsed, f);
  const beeArt = (
    <g transform={`translate(${bee.x} ${bee.y}) scale(${bee.facing} 1)`}>
      <Bee wingDeg={bee.wingDeg} />
    </g>
  );
  return (
    <g>
      {bee.behindFlower ? beeArt : null}
      <Flower />
      {bee.behindFlower ? null : beeArt}
    </g>
  );
};
