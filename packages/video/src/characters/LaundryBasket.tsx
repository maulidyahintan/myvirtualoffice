// A plastic laundry basket full of colourful socks that Mochi, a red ribbon bow at its neck, hops into and curls up in
// (action 'jumping-into-laundry-basket'). Drawn in Mochi's rig coordinates (240×400, floor at y≈392); the fence is
// the yard's own. Once Mochi is inside it is drawn between the back and the front of the basket, so only its head
// and its tail poke out over the rim and the socks heaped on it.
import React from 'react';
import { RibbonBow } from './BasketOverFence';
import { laundryJumpPose, laundryTailWag, type LaundryJumpPose } from './laundryBasketJump';

const PLASTIC = { wall: '#8CC8E8', edge: '#4F86AD', rim: '#A9D8F2', inside: '#5E93B8', hole: '#3F6F93' } as const;
const SOCK_EDGE = '#6B5A55';
const SOCK_CUFF = '#FFFFFF';

const FLOOR_Y = 392;
const RIG_CENTER_X = 120;
const OUTLINE_PX = 2.5;

/** The basket: rim height and half-depth, top and bottom corners of its slightly tapering wall (rig px). */
const RIM_Y = 312;
const RIM_DEPTH_PX = 12;
const RIM_LEFT_X = 20;
const RIM_RIGHT_X = 220;
const BOTTOM_LEFT_X = 34;
const BOTTOM_RIGHT_X = 206;
const RIM_BAND_PX = 9;
/** Rows of oval air holes in the wall: first row, row spacing, hole spacing and size (rig px). */
const HOLE_FIRST_Y = 338;
const HOLE_ROW_PX = 24;
const HOLE_ROWS = 2;
const HOLE_SPACING_PX = 26;
const HOLE_RADIUS_X_PX = 8;
const HOLE_RADIUS_Y_PX = 5;
/** Handle slot just under the rim on each side (rig px). */
const HANDLE_Y = 322;
const HANDLE_INSET_PX = 30;
const HANDLE_HALF_WIDTH_PX = 14;
const HANDLE_HALF_HEIGHT_PX = 4;

interface Sock {
  /** where the sock sits (rig px) */
  x: number;
  y: number;
  /** tilt (degrees) */
  rotate: number;
  color: string;
}

/** Bunched socks heaped on the rim around Mochi, hiding its shoulders (the right corner stays free for the tail). */
const HEAPED_SOCKS: readonly Sock[] = [
  { x: 42, y: 306, rotate: -18, color: '#F28CB0' },
  { x: 76, y: 300, rotate: 12, color: '#FFD36E' },
  { x: 162, y: 300, rotate: -10, color: '#7FD1A8' },
];
/** Socks draped over the front of the rim, hanging down the wall. */
const HANGING_SOCKS: readonly Sock[] = [
  { x: 64, y: 330, rotate: 8, color: '#F5A25D' },
  { x: 150, y: 332, rotate: -6, color: '#6FB7F0' },
];
const HEAPED_SOCK_RADIUS_X_PX = 19;
const HEAPED_SOCK_RADIUS_Y_PX = 11;
const STRIPE_PX = 3;
/** Hanging sock: leg length and width, foot length (rig px). */
const SOCK_LEG_PX = 26;
const SOCK_WIDTH_PX = 13;
const SOCK_FOOT_PX = 12;

/** Left or right edge of the tapering basket wall at height `y` (rig px). */
function wallEdgeX(y: number, top: number, bottom: number): number {
  return top + ((y - RIM_Y) / (FLOOR_Y - RIM_Y)) * (bottom - top);
}

function holeCenters(): { x: number; y: number }[] {
  const holes: { x: number; y: number }[] = [];
  for (let row = 0; row < HOLE_ROWS; row++) {
    const y = HOLE_FIRST_Y + row * HOLE_ROW_PX;
    const left = wallEdgeX(y, RIM_LEFT_X, BOTTOM_LEFT_X) + HOLE_SPACING_PX;
    const right = wallEdgeX(y, RIM_RIGHT_X, BOTTOM_RIGHT_X) - HOLE_SPACING_PX / 2;
    for (let x = left; x < right; x += HOLE_SPACING_PX) holes.push({ x, y });
  }
  return holes;
}

const HOLES = holeCenters();
const FRONT_RIM = `M${RIM_LEFT_X} ${RIM_Y} Q${RIG_CENTER_X} ${RIM_Y + RIM_DEPTH_PX * 2} ${RIM_RIGHT_X} ${RIM_Y}`;

/** The dark inside of the basket, seen behind Mochi. */
const BasketBack: React.FC = () => (
  <ellipse cx={RIG_CENTER_X} cy={RIM_Y} rx={(RIM_RIGHT_X - RIM_LEFT_X) / 2} ry={RIM_DEPTH_PX} fill={PLASTIC.inside} stroke={PLASTIC.rim} strokeWidth={RIM_BAND_PX} />
);

