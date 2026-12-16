// The swing seen from the side, drawn as one picture: its wooden frame, rope and seat, Ali on it and Mamas
// pushing him ('pushing-swing'), or both boys tugging its rope from either side ('tugging-swing-rope').
import React from 'react';
import { useFriendPalette } from './Friend';
import { useMamasPalette, type ChildPalette } from './Mamas';
import { ProfileChild, type Point } from './ProfileChild';
import {
  SWING_PIVOT,
  TUG_BAR_Y,
  TUG_CENTER_X,
  TUG_SHIFT_PX,
  TUGGER_HIP_X,
  mirrorX,
  pusherSkeleton,
  riderSkeleton,
  seatAt,
  swingAngle,
  tugRopePoint,
  tugRopeTop,
  tugShift,
  tuggerSkeleton,
} from './sideSwingMotion';

const WOOD = '#A0673F';
const WOOD_DARK = '#7C4E2E';
const ROPE = '#C9B48A';
const SEAT = '#E0A23A';
const GROUND_Y = 392;
/** The frame's legs spread this far either side of the top bar (rig px). */
const FRAME_SPREAD_PX = 190;
const SEAT_WIDTH_PX = 96;
/** Front view of the tug: the posts stand this far either side of the middle; the won side of the seat lifts this much (rig px). */
const FRONT_POST_HALF_PX = 150;
const SEAT_TIP_PX = 14;
/** Each boy holds his rope this share of the way down from the bar. */
const TUG_GRIP_SHARE = 0.72;
/** The rider's legs swing forward and back with the ride, a quarter swing ahead. */
const LEG_LEAD = Math.PI / 2;

/** The A-frame behind the children: two legs from the top bar to the ground. */
const Frame: React.FC<{ top: Point }> = ({ top }) => (
  <g>
    <path d={`M${top.x - FRAME_SPREAD_PX} ${GROUND_Y} L${top.x} ${top.y - 6} L${top.x + FRAME_SPREAD_PX} ${GROUND_Y}`} stroke={WOOD} strokeWidth={18} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    <circle cx={top.x} cy={top.y - 6} r={16} fill={WOOD_DARK} />
  </g>
);

const Seat: React.FC<{ at: Point; tiltDeg: number; top: Point }> = ({ at, tiltDeg, top }) => (
  <g>
    <line x1={top.x} y1={top.y} x2={at.x} y2={at.y} stroke={ROPE} strokeWidth={6} strokeLinecap="round" />
    <g transform={`rotate(${tiltDeg} ${at.x} ${at.y})`}>
      <rect x={at.x - SEAT_WIDTH_PX / 2} y={at.y - 4} width={SEAT_WIDTH_PX} height={14} rx={6} fill={SEAT} stroke="#B97E22" strokeWidth={3} />
    </g>
  </g>
);

/** Mamas behind the swing pushing Ali's back with both hands each time it swings back to him. */
export const SidePushSwing: React.FC<{ elapsed: number; mamas: ChildPalette; ali: ChildPalette; id: string }> = ({ elapsed, mamas, ali, id }) => {
  const angle = swingAngle(elapsed);
  const legSwing = Math.sin((2 * Math.PI * elapsed) / 90 + LEG_LEAD);
  return (
    <g>
      <Frame top={SWING_PIVOT} />
      <Seat at={seatAt(angle)} tiltDeg={angle * 0.25} top={SWING_PIVOT} />
      <ProfileChild k={ali} id={`${id}-ali`} skeleton={riderSkeleton(angle, legSwing)} headwear="hair" />
      <ProfileChild k={mamas} id={`${id}-mamas`} skeleton={pusherSkeleton(elapsed)} />
    </g>
  );
};

