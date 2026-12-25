// A small ball that Mochi nudges with its head and front paw until it rolls away to the friend on the left, after
// which Mochi tumbles onto its side and sits up again (action 'pushing-ball-to-friend'). Drawn in Mochi's rig
// coordinates (240×400, floor at y≈392); the ball is drawn in front of the cat so the nudging paw meets it.
import React from 'react';
import { BALL_RADIUS_PX, ballPushPose, ballTurn, ballX, type BallPushPose } from './pushingBallToFriend';

const FLOOR_Y = 392;
/** Mochi tumbles over around the bottom of its right side, away from the ball (rig px). */
const TUMBLE_PIVOT_X = 190;
const BALL_FILL = '#5FA8E8';
const BALL_OUTLINE = '#3E7FBF';
const BALL_BAND = '#FFE07A';
const BALL_STRIPE = '#F28C8C';
const BALL_SHINE = '#FFFFFF';
const SHINE_OPACITY = 0.6;

/** The little blue ball with a yellow band, turned by `turn` degrees; the shine stays on top as it rolls. */
const RollingBall: React.FC<{ x: number; turn: number }> = ({ x, turn }) => (
  <g transform={`translate(${x} ${FLOOR_Y - BALL_RADIUS_PX})`}>
    <g transform={`rotate(${turn})`}>
      <circle r={BALL_RADIUS_PX} fill={BALL_FILL} stroke={BALL_OUTLINE} strokeWidth={2.5} />
      <path d="M-22 0 Q0 -12 22 0" stroke={BALL_BAND} strokeWidth={7} fill="none" />
      <path d="M-20 9 Q0 -3 20 9" stroke={BALL_STRIPE} strokeWidth={5} fill="none" />
    </g>
    <circle cx={-8} cy={-10} r={4} fill={BALL_SHINE} opacity={SHINE_OPACITY} />
  </g>
);

function bodyTransform(pose: BallPushPose): string {
  return `translate(${pose.x} 0) rotate(${pose.rollDeg} ${TUMBLE_PIVOT_X} ${FLOOR_Y})`;
}

interface MochiPushingBallProps {
  /** frames since the action started */
  elapsed: number;
  /** draws the cat itself in the given pose (so this file doesn't depend on the Mochi rig) */
  renderMochi: (pose: BallPushPose) => React.ReactNode;
}

/** Mochi nudging the ball until it rolls away, then tumbling over and sitting up again. */
export const MochiPushingBall: React.FC<MochiPushingBallProps> = ({ elapsed, renderMochi }) => {
  const pose = ballPushPose(elapsed);
  return (
    <g>
      <g transform={bodyTransform(pose)}>{renderMochi(pose)}</g>
      <RollingBall x={ballX(elapsed)} turn={ballTurn(elapsed)} />
    </g>
  );
};
