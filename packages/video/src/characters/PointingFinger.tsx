import React from 'react';

/** The index finger sticks out of the round hand (rig px, measured along the arm from the palm). */
const FINGER_START_PX = 6;
const FINGER_LENGTH_PX = 22;
const FINGER_WIDTH_PX = 9;

/**
 * Index finger pointing along the forearm, for an Arm `pegang` slot (which is drawn upright): `armAngleDeg` is the
 * forearm direction (bahu + siku) and `mirrored` matches the Arm's `cermin`.
 */
export const PointingFinger: React.FC<{ armAngleDeg: number; mirrored: boolean; skin: string; outline: string }> = ({ armAngleDeg, mirrored, skin, outline }) => (
  <g transform={`rotate(${mirrored ? -armAngleDeg : armAngleDeg})`}>
    <rect
      x={-FINGER_WIDTH_PX / 2}
      y={FINGER_START_PX}
      width={FINGER_WIDTH_PX}
      height={FINGER_LENGTH_PX}
      rx={FINGER_WIDTH_PX / 2}
      fill={skin}
      stroke={outline}
      strokeWidth={2}
    />
  </g>
);
