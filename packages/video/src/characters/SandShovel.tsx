// The small plastic beach shovel a child shoos the waves with (action 'waving-shovel-at-waves').
import React from 'react';

/** The handle sticks out this far behind the fist and reaches this far ahead of it (rig px). */
const HANDLE_BEHIND_GRIP_PX = 8;
const HANDLE_AHEAD_PX = 26;
const HANDLE_WIDTH_PX = 6;
/** The scoop: its length and its width at the neck and at the rounded tip (rig px). */
const SCOOP_LENGTH_PX = 24;
const SCOOP_NECK_HALF_WIDTH_PX = 6;
const SCOOP_TIP_HALF_WIDTH_PX = 12;
/** The little round grip knob at the end of the handle (rig px). */
const KNOB_RADIUS_PX = 5;

const SCOOP_START = HANDLE_AHEAD_PX;
const SCOOP_END = HANDLE_AHEAD_PX + SCOOP_LENGTH_PX;
const SCOOP_PATH = [
  `M${-SCOOP_NECK_HALF_WIDTH_PX} ${SCOOP_START}`,
  `L${-SCOOP_TIP_HALF_WIDTH_PX} ${SCOOP_END - SCOOP_TIP_HALF_WIDTH_PX / 2}`,
  `Q0 ${SCOOP_END + SCOOP_TIP_HALF_WIDTH_PX / 2} ${SCOOP_TIP_HALF_WIDTH_PX} ${SCOOP_END - SCOOP_TIP_HALF_WIDTH_PX / 2}`,
  `L${SCOOP_NECK_HALF_WIDTH_PX} ${SCOOP_START} Z`,
].join(' ');

/**
 * A red-handled, yellow-scooped toy shovel; (0, 0) is the grip and it points along `angleDeg`, the arm's direction
 * from hanging down (positive = out to the screen right, the side of the front hand).
 */
export const SandShovel: React.FC<{ angleDeg: number }> = ({ angleDeg }) => (
  <g transform={`rotate(${-angleDeg})`}>
    <circle cx={0} cy={-HANDLE_BEHIND_GRIP_PX} r={KNOB_RADIUS_PX} fill="#E0524A" stroke="#A8362F" strokeWidth={1.5} />
    <rect
      x={-HANDLE_WIDTH_PX / 2}
      y={-HANDLE_BEHIND_GRIP_PX}
      width={HANDLE_WIDTH_PX}
      height={HANDLE_BEHIND_GRIP_PX + HANDLE_AHEAD_PX + 2}
      rx={HANDLE_WIDTH_PX / 2}
      fill="#E0524A"
      stroke="#A8362F"
      strokeWidth={1.5}
    />
    <path d={SCOOP_PATH} fill="#FFD23F" stroke="#C99A12" strokeWidth={2} strokeLinejoin="round" />
    <path d={`M0 ${SCOOP_START + 4} L0 ${SCOOP_END - 4}`} stroke="#C99A12" strokeWidth={1.5} strokeLinecap="round" opacity={0.6} />
  </g>
);
