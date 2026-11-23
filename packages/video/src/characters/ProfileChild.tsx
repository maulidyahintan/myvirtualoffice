// A child drawn from the side (facing screen right) from a simple skeleton: the prayer, pushing a swing and
// tugging its rope read clearly this way, where the front-facing rig could only crouch or cross its arms.
// Mamas wears his knitted cap, Ali his short hair; both are faceless like every character.
import React from 'react';
import type { ChildPalette } from './Mamas';

export interface Point {
  x: number;
  y: number;
}

/** Joints of a side-view child (rig px, feet on y≈390). The far arm and leg may differ from the near ones. */
export interface ProfileSkeleton {
  hip: Point;
  knee: Point;
  ankle: Point;
  toe: Point;
  shoulder: Point;
  elbow: Point;
  hand: Point;
  head: Point;
  /** How far the head is turned from upright (degrees, clockwise = forward). */
  headTurnDeg: number;
  farElbow?: Point;
  farHand?: Point;
  farKnee?: Point;
  farAnkle?: Point;
  farToe?: Point;
}

const HEAD_RADIUS = 64;
const TORSO_WIDTH_PX = 70;
/** The shirt ends a little above the hips, so the legs (and the raised hips in sujud) show. */
const SHIRT_HEM_FROM_HIP_PX = 22;
const LEG_WIDTH_PX = 28;
const SLEEVE_WIDTH_PX = 22;
const HAND_RADIUS = 11;
/** The far arm and leg sit a little behind and above the near ones when they share the near pose. */
const FAR_OFFSET: Point = { x: -6, y: -4 };

const shifted = (a: Point, by: Point): Point => ({ x: a.x + by.x, y: a.y + by.y });
const limb = (points: Point[]) => points.map((pt, i) => `${i ? 'L' : 'M'}${pt.x} ${pt.y}`).join(' ');

const Leg: React.FC<{ hip: Point; knee: Point; ankle: Point; toe: Point; k: ChildPalette; far?: boolean; barefoot: boolean }> = ({ hip, knee, ankle, toe, k, far, barefoot }) => {
  const foot = barefoot ? (far ? k.kulitGelap : k.kulit) : k.sandal;
  return (
    <g>
      <path d={limb([hip, knee, ankle])} stroke={far ? k.celanaGelap : k.celana} strokeWidth={LEG_WIDTH_PX} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d={limb([ankle, toe])} stroke={foot} strokeWidth={barefoot ? 16 : 22} strokeLinecap="round" fill="none" />
    </g>
  );
};

const Arm: React.FC<{ shoulder: Point; elbow: Point; hand: Point; k: ChildPalette; far?: boolean }> = ({ shoulder, elbow, hand, k, far }) => (
  <g>
    <path d={limb([shoulder, elbow, hand])} stroke={k.bajuGaris} strokeWidth={SLEEVE_WIDTH_PX + 4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <path d={limb([shoulder, elbow, hand])} stroke={far ? k.bajuGelap : k.lengan} strokeWidth={SLEEVE_WIDTH_PX} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <circle cx={hand.x} cy={hand.y} r={HAND_RADIUS} fill={far ? k.kulitGelap : k.kulit} />
  </g>
);

/** The head in profile (faceless): an ear, a soft cheek, and the knitted cap or short hair on top. */
const ProfileHead: React.FC<{ at: Point; turnDeg: number; k: ChildPalette; id: string; headwear: 'knit-cap' | 'hair' }> = ({ at, turnDeg, k, id, headwear }) => (
  <g transform={`translate(${at.x} ${at.y}) rotate(${turnDeg})`}>
    <defs>
      <radialGradient id={`kulit-samping-${id}`} cx="0.6" cy="0.4" r="0.75">
        <stop offset="0" stopColor={k.kulitTerang} />
        <stop offset="0.6" stopColor={k.kulit} />
        <stop offset="1" stopColor={k.kulitGelap} />
      </radialGradient>
    </defs>
    <path d="M-58 -6 Q-66 40 -30 58 L-20 30 Z" fill={k.rambut} />
    <circle r={HEAD_RADIUS} fill={`url(#kulit-samping-${id})`} />
    {/* nose bump towards where the child faces */}
    <ellipse cx={HEAD_RADIUS - 2} cy={8} rx={8} ry={7} fill={k.kulit} />
    <ellipse cx={34} cy={24} rx={12} ry={8} fill="#F29C9C" opacity={0.35} />
    <ellipse cx={-14} cy={8} rx={10} ry={13} fill={k.kulitGelap} opacity={0.55} />
    {headwear === 'knit-cap' ? (
      <>
        <path d="M-60 -14 Q-60 -52 -18 -56 L-40 -14 Z" fill={k.rambut} />
        <path d="M-62 -14 Q-62 -70 0 -70 Q60 -70 62 -14 Z" fill={k.peci} />
        <path d="M-62 -14 Q0 -24 62 -14" stroke={k.peciGelap} strokeWidth={8} fill="none" strokeLinecap="round" />
      </>
    ) : (
      // short hair: covers the crown and the back, a little fringe in front
      <path d="M-64 6 Q-70 -60 0 -68 Q58 -66 62 -18 Q40 -30 20 -26 Q-10 -40 -40 -20 Q-50 -6 -64 6 Z" fill={k.rambut} />
    )}
  </g>
);

export const ProfileChild: React.FC<{ k: ChildPalette; id: string; skeleton: ProfileSkeleton; headwear?: 'knit-cap' | 'hair'; barefoot?: boolean }> = ({
  k,
  id,
  skeleton: s,
  headwear = 'knit-cap',
  barefoot = false,
}) => {
  const back = Math.hypot(s.shoulder.x - s.hip.x, s.shoulder.y - s.hip.y) || 1;
  const hem = {
    x: s.hip.x + ((s.shoulder.x - s.hip.x) * SHIRT_HEM_FROM_HIP_PX) / back,
    y: s.hip.y + ((s.shoulder.y - s.hip.y) * SHIRT_HEM_FROM_HIP_PX) / back,
  };
  const farShoulder = shifted(s.shoulder, FAR_OFFSET);
  const farHip = shifted(s.hip, FAR_OFFSET);
  return (
    <g>
      <Arm shoulder={farShoulder} elbow={s.farElbow ?? shifted(s.elbow, FAR_OFFSET)} hand={s.farHand ?? shifted(s.hand, FAR_OFFSET)} k={k} far />
      <Leg
        hip={farHip}
        knee={s.farKnee ?? shifted(s.knee, FAR_OFFSET)}
        ankle={s.farAnkle ?? shifted(s.ankle, FAR_OFFSET)}
        toe={s.farToe ?? shifted(s.toe, FAR_OFFSET)}
        k={k}
        far
        barefoot={barefoot}
      />
      <Leg hip={s.hip} knee={s.knee} ankle={s.ankle} toe={s.toe} k={k} barefoot={barefoot} />
      <path d={limb([hem, s.shoulder])} stroke={k.bajuGaris} strokeWidth={TORSO_WIDTH_PX + 6} strokeLinecap="round" fill="none" />
      <path d={limb([hem, s.shoulder])} stroke={k.baju} strokeWidth={TORSO_WIDTH_PX} strokeLinecap="round" fill="none" />
      <ProfileHead at={s.head} turnDeg={s.headTurnDeg} k={k} id={id} headwear={headwear} />
      <Arm shoulder={s.shoulder} elbow={s.elbow} hand={s.hand} k={k} />
    </g>
  );
};
