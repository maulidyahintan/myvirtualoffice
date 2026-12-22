// A garden fence and the woven basket that rises from behind it with Mochi inside, a red ribbon bow at its neck
// (action 'sitting-in-basket-with-ribbon'). Drawn in Mochi's rig coordinates (240×400, floor at y≈392). While the
// basket is behind the fence it is clipped at the floor, so it seems to come up from behind the planks.
import React, { useId } from 'react';
import { basketPose, basketTailSway, proudPose, type BasketPose, type ProudPose } from './sittingInBasket';

const WOOD = { plank: '#D9B47E', edge: '#A57C47', rail: '#C49A61' } as const;
const WICKER = { wall: '#C8954F', weave: '#9C6A33', rim: '#B07A3C', inside: '#7A4E25', edge: '#7A4E25' } as const;
const RIBBON = { fill: '#E0464B', edge: '#A82E33' } as const;

const FLOOR_Y = 392;
const RIG_CENTER_X = 120;
const OUTLINE_PX = 2.5;

/** The fence runs far beyond the rig on both sides (rig px). */
const FENCE_START_X = -420;
const FENCE_END_X = 660;
/** Close-set pickets so the basket stays hidden behind them (rig px). */
const PICKET_SPACING_PX = 30;
const PICKET_WIDTH_PX = 26;
const PICKET_TIP_Y = 280;
const PICKET_SHOULDER_Y = 292;
const UPPER_RAIL_Y = 312;
const LOWER_RAIL_Y = 362;
const RAIL_HEIGHT_PX = 9;

/** The basket: rim height and half-depth, top and bottom corners of its tapering wall (rig px). */
const RIM_Y = 326;
const RIM_DEPTH_PX = 14;
const RIM_LEFT_X = 28;
const RIM_RIGHT_X = 212;
const BOTTOM_LEFT_X = 44;
const BOTTOM_RIGHT_X = 196;
const RIM_BAND_PX = 10;
/** Rows of weave across the wall: first row, spacing, dash and gap (rig px). */
const WEAVE_FIRST_Y = 346;
const WEAVE_ROW_PX = 15;
const WEAVE_DASH_PX = 14;
const WEAVE_GAP_PX = 10;
const WEAVE_STROKE_PX = 5;
/** Mochi sits on a cushion inside, raised this far so its chest shows above the rim (rig px). */
const SEAT_RAISE_PX = 18;

/** Ribbon collar at Mochi's neck: band ends and sag, bow centre and loop size (rig px, before the seat raise). */
const COLLAR_Y = 280;
const COLLAR_HALF_WIDTH_PX = 40;
const COLLAR_SAG_PX = 20;
const COLLAR_STROKE_PX = 7;
const BOW_Y = 292;
const BOW_LOOP_WIDTH_PX = 20;
const BOW_LOOP_HALF_HEIGHT_PX = 11;
const BOW_KNOT_RADIUS_PX = 5;

function picketXs(): number[] {
  const xs: number[] = [];
  for (let x = FENCE_START_X; x <= FENCE_END_X; x += PICKET_SPACING_PX) xs.push(x);
  return xs;
}

const PICKETS = picketXs();

function picketPath(x: number): string {
  const half = PICKET_WIDTH_PX / 2;
  return `M${x} ${FLOOR_Y} L${x} ${PICKET_SHOULDER_Y} L${x + half} ${PICKET_TIP_Y} L${x + PICKET_WIDTH_PX} ${PICKET_SHOULDER_Y} L${x + PICKET_WIDTH_PX} ${FLOOR_Y} Z`;
}

const Fence: React.FC = () => (
  <g>
    {[UPPER_RAIL_Y, LOWER_RAIL_Y].map((y) => (
      <rect key={y} x={FENCE_START_X} y={y} width={FENCE_END_X - FENCE_START_X} height={RAIL_HEIGHT_PX} fill={WOOD.rail} stroke={WOOD.edge} strokeWidth={OUTLINE_PX} />
    ))}
    {PICKETS.map((x) => (
      <path key={x} d={picketPath(x)} fill={WOOD.plank} stroke={WOOD.edge} strokeWidth={OUTLINE_PX} strokeLinejoin="round" />
    ))}
  </g>
);

/** Left or right edge of the tapering basket wall at height `y` (rig px). */
function wallEdgeX(y: number, top: number, bottom: number): number {
  return top + ((y - RIM_Y) / (FLOOR_Y - RIM_Y)) * (bottom - top);
}

const WEAVE_ROWS = Array.from({ length: 3 }, (_, row) => WEAVE_FIRST_Y + row * WEAVE_ROW_PX);
const FRONT_RIM = `M${RIM_LEFT_X} ${RIM_Y} Q${RIG_CENTER_X} ${RIM_Y + RIM_DEPTH_PX * 2} ${RIM_RIGHT_X} ${RIM_Y}`;

/** The dark inside of the basket, seen behind Mochi. */
const BasketBack: React.FC = () => (
  <ellipse cx={RIG_CENTER_X} cy={RIM_Y} rx={(RIM_RIGHT_X - RIM_LEFT_X) / 2} ry={RIM_DEPTH_PX} fill={WICKER.inside} stroke={WICKER.rim} strokeWidth={RIM_BAND_PX} />
);

