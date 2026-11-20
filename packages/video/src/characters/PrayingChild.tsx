// A child performing the prayer seen from the side on a prayer mat, facing the qibla on the right, so standing,
// bowing, prostrating and sitting read clearly (the front view could only crouch). Drawn from salahMotion.
import React from 'react';
import type { ChildPalette } from './Mamas';
import { salahSkeleton, type Point } from './salahMotion';

const HEAD_RADIUS = 64;
const TORSO_WIDTH_PX = 70;
/** The shirt ends a little above the hips, so the legs (and the raised hips in sujud) show. */
const SHIRT_HEM_FROM_HIP_PX = 22;
const LEG_WIDTH_PX = 28;
const SLEEVE_WIDTH_PX = 22;
const HAND_RADIUS = 11;
/** The far arm and leg sit a little behind and above the near ones. */
const FAR_OFFSET: Point = { x: -6, y: -4 };
const MAT = { x: -10, width: 270, y: 386, height: 10 };

const shifted = (a: Point, by: Point): Point => ({ x: a.x + by.x, y: a.y + by.y });
const limb = (points: Point[]) => points.map((pt, i) => `${i ? 'L' : 'M'}${pt.x} ${pt.y}`).join(' ');

const Leg: React.FC<{ hip: Point; knee: Point; ankle: Point; toe: Point; k: ChildPalette; far?: boolean }> = ({ hip, knee, ankle, toe, k, far }) => (
  <g>
    <path d={limb([hip, knee, ankle])} stroke={far ? k.celanaGelap : k.celana} strokeWidth={LEG_WIDTH_PX} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    {/* bare feet on the mat */}
    <path d={limb([ankle, toe])} stroke={far ? k.kulitGelap : k.kulit} strokeWidth={16} strokeLinecap="round" fill="none" />
  </g>
);

const Arm: React.FC<{ shoulder: Point; elbow: Point; hand: Point; k: ChildPalette; far?: boolean }> = ({ shoulder, elbow, hand, k, far }) => (
  <g>
    <path d={limb([shoulder, elbow, hand])} stroke={k.bajuGaris} strokeWidth={SLEEVE_WIDTH_PX + 4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <path d={limb([shoulder, elbow, hand])} stroke={far ? k.bajuGelap : k.lengan} strokeWidth={SLEEVE_WIDTH_PX} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <circle cx={hand.x} cy={hand.y} r={HAND_RADIUS} fill={far ? k.kulitGelap : k.kulit} />
  </g>
);

/** The head in profile (faceless): the cap on top, an ear, the hair at the back of the neck and a soft cheek. */
const ProfileHead: React.FC<{ at: Point; turnDeg: number; k: ChildPalette; id: string }> = ({ at, turnDeg, k, id }) => (
  <g transform={`translate(${at.x} ${at.y}) rotate(${turnDeg})`}>
    <defs>
      <radialGradient id={`kulit-samping-${id}`} cx="0.6" cy="0.4" r="0.75">
        <stop offset="0" stopColor={k.kulitTerang} />
        <stop offset="0.6" stopColor={k.kulit} />
        <stop offset="1" stopColor={k.kulitGelap} />
      </radialGradient>
    </defs>
    <path d={`M-58 -6 Q-66 40 -30 58 L-20 30 Z`} fill={k.rambut} />
    <circle r={HEAD_RADIUS} fill={`url(#kulit-samping-${id})`} />
    {/* nose bump towards the qibla */}
    <ellipse cx={HEAD_RADIUS - 2} cy={8} rx={8} ry={7} fill={k.kulit} />
    <ellipse cx={34} cy={24} rx={12} ry={8} fill="#F29C9C" opacity={0.35} />
    <ellipse cx={-14} cy={8} rx={10} ry={13} fill={k.kulitGelap} opacity={0.55} />
    <path d={`M-60 -14 Q-60 -52 -18 -56 L-40 -14 Z`} fill={k.rambut} />
    {/* knitted cap */}
    <path d={`M-62 -14 Q-62 -70 0 -70 Q60 -70 62 -14 Z`} fill={k.peci} />
    <path d={`M-62 -14 Q0 -24 62 -14`} stroke={k.peciGelap} strokeWidth={8} fill="none" strokeLinecap="round" />
  </g>
);

export const PrayingChild: React.FC<{ k: ChildPalette; id: string; elapsed: number; hasty: boolean }> = ({ k, id, elapsed, hasty }) => {
  const s = salahSkeleton(elapsed, hasty);
  const back = Math.hypot(s.shoulder.x - s.hip.x, s.shoulder.y - s.hip.y) || 1;
  const hem = {
    x: s.hip.x + ((s.shoulder.x - s.hip.x) * SHIRT_HEM_FROM_HIP_PX) / back,
    y: s.hip.y + ((s.shoulder.y - s.hip.y) * SHIRT_HEM_FROM_HIP_PX) / back,
  };
  const farLeg = { hip: shifted(s.hip, FAR_OFFSET), knee: shifted(s.knee, FAR_OFFSET), ankle: shifted(s.ankle, FAR_OFFSET), toe: shifted(s.toe, FAR_OFFSET) };
  return (
    <g>
      {/* prayer mat */}
      <rect x={MAT.x} y={MAT.y} width={MAT.width} height={MAT.height} rx={4} fill="#3F7D5C" />
      <rect x={MAT.x + 6} y={MAT.y + 2} width={MAT.width - 12} height={3} fill="#E8C766" opacity={0.8} />
      <Arm shoulder={shifted(s.shoulder, FAR_OFFSET)} elbow={shifted(s.elbow, FAR_OFFSET)} hand={shifted(s.hand, FAR_OFFSET)} k={k} far />
      <Leg {...farLeg} k={k} far />
      <Leg hip={s.hip} knee={s.knee} ankle={s.ankle} toe={s.toe} k={k} />
      {/* baju koko */}
      <path d={limb([hem, s.shoulder])} stroke={k.bajuGaris} strokeWidth={TORSO_WIDTH_PX + 6} strokeLinecap="round" fill="none" />
      <path d={limb([hem, s.shoulder])} stroke={k.baju} strokeWidth={TORSO_WIDTH_PX} strokeLinecap="round" fill="none" />
      <ProfileHead at={s.head} turnDeg={s.headTurnDeg} k={k} id={id} />
      <Arm shoulder={s.shoulder} elbow={s.elbow} hand={s.hand} k={k} />
    </g>
  );
};
