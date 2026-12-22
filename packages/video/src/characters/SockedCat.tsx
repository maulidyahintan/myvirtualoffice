// Pictures for the action 'removing-sock-from-cat': Mochi sitting in front of the squatting child, first with its
// head stuck in a blue sock, then free, shaking its head and rubbing against his legs; and the sock itself, drawn
// up off the head in both hands, bunching up, then hanging from his front hand.
import React from 'react';
import type { RigProps } from './motion';
import { Mochi } from './Mochi';
import { SOCK_CAT_SCALE, SOCK_CAT_SPOT, sockBunch, sockCatPose, sockCrouchPx, sockShape } from './removingSock';

/** Point of Mochi's rig that sits on the cat spot: the middle of its feet on the floor (rig px). */
const MOCHI_FLOOR = { x: 120, y: 392 } as const;
/** Mochi's own seed, so its idle sway differs from the child's. */
const MOCHI_SEED = 5;

/** Mochi in front of the child, drawn on the floor (the child's body above it is lowered by the squat). */
export const SockedCat: React.FC<{ f: number; elapsed: number }> = ({ f, elapsed }) => {
  const pose = sockCatPose(elapsed, f);
  const rig: RigProps = {
    expression: 'calm',
    bicara: false,
    lambai: false,
    f,
    tutup: pose.eyesShut ? 1 : 0,
    mulut: { buka: 0, bulat: 0 },
    lihatX: 0,
    seed: MOCHI_SEED,
    jalan: null,
  };
  const spotX = SOCK_CAT_SPOT.x + pose.shiftPx;
  return (
    <g transform={`translate(0 ${-sockCrouchPx(elapsed)})`}>
      <g transform={`rotate(${pose.leanDeg} ${spotX} ${SOCK_CAT_SPOT.y})`}>
        <g transform={`translate(${spotX} ${SOCK_CAT_SPOT.y}) scale(${SOCK_CAT_SCALE}) translate(${-MOCHI_FLOOR.x} ${-MOCHI_FLOOR.y})`}>
          <Mochi {...rig} headBowPx={pose.headBowPx} headTiltDeg={pose.headTiltDeg} tailWagDeg={pose.tailWagDeg} />
        </g>
      </g>
      <Sock elapsed={elapsed} />
    </g>
  );
};

const SOCK = { fill: '#5B8DEF', edge: '#3A68C4', toe: '#3F72D6', cuff: '#9DBDF7', fold: '#2F5AAE' } as const;
const SOCK_EDGE_PX = 2.5;
const SOCK_CLIP_ID = 'removing-sock-shape';
/** The cuff band at the open end and the toe cap at the closed end, at full length (rig px). */
const CUFF_PX = 10;
const TOE_PX = 14;
/** Cuff and toe never take more than this share of a bunched-up sock. */
const MAX_BAND_SHARE = 1 / 3;
const CUFF_RIBS = 5;
const RIB_PX = 1.5;
const RIB_OPACITY = 0.5;
/** The two creases of a bunched sock: how far from its middle (share of its length) and how much they sag (rig px). */
const FOLD_SPREAD = 0.15;
const FOLD_SAG_PX = 4;
const FOLD_PX = 2;

/** The sock wherever it is: on the head, bunching up in the hands, or hanging from the front hand. */
export const Sock: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const { center, halfWidth, topPx, bottomPx } = sockShape(elapsed);
  const left = center.x - halfWidth;
  const right = center.x + halfWidth;
  const top = center.y - topPx;
  const bottom = center.y + bottomPx;
  const length = topPx + bottomPx;
  const round = Math.min(halfWidth, length / 2);
  const cuff = Math.min(CUFF_PX, length * MAX_BAND_SHARE);
  const toe = Math.min(TOE_PX, length * MAX_BAND_SHARE);
  const bunch = sockBunch({ center, halfWidth, topPx, bottomPx });
  const outline = `M${left} ${bottom} L${left} ${top + round} Q${left} ${top} ${left + round} ${top} L${right - round} ${top} Q${right} ${top} ${right} ${top + round} L${right} ${bottom} Z`;
  return (
    <g>
      <path d={outline} fill={SOCK.fill} stroke={SOCK.edge} strokeWidth={SOCK_EDGE_PX} strokeLinejoin="round" />
      <clipPath id={SOCK_CLIP_ID}>
        <path d={outline} />
      </clipPath>
      <g clipPath={`url(#${SOCK_CLIP_ID})`}>
        <rect x={left} y={top} width={halfWidth * 2} height={toe} fill={SOCK.toe} />
        <rect x={left} y={bottom - cuff} width={halfWidth * 2} height={cuff} fill={SOCK.cuff} />
        {Array.from({ length: CUFF_RIBS }, (_, i) => {
          const x = left + ((i + 1) * halfWidth * 2) / (CUFF_RIBS + 1);
          return <line key={i} x1={x} y1={bottom - cuff} x2={x} y2={bottom} stroke={SOCK.edge} strokeWidth={RIB_PX} opacity={RIB_OPACITY} />;
        })}
        {[-1, 1].map((side) => {
          const y = center.y + side * length * FOLD_SPREAD;
          return (
            <path key={side} d={`M${left} ${y} Q${center.x} ${y + FOLD_SAG_PX} ${right} ${y}`} stroke={SOCK.fold} strokeWidth={FOLD_PX} fill="none" opacity={bunch} />
          );
        })}
      </g>
    </g>
  );
};