/** The woven front wall and rim, in front of Mochi's lower body. */
const BasketFront: React.FC = () => (
  <g>
    <path d={`${FRONT_RIM} L${BOTTOM_RIGHT_X} ${FLOOR_Y} L${BOTTOM_LEFT_X} ${FLOOR_Y} Z`} fill={WICKER.wall} stroke={WICKER.edge} strokeWidth={OUTLINE_PX} strokeLinejoin="round" />
    {WEAVE_ROWS.map((y, row) => (
      <line
        key={y}
        x1={wallEdgeX(y, RIM_LEFT_X, BOTTOM_LEFT_X)}
        x2={wallEdgeX(y, RIM_RIGHT_X, BOTTOM_RIGHT_X)}
        y1={y}
        y2={y}
        stroke={WICKER.weave}
        strokeWidth={WEAVE_STROKE_PX}
        strokeDasharray={`${WEAVE_DASH_PX} ${WEAVE_GAP_PX}`}
        strokeDashoffset={row % 2 === 0 ? 0 : (WEAVE_DASH_PX + WEAVE_GAP_PX) / 2}
        strokeLinecap="round"
      />
    ))}
    <path d={FRONT_RIM} stroke={WICKER.rim} strokeWidth={RIM_BAND_PX} fill="none" strokeLinecap="round" />
  </g>
);

function bowLoop(direction: number): string {
  const tipX = RIG_CENTER_X + direction * BOW_LOOP_WIDTH_PX;
  return `M${RIG_CENTER_X} ${BOW_Y} L${tipX} ${BOW_Y - BOW_LOOP_HALF_HEIGHT_PX} Q${tipX + direction * 4} ${BOW_Y} ${tipX} ${BOW_Y + BOW_LOOP_HALF_HEIGHT_PX} Z`;
}

/** Red ribbon round Mochi's neck with a bow under the chin; follows the head. */
export const RibbonBow: React.FC<{ headBowPx: number }> = ({ headBowPx }) => (
  <g transform={`translate(0 ${headBowPx})`}>
    <path
      d={`M${RIG_CENTER_X - COLLAR_HALF_WIDTH_PX} ${COLLAR_Y} Q${RIG_CENTER_X} ${COLLAR_Y + COLLAR_SAG_PX} ${RIG_CENTER_X + COLLAR_HALF_WIDTH_PX} ${COLLAR_Y}`}
      stroke={RIBBON.fill}
      strokeWidth={COLLAR_STROKE_PX}
      fill="none"
      strokeLinecap="round"
    />
    {[-1, 1].map((direction) => (
      <path key={direction} d={bowLoop(direction)} fill={RIBBON.fill} stroke={RIBBON.edge} strokeWidth={OUTLINE_PX} strokeLinejoin="round" />
    ))}
    <circle cx={RIG_CENTER_X} cy={BOW_Y} r={BOW_KNOT_RADIUS_PX} fill={RIBBON.fill} stroke={RIBBON.edge} strokeWidth={OUTLINE_PX} />
  </g>
);

function basketTransform(pose: BasketPose): string {
  return `translate(0 ${-pose.lift}) translate(${RIG_CENTER_X} ${FLOOR_Y}) scale(${pose.scale}) translate(${-RIG_CENTER_X} ${-FLOOR_Y})`;
}

function proudTransform(proud: ProudPose): string {
  return `translate(0 ${-SEAT_RAISE_PX}) translate(${RIG_CENTER_X} ${FLOOR_Y}) scale(${proud.stretchX} ${proud.stretchY}) translate(${-RIG_CENTER_X} ${-FLOOR_Y})`;
}

export interface SeatedMochiPose {
  /** swing of the tail around its base (degrees) */
  tailWagDeg: number;
  /** head bow (rig px, negative = raised proudly) */
  headBowPx: number;
}

interface MochiInBasketProps {
  /** frames since the action started */
  elapsed: number;
  /** draws the cat itself in the given pose (so this file doesn't depend on the Mochi rig) */
  renderMochi: (pose: SeatedMochiPose) => React.ReactNode;
}

/** The basket rising from behind the fence and settling in front of it, Mochi sitting proudly inside. */
export const MochiInBasket: React.FC<MochiInBasketProps> = ({ elapsed, renderMochi }) => {
  const clipId = useId();
  const pose = basketPose(elapsed);
  const proud = proudPose(elapsed);
  const basket = (
    <g transform={basketTransform(pose)}>
      <BasketBack />
      <g transform={proudTransform(proud)}>
        {renderMochi({ tailWagDeg: basketTailSway(elapsed), headBowPx: proud.headBowPx })}
        <RibbonBow headBowPx={proud.headBowPx} />
      </g>
      <BasketFront />
    </g>
  );
  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect x={FENCE_START_X} y={-FLOOR_Y} width={FENCE_END_X - FENCE_START_X} height={FLOOR_Y * 2} />
        </clipPath>
      </defs>
      {pose.behindFence ? <g clipPath={`url(#${clipId})`}>{basket}</g> : null}
      <Fence />
      {pose.behindFence ? null : basket}
    </g>
  );
};
