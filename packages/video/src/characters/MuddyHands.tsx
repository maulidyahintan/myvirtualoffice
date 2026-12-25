// Pictures for Mamas wiping his muddy hands on his trousers (action 'wiping-hands-on-pants'): brown soil on the palms
// and the smudges it leaves on the trouser legs.
import React from 'react';

const SOIL = '#7A4E2A';
const SOIL_LIGHT = '#9C6B3F';
/** Leg i of the trousers starts this far right of the first one (rig px, as the legs are drawn in Mamas). */
const LEG_STEP_PX = 34;
/** Middle of the smudge on the first leg's thigh, just under the shirt's hem (rig px). */
const STAIN_X = 103;
const STAIN_Y = 338;
/** At full smudge the soil is this opaque, so the trousers still show through a little. */
const STAIN_OPACITY = 0.85;
const PALM_OPACITY = 0.8;

/** Brown smudge and the streaks of the rubbing fingers on one trouser leg (drawn inside the leg, swinging with it). */
export const PantsStain: React.FC<{ leg: number; amount: number }> = ({ leg, amount }) => {
  const x = STAIN_X + leg * LEG_STEP_PX;
  return (
    <g opacity={amount * STAIN_OPACITY}>
      <path
        d={`M${x - 9} ${STAIN_Y - 8} Q${x} ${STAIN_Y - 12} ${x + 9} ${STAIN_Y - 7} Q${x + 11} ${STAIN_Y + 4} ${x + 5} ${STAIN_Y + 10} Q${x - 2} ${STAIN_Y + 13} ${x - 8} ${STAIN_Y + 8} Q${x - 12} ${STAIN_Y} ${x - 9} ${STAIN_Y - 8} Z`}
        fill={SOIL}
      />
      {[-5, 0, 5].map((dx) => (
        <path key={dx} d={`M${x + dx} ${STAIN_Y + 6} L${x + dx} ${STAIN_Y + 15}`} stroke={SOIL_LIGHT} strokeWidth={3} strokeLinecap="round" />
      ))}
    </g>
  );
};

/** Soil on the palm, held upright in front of the hand. */
export const DirtyPalm: React.FC<{ amount: number }> = ({ amount }) => (
  <g opacity={amount * PALM_OPACITY}>
    <ellipse cx={0} cy={4} rx={7} ry={6} fill={SOIL} />
    <circle cx={-5} cy={11} r={2.2} fill={SOIL_LIGHT} />
    <circle cx={5} cy={-2} r={1.8} fill={SOIL_LIGHT} />
  </g>
);
