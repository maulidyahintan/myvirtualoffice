// Mochi hopping in front of a television, standing up to pat the ball on the screen, then sitting puzzled
// (action 'pawing-at-tv-screen'). Drawn in Mochi's rig coordinates (240×400, floor at y≈392): the TV stands on a
// low cabinet on the left, Mochi a little right of its usual place, in front of the right half of the screen.
import React from 'react';
import { pawingAtTvPose, screenBallOffset, type PawingAtTvPose } from './pawingAtTv';

/** Mochi stands this far right of its usual place, in front of the screen (rig px). */
const MOCHI_SHIFT_PX = 70;
const RIG_CENTER_X = 120;
const FLOOR_Y = 392;
/** Mochi leans towards the TV around the bottom of its back (rig px). */
const LEAN_PIVOT_X = 170;

/** Cabinet under the TV (rig px) and its colors. */
const CABINET = { x: -96, y: 330, width: 212, height: 62 };
const CABINET_COLOR = '#C99A6B';
const CABINET_OUTLINE = '#9C7048';
const KNOB_COLOR = '#7A5634';
/** The TV set: frame, screen inset and colors. */
const TV = { x: -84, y: 180, width: 188, height: 150, corner: 16 };
const SCREEN_INSET_PX = 12;
const SCREEN_CORNER_PX = 10;
const TV_FRAME = '#4A4458';
const TV_OUTLINE = '#2E2A3B';
const SCREEN_SKY = '#BFE6F7';
const SCREEN_GRASS = '#8FD18A';
const SCREEN_GRASS_HEIGHT_PX = 30;
const ANTENNA_COLOR = '#6E6680';
/** The cartoon ball on the screen: resting centre (rig px), radius and colors (like Mochi's own ball). */
const BALL_X = 40;
const BALL_Y = 278;
const BALL_RADIUS_PX = 18;
const BALL_FILL = '#5FA8E8';
const BALL_OUTLINE = '#3E7FBF';
const BALL_STRIPE = '#FFE07A';
/** The ball rolls as it sways: degrees of spin per px of sideways movement. */
const BALL_SPIN_DEG_PER_PX = 6;
/** The puzzled "?" above Mochi's head (rig px) and its look. */
const QUESTION_X = MOCHI_SHIFT_PX + 150;
const QUESTION_Y = 168;
const QUESTION_FONT_PX = 40;
const QUESTION_COLOR = '#7C8BC9';
const QUESTION_OUTLINE = '#FFFFFF';
const QUESTION_OUTLINE_PX = 6;

const screenBox = {
  x: TV.x + SCREEN_INSET_PX,
  y: TV.y + SCREEN_INSET_PX,
  width: TV.width - SCREEN_INSET_PX * 2,
  height: TV.height - SCREEN_INSET_PX * 2,
};

/** The low wooden cabinet the TV stands on. */
const Cabinet: React.FC = () => (
  <g>
    <rect {...CABINET} rx={6} fill={CABINET_COLOR} stroke={CABINET_OUTLINE} strokeWidth={3} />
    <line x1={CABINET.x + CABINET.width / 2} y1={CABINET.y + 8} x2={CABINET.x + CABINET.width / 2} y2={FLOOR_Y - 8} stroke={CABINET_OUTLINE} strokeWidth={2} />
    <circle cx={CABINET.x + CABINET.width / 2 - 14} cy={CABINET.y + CABINET.height / 2} r={4} fill={KNOB_COLOR} />
    <circle cx={CABINET.x + CABINET.width / 2 + 14} cy={CABINET.y + CABINET.height / 2} r={4} fill={KNOB_COLOR} />
  </g>
);

/** The cartoon picture on the screen: sky, grass and a ball swaying gently. */
const ScreenPicture: React.FC<{ frame: number }> = ({ frame }) => {
  const ball = screenBallOffset(frame);
  const grassY = screenBox.y + screenBox.height - SCREEN_GRASS_HEIGHT_PX;
  return (
    <g>
      <rect {...screenBox} rx={SCREEN_CORNER_PX} fill={SCREEN_SKY} />
      <rect x={screenBox.x} y={grassY} width={screenBox.width} height={SCREEN_GRASS_HEIGHT_PX} fill={SCREEN_GRASS} />
      <g transform={`translate(${BALL_X + ball.dx} ${BALL_Y + ball.dy}) rotate(${ball.dx * BALL_SPIN_DEG_PER_PX})`}>
        <circle r={BALL_RADIUS_PX} fill={BALL_FILL} stroke={BALL_OUTLINE} strokeWidth={2.5} />
        <path d={`M${-BALL_RADIUS_PX} 0 Q0 -10 ${BALL_RADIUS_PX} 0`} stroke={BALL_STRIPE} strokeWidth={6} fill="none" />
        <circle cx={-6} cy={-8} r={3.5} fill="#fff" opacity={0.6} />
      </g>
    </g>
  );
};

/** A friendly old-style television with two little antennae, on its cabinet. */
const Television: React.FC<{ frame: number }> = ({ frame }) => {
  const topCenterX = TV.x + TV.width / 2;
  return (
    <g>
      <Cabinet />
      <path d={`M${topCenterX} ${TV.y} L${topCenterX - 34} ${TV.y - 40} M${topCenterX} ${TV.y} L${topCenterX + 30} ${TV.y - 44}`} stroke={ANTENNA_COLOR} strokeWidth={4} strokeLinecap="round" />
      <rect {...TV} rx={TV.corner} fill={TV_FRAME} stroke={TV_OUTLINE} strokeWidth={3} />
      <ScreenPicture frame={frame} />
      <rect {...screenBox} rx={SCREEN_CORNER_PX} fill="none" stroke={TV_OUTLINE} strokeWidth={2} />
    </g>
  );
};

function mochiTransform(pose: PawingAtTvPose): string {
  const stretch = `translate(${RIG_CENTER_X} ${FLOOR_Y}) scale(1 ${pose.scaleY}) translate(${-RIG_CENTER_X} ${-FLOOR_Y})`;
  return `translate(${MOCHI_SHIFT_PX + pose.x} ${-pose.lift}) rotate(${pose.leanDeg} ${LEAN_PIVOT_X} ${FLOOR_Y}) ${stretch}`;
}

interface MochiPawingAtTvProps {
  /** frame of the video, for the picture on the screen */
  f: number;
  /** frames since the action started */
  elapsed: number;
  /** draws the cat itself in the given pose (so this file doesn't depend on the Mochi rig) */
  renderMochi: (pose: PawingAtTvPose) => React.ReactNode;
}

/** The TV with the ball on its screen, Mochi pawing at it, and a "?" once Mochi gives up, puzzled. */
export const MochiPawingAtTv: React.FC<MochiPawingAtTvProps> = ({ f, elapsed, renderMochi }) => {
  const pose = pawingAtTvPose(elapsed);
  return (
    <g>
      <Television frame={f} />
      <g transform={mochiTransform(pose)}>{renderMochi(pose)}</g>
      <text
        x={QUESTION_X}
        y={QUESTION_Y}
        fontSize={QUESTION_FONT_PX}
        fontFamily="Fredoka, sans-serif"
        fontWeight={700}
        textAnchor="middle"
        fill={QUESTION_COLOR}
        stroke={QUESTION_OUTLINE}
        strokeWidth={QUESTION_OUTLINE_PX}
        paintOrder="stroke"
        opacity={pose.questionOpacity}
      >
        ?
      </text>
    </g>
  );
};