/** A bunched-up sock lying on the heap, with a white stripe. */
const HeapedSock: React.FC<{ sock: Sock }> = ({ sock }) => (
  <g transform={`rotate(${sock.rotate} ${sock.x} ${sock.y})`}>
    <ellipse cx={sock.x} cy={sock.y} rx={HEAPED_SOCK_RADIUS_X_PX} ry={HEAPED_SOCK_RADIUS_Y_PX} fill={sock.color} stroke={SOCK_EDGE} strokeWidth={OUTLINE_PX} />
    <line x1={sock.x - STRIPE_PX * 2} y1={sock.y - HEAPED_SOCK_RADIUS_Y_PX + STRIPE_PX} x2={sock.x - STRIPE_PX * 2} y2={sock.y + HEAPED_SOCK_RADIUS_Y_PX - STRIPE_PX} stroke={SOCK_CUFF} strokeWidth={STRIPE_PX} strokeLinecap="round" />
  </g>
);

/** A sock hanging over the rim: a white cuff, the leg and a little foot turned sideways. */
const HangingSock: React.FC<{ sock: Sock }> = ({ sock }) => {
  const half = SOCK_WIDTH_PX / 2;
  const bottom = sock.y + SOCK_LEG_PX;
  const outline = `M${sock.x - half} ${sock.y} L${sock.x - half} ${bottom} L${sock.x + half + SOCK_FOOT_PX} ${bottom} Q${sock.x + half + SOCK_FOOT_PX} ${bottom - half} ${sock.x + half} ${bottom - half} L${sock.x + half} ${sock.y} Z`;
  return (
    <g transform={`rotate(${sock.rotate} ${sock.x} ${sock.y})`}>
      <path d={outline} fill={sock.color} stroke={SOCK_EDGE} strokeWidth={OUTLINE_PX} strokeLinejoin="round" />
      <line x1={sock.x - half} y1={sock.y + STRIPE_PX} x2={sock.x + half} y2={sock.y + STRIPE_PX} stroke={SOCK_CUFF} strokeWidth={STRIPE_PX * 2} />
    </g>
  );
};

/** The plastic front wall with air holes and handle slots, the rim, and the socks on it, in front of Mochi. */
const BasketFront: React.FC = () => (
  <g>
    <path d={`${FRONT_RIM} L${BOTTOM_RIGHT_X} ${FLOOR_Y} L${BOTTOM_LEFT_X} ${FLOOR_Y} Z`} fill={PLASTIC.wall} stroke={PLASTIC.edge} strokeWidth={OUTLINE_PX} strokeLinejoin="round" />
    {HOLES.map(({ x, y }) => (
      <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={HOLE_RADIUS_X_PX} ry={HOLE_RADIUS_Y_PX} fill={PLASTIC.hole} />
    ))}
    {[RIM_LEFT_X + HANDLE_INSET_PX, RIM_RIGHT_X - HANDLE_INSET_PX].map((x) => (
      <rect key={x} x={x - HANDLE_HALF_WIDTH_PX} y={HANDLE_Y - HANDLE_HALF_HEIGHT_PX} width={HANDLE_HALF_WIDTH_PX * 2} height={HANDLE_HALF_HEIGHT_PX * 2} rx={HANDLE_HALF_HEIGHT_PX} fill={PLASTIC.hole} />
    ))}
    <path d={FRONT_RIM} stroke={PLASTIC.rim} strokeWidth={RIM_BAND_PX} fill="none" strokeLinecap="round" />
    {HEAPED_SOCKS.map((sock) => <HeapedSock key={sock.color} sock={sock} />)}
    {HANGING_SOCKS.map((sock) => <HangingSock key={sock.color} sock={sock} />)}
  </g>
);

function bodyTransform(pose: LaundryJumpPose): string {
  return `translate(${pose.x} ${-pose.lift}) translate(${RIG_CENTER_X} ${FLOOR_Y}) scale(${pose.scaleX} ${pose.scaleY}) translate(${-RIG_CENTER_X} ${-FLOOR_Y})`;
}

interface MochiIntoLaundryBasketProps {
  /** frames since the action started */
  elapsed: number;
  /** draws the cat itself in the given pose, with the given tail swing (so this file doesn't depend on the Mochi rig) */
  renderMochi: (pose: LaundryJumpPose, tailWagDeg: number) => React.ReactNode;
}

/** Mochi trotting up to the laundry basket, hopping in and curling up among the socks. */
export const MochiIntoLaundryBasket: React.FC<MochiIntoLaundryBasketProps> = ({ elapsed, renderMochi }) => {
  const pose = laundryJumpPose(elapsed);
  const mochi = (
    <g transform={bodyTransform(pose)}>
      {renderMochi(pose, laundryTailWag(elapsed))}
      <RibbonBow headBowPx={pose.headBowPx} />
    </g>
  );
  return (
    <g>
      <BasketBack />
      {pose.insideBasket ? mochi : null}
      <BasketFront />
      {pose.insideBasket ? null : mochi}
    </g>
  );
};
