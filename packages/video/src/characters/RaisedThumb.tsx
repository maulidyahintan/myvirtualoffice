import React from 'react';

/** The thumb stands up from the top of the fist (rig px, upright coordinates of an Arm `pegang` slot). */
const THUMB_BASE_Y = -10;
const THUMB_LENGTH_PX = 20;
const THUMB_WIDTH_PX = 10;
/** Curled fingers drawn as short creases across the front of the fist (rig px). */
const KNUCKLE_YS = [-4, 1, 6];
const KNUCKLE_HALF_WIDTH_PX = 6;

/**
 * A fist with the thumb sticking straight up, for an Arm `pegang` slot (drawn upright). `extended` (0..1) is how far
 * the thumb has come up, so it pops up as the arm rises.
 */
export const RaisedThumb: React.FC<{ extended: number; skin: string; outline: string }> = ({ extended, skin, outline }) => (
  <g>
    {KNUCKLE_YS.map((y) => (
      <path key={y} d={`M${-KNUCKLE_HALF_WIDTH_PX} ${y} Q0 ${y + 2} ${KNUCKLE_HALF_WIDTH_PX} ${y}`} stroke={outline} strokeWidth={1.5} fill="none" strokeLinecap="round" opacity={0.6} />
    ))}
    <g transform={`translate(0 ${THUMB_BASE_Y}) scale(1 ${extended})`}>
      <rect x={-THUMB_WIDTH_PX / 2} y={-THUMB_LENGTH_PX} width={THUMB_WIDTH_PX} height={THUMB_LENGTH_PX + THUMB_WIDTH_PX / 2} rx={THUMB_WIDTH_PX / 2} fill={skin} stroke={outline} strokeWidth={2} />
    </g>
  </g>
);
