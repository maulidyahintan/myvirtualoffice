// Pictures for a child about to dig in a flower pot (action 'digging-pot-with-spoon'): the little pot of soil with
// a young sprout, and the small spoon in his hand. The pot is drawn inside the child's body, so it undoes the squat.
import React from 'react';
import { POT, POT_RIM_Y, SOIL_Y, SPOON_TIP, digCrouchPx } from './diggingPotWithSpoon';
import { FLOOR_Y } from './puttingToysAway';

const RAD_TO_DEG = 180 / Math.PI;
/** The spoon leans along the vector from the grip to its tip. */
const SPOON_TILT_DEG = -Math.atan2(SPOON_TIP.x, SPOON_TIP.y) * RAD_TO_DEG;
const SPOON_LENGTH_PX = Math.hypot(SPOON_TIP.x, SPOON_TIP.y);
/** The handle sticks out this far above the fist; the bowl's half length and half width (rig px). */
const HANDLE_ABOVE_GRIP_PX = 14;
const HANDLE_WIDTH_PX = 5;
const BOWL_HALF_LENGTH_PX = 8;
const BOWL_HALF_WIDTH_PX = 6;
/** Height of the rim band and of the soil ellipse (rig px). */
const RIM_PX = 10;
const SOIL_HALF_HEIGHT_PX = 4;
/** The sprout grows on the left of the soil, away from the dig spot (rig px). */
const SPROUT_X = POT.centerX - 14;
const SPROUT_HEIGHT_PX = 22;

/** A small silver spoon; (0, 0) is the grip and the bowl's tip lies at SPOON_TIP. */
export const Spoon: React.FC = () => (
  <g transform={`rotate(${SPOON_TILT_DEG})`}>
    <rect
      x={-HANDLE_WIDTH_PX / 2}
      y={-HANDLE_ABOVE_GRIP_PX}
      width={HANDLE_WIDTH_PX}
      height={HANDLE_ABOVE_GRIP_PX + SPOON_LENGTH_PX - BOWL_HALF_LENGTH_PX}
      rx={HANDLE_WIDTH_PX / 2}
      fill="#C9CED6"
      stroke="#7C838F"
      strokeWidth={1.5}
    />
    <ellipse cx={0} cy={SPOON_LENGTH_PX - BOWL_HALF_LENGTH_PX} rx={BOWL_HALF_WIDTH_PX} ry={BOWL_HALF_LENGTH_PX} fill="#DDE1E7" stroke="#7C838F" strokeWidth={1.5} />
    <ellipse cx={-1.5} cy={SPOON_LENGTH_PX - BOWL_HALF_LENGTH_PX - 2} rx={2} ry={4} fill="#FFFFFF" opacity={0.6} />
  </g>
);

/** The young sprout: a thin stem with two round leaves, swaying very slowly. */
const Sprout: React.FC<{ f: number }> = ({ f }) => (
  <g transform={`rotate(${Math.sin(f / 50) * 3} ${SPROUT_X} ${SOIL_Y})`}>
    <path d={`M${SPROUT_X} ${SOIL_Y} Q${SPROUT_X - 2} ${SOIL_Y - 12} ${SPROUT_X} ${SOIL_Y - SPROUT_HEIGHT_PX}`} stroke="#4F8F3F" strokeWidth={3} fill="none" strokeLinecap="round" />
    <ellipse cx={SPROUT_X - 7} cy={SOIL_Y - SPROUT_HEIGHT_PX} rx={8} ry={4.5} fill="#6DB566" transform={`rotate(-25 ${SPROUT_X - 7} ${SOIL_Y - SPROUT_HEIGHT_PX})`} />
    <ellipse cx={SPROUT_X + 7} cy={SOIL_Y - SPROUT_HEIGHT_PX - 2} rx={8} ry={4.5} fill="#7CC46E" transform={`rotate(25 ${SPROUT_X + 7} ${SOIL_Y - SPROUT_HEIGHT_PX - 2})`} />
  </g>
);

/** The little terracotta pot of dark soil standing on the floor at his right, staying on the floor in the squat. */
export const SoilPot: React.FC<{ f: number; elapsed: number }> = ({ f, elapsed }) => {
  const half = POT.topWidth / 2;
  const bottomHalf = POT.bottomWidth / 2;
  return (
    <g transform={`translate(0 ${-digCrouchPx(elapsed)})`}>
      <path
        d={`M${POT.centerX - half + 4} ${POT_RIM_Y + RIM_PX} L${POT.centerX + half - 4} ${POT_RIM_Y + RIM_PX} L${POT.centerX + bottomHalf} ${FLOOR_Y} L${POT.centerX - bottomHalf} ${FLOOR_Y} Z`}
        fill="#C27C5A"
        stroke="#A0603E"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <rect x={POT.centerX - half} y={POT_RIM_Y} width={POT.topWidth} height={RIM_PX} rx={4} fill="#D48D68" stroke="#A0603E" strokeWidth={2.5} />
      <ellipse cx={POT.centerX} cy={SOIL_Y} rx={half - 6} ry={SOIL_HALF_HEIGHT_PX} fill="#6B4A33" />
      <circle cx={POT.centerX + 12} cy={SOIL_Y - 1} r={1.6} fill="#8A6440" />
      <circle cx={POT.centerX - 4} cy={SOIL_Y + 1} r={1.3} fill="#8A6440" />
      <Sprout f={f} />
    </g>
  );
};
