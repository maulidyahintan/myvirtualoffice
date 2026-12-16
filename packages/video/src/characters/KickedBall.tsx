import React from 'react';
import { ItemArt } from '../props/ItemArt';
import { BALL_REST, impactGlow, kickedBall } from './kickingBall';

/** Ball size in the child's rig (radius 30 px), the same as the bounced ball. */
const BALL_SCALE = 1.5;
/** The impact sparkle sits at the ball's left side, where the shoe hits it (rig px), and grows to this scale. */
const IMPACT_OFFSET_X = -26;
const IMPACT_MAX_SCALE = 1.6;

/** The kicked ball (resting, then flying away and fading) and a soft sparkle where the foot hits it. */
export const KickedBall: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const ball = kickedBall(elapsed);
  const glow = impactGlow(elapsed);
  return (
    <g>
      {glow > 0 ? (
        <path
          transform={`translate(${BALL_REST.x + IMPACT_OFFSET_X} ${BALL_REST.y}) scale(${glow * IMPACT_MAX_SCALE})`}
          d="M0 -14 Q2 -2 14 0 Q2 2 0 14 Q-2 2 -14 0 Q-2 -2 0 -14 Z"
          fill="#FFE07A"
          opacity={glow}
        />
      ) : null}
      {ball.opacity > 0 ? (
        <g transform={`translate(${ball.x} ${ball.y}) rotate(${ball.spinDeg})`} opacity={ball.opacity}>
          <ItemArt id="ball" skala={BALL_SCALE} />
        </g>
      ) : null}
    </g>
  );
};
