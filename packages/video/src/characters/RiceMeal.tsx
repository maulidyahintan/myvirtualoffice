// Pictures for a child eating rice with a spoon (action 'eating-rice-right-hand'): his crossed legs behind a low
// wooden table, a plate of rice on it, and the spoon in his right hand with a little rice in its bowl.
import React from 'react';
import type { ChildPalette } from './Mamas';
import { CrossedLegs } from './BlockPlay';
import { FLOOR_Y } from './stackingBlocks';
import { PLATE, RICE, SPOON_LENGTH_PX, TABLE, riceLeft, riceOnSpoon, spoonAngle } from './eatingRice';

const WOOD = '#C98F5A';
const WOOD_DARK = '#9A6538';
const WOOD_LIGHT = '#DDA874';
const RICE_WHITE = '#FFFFFF';
const RICE_SHADE = '#ECE7DA';
/** Legs stand this far in from the table's ends (rig px). */
const LEG_INSET_PX = 14;
/** Rice grains drawn on the mound (offsets from its centre as a share of its radii). */
const GRAINS = [
  { x: -0.45, y: -0.2 },
  { x: 0.1, y: -0.5 },
  { x: 0.5, y: -0.1 },
  { x: -0.1, y: 0.1 },
];
/** The handle sticks out this far above the fist; the handle's width; the bowl's half length and half width (rig px). */
const HANDLE_ABOVE_GRIP_PX = 12;
const HANDLE_WIDTH_PX = 5;
const BOWL_HALF_LENGTH_PX = 8;
const BOWL_HALF_WIDTH_PX = 6;
/** The little heap of rice in the bowl (rig px). */
const SPOON_RICE_RX = 5;
const SPOON_RICE_RY = 4;

/** The low wooden table (meja lesehan): top, front apron and two short legs on the carpet. */
const LowTable: React.FC = () => (
  <g>
    {[TABLE.left + LEG_INSET_PX, TABLE.right - LEG_INSET_PX - TABLE.legWidth].map((x) => (
      <rect key={x} x={x} y={TABLE.apronBottomY - 2} width={TABLE.legWidth} height={FLOOR_Y - TABLE.apronBottomY + 2} rx={3} fill={WOOD_DARK} />
    ))}
    <rect x={TABLE.left} y={TABLE.frontY} width={TABLE.right - TABLE.left} height={TABLE.apronBottomY - TABLE.frontY} rx={3} fill={WOOD} stroke={WOOD_DARK} strokeWidth={2} />
    <path
      d={`M${TABLE.left + 8} ${TABLE.topY} L${TABLE.right - 8} ${TABLE.topY} L${TABLE.right} ${TABLE.frontY} L${TABLE.left} ${TABLE.frontY} Z`}
      fill={WOOD_LIGHT}
      stroke={WOOD_DARK}
      strokeWidth={2}
      strokeLinejoin="round"
    />
  </g>
);

/** The plate with a mound of white rice that gets a little smaller with every spoonful. */
const RicePlate: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const size = riceLeft(elapsed);
  const rx = RICE.rx * size;
  const ry = RICE.ry * size;
  return (
    <g>
      <ellipse cx={PLATE.x + 2} cy={PLATE.y + 3} rx={PLATE.rx} ry={PLATE.ry} fill="#000000" opacity={0.12} />
      <ellipse cx={PLATE.x} cy={PLATE.y} rx={PLATE.rx} ry={PLATE.ry} fill="#F7F4EE" stroke="#C9C2B4" strokeWidth={2} />
      <ellipse cx={PLATE.x} cy={PLATE.y} rx={PLATE.rx - 9} ry={PLATE.ry - 3} fill="none" stroke="#9CC3E0" strokeWidth={1.5} />
      <ellipse cx={RICE.x} cy={RICE.y + RICE.ry - ry} rx={rx} ry={ry} fill={RICE_WHITE} stroke={RICE_SHADE} strokeWidth={2} />
      {GRAINS.map((g) => (
        <ellipse key={`${g.x}-${g.y}`} cx={RICE.x + g.x * rx} cy={RICE.y + RICE.ry - ry + g.y * ry} rx={2} ry={1.2} fill={RICE_SHADE} />
      ))}
    </g>
  );
};

/** The crossed legs, the low table and the plate of rice in front of the child, `elapsed` frames into the action. */
export const RiceMeal: React.FC<{ k: ChildPalette; elapsed: number }> = ({ k, elapsed }) => (
  <g>
    <CrossedLegs k={k} />
    <LowTable />
    <RicePlate elapsed={elapsed} />
  </g>
);

/** The spoon in the right hand, tipped by the eating motion; (0, 0) is the grip, the bowl lies SPOON_LENGTH_PX away. */
export const RiceSpoon: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const bowlY = SPOON_LENGTH_PX;
  return (
    <g transform={`rotate(${spoonAngle(elapsed)})`}>
      <rect
        x={-HANDLE_WIDTH_PX / 2}
        y={-HANDLE_ABOVE_GRIP_PX}
        width={HANDLE_WIDTH_PX}
        height={HANDLE_ABOVE_GRIP_PX + bowlY - BOWL_HALF_LENGTH_PX}
        rx={HANDLE_WIDTH_PX / 2}
        fill="#C9CED6"
        stroke="#7C838F"
        strokeWidth={1.5}
      />
      <ellipse cx={0} cy={bowlY} rx={BOWL_HALF_WIDTH_PX} ry={BOWL_HALF_LENGTH_PX} fill="#DDE1E7" stroke="#7C838F" strokeWidth={1.5} />
      {riceOnSpoon(elapsed) ? <ellipse cx={0} cy={bowlY} rx={SPOON_RICE_RX} ry={SPOON_RICE_RY} fill={RICE_WHITE} stroke={RICE_SHADE} strokeWidth={1} /> : null}
    </g>
  );
};