/** The swing seen from the front for the tug: posts, top bar, a rope at each end of the tilting seat. */
const FrontSwing: React.FC<{ shiftPx: number }> = ({ shiftPx }) => {
  const left = tugRopePoint(-1, shiftPx, 1);
  const right = tugRopePoint(1, shiftPx, 1);
  // the side being won lifts a little: the seat tips
  const lift = (shiftPx / TUG_SHIFT_PX) * SEAT_TIP_PX;
  return (
    <g>
      {[-1, 1].map((side) => (
        <line key={side} x1={TUG_CENTER_X + side * FRONT_POST_HALF_PX} y1={TUG_BAR_Y} x2={TUG_CENTER_X + side * (FRONT_POST_HALF_PX + 16)} y2={GROUND_Y} stroke={WOOD} strokeWidth={18} strokeLinecap="round" />
      ))}
      <line x1={TUG_CENTER_X - FRONT_POST_HALF_PX - 10} y1={TUG_BAR_Y} x2={TUG_CENTER_X + FRONT_POST_HALF_PX + 10} y2={TUG_BAR_Y} stroke={WOOD_DARK} strokeWidth={20} strokeLinecap="round" />
      {([-1, 1] as const).map((side) => {
        const top = tugRopeTop(side);
        const end = side < 0 ? left : right;
        return <line key={side} x1={top.x} y1={top.y} x2={end.x} y2={end.y + side * lift} stroke={ROPE} strokeWidth={6} strokeLinecap="round" />;
      })}
      <line x1={left.x - 8} y1={left.y - lift} x2={right.x + 8} y2={right.y + lift} stroke={SEAT} strokeWidth={14} strokeLinecap="round" />
    </g>
  );
};

/** Mamas (left) and Ali (right) each pulling a rope of the swing towards himself; the seat tips to the stronger pull. */
export const SideSwingTug: React.FC<{ elapsed: number; mamas: ChildPalette; ali: ChildPalette; id: string }> = ({ elapsed, mamas, ali, id }) => {
  const shift = tugShift(elapsed);
  // the boy the seat is dragged towards is winning the pull just now: he leans back further
  const mamasPull = 0.5 - (0.5 * shift) / TUG_SHIFT_PX;
  const aliPull = 1 - mamasPull;
  const mamasGrip = tugRopePoint(-1, shift, TUG_GRIP_SHARE);
  const aliGrip = tugRopePoint(1, shift, TUG_GRIP_SHARE);
  return (
    <g>
      <FrontSwing shiftPx={shift} />
      <ProfileChild k={mamas} id={`${id}-mamas`} skeleton={tuggerSkeleton(TUGGER_HIP_X, mamasGrip, mamasPull)} />
      {/* Ali faces left: his pose is drawn on the left and mirrored across the middle of the swing */}
      <g transform={`translate(${2 * TUG_CENTER_X} 0) scale(-1 1)`}>
        <ProfileChild k={ali} id={`${id}-ali`} skeleton={tuggerSkeleton(TUGGER_HIP_X, mirrorX(aliGrip), aliPull)} headwear="hair" />
      </g>
    </g>
  );
};

/** Shadows of the two children and the swing on the ground. */
const Shadows: React.FC<{ xs: number[] }> = ({ xs }) => (
  <>
    {xs.map((x) => (
      <ellipse key={x} cx={x} cy={GROUND_Y} rx={64} ry={9} fill="rgba(0,0,0,0.15)" />
    ))}
  </>
);

/** The swing picture for an action, in Mamas's and Ali's colours. */
export const SideSwingPicture: React.FC<{ action: 'pushing-swing' | 'tugging-swing-rope'; elapsed: number; id: string }> = ({ action, elapsed, id }) => {
  const mamas = useMamasPalette();
  const ali = useFriendPalette();
  return action === 'pushing-swing' ? (
    <>
      <Shadows xs={[140, seatAt(swingAngle(elapsed)).x + 30]} />
      <SidePushSwing elapsed={elapsed} mamas={mamas} ali={ali} id={id} />
    </>
  ) : (
    <>
      <Shadows xs={[TUGGER_HIP_X + 20, 2 * TUG_CENTER_X - TUGGER_HIP_X - 20]} />
      <SideSwingTug elapsed={elapsed} mamas={mamas} ali={ali} id={id} />
    </>
  );
};
