// Mochi pouncing nose-first to the ground, sneezing "Hacih!", rolling over in the grass and getting up again
// (action 'sneezing-and-rolling'), in Mochi's rig coordinates (240×400, floor at y≈392).
import React from 'react';
import { sneezeRollPose, sneezeWord, type SneezeRollPose } from './sneezeRoll';

const RIG_CENTER_X = 120;
const FLOOR_Y = 392;
/** Mochi rolls over around the bottom of its right side (rig px). */
const ROLL_PIVOT_X = 190;
/** Where the "Hacih!" word appears, above and right of the head (rig px), and its look. */
const WORD_X = 176;
const WORD_Y = 150;
const WORD_FONT_PX = 34;
const WORD_COLOR = '#E8835A';
const WORD_OUTLINE = '#FFFFFF';
const WORD_OUTLINE_PX = 6;
const WORD_TILT_DEG = -8;

function bodyTransform(pose: SneezeRollPose): string {
  const squash = `translate(${RIG_CENTER_X} ${FLOOR_Y}) scale(1 ${pose.scaleY}) translate(${-RIG_CENTER_X} ${-FLOOR_Y})`;
  return `translate(0 ${-pose.lift}) rotate(${pose.rollDeg} ${ROLL_PIVOT_X} ${FLOOR_Y}) ${squash}`;
}

/** The "Hacih!" word floating up beside the head after the sneeze. */
const SneezeWordArt: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const word = sneezeWord(elapsed);
  if (!word.visible) return null;
  return (
    <text
      x={WORD_X}
      y={WORD_Y - word.rise}
      transform={`rotate(${WORD_TILT_DEG} ${WORD_X} ${WORD_Y})`}
      fontSize={WORD_FONT_PX}
      fontFamily="Fredoka, sans-serif"
      fontWeight={700}
      textAnchor="middle"
      fill={WORD_COLOR}
      stroke={WORD_OUTLINE}
      strokeWidth={WORD_OUTLINE_PX}
      paintOrder="stroke"
      opacity={word.opacity}
    >
      Hacih!
    </text>
  );
};

interface MochiSneezingProps {
  /** frames since the action started */
  elapsed: number;
  /** draws the cat itself in the given pose (so this file doesn't depend on the Mochi rig) */
  renderMochi: (pose: SneezeRollPose) => React.ReactNode;
}

/** Mochi pouncing, sneezing with its head jerking back, rolling onto its side and getting back up. */
export const MochiSneezingAndRolling: React.FC<MochiSneezingProps> = ({ elapsed, renderMochi }) => {
  const pose = sneezeRollPose(elapsed);
  return (
    <g>
      <g transform={bodyTransform(pose)}>{renderMochi(pose)}</g>
      <SneezeWordArt elapsed={elapsed} />
    </g>
  );
};
