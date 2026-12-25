// A tall playground slide seen from the side with Mamas sitting at its top (action 'sitting-on-slide-top'): a ladder
// on the left up to a small platform with a guard rail, and a yellow chute curving down to the ground on the right
// with a blue handrail on each side. Mamas (drawn from sittingOnSlideTop) sits on the platform edge gripping both
// rails. The whole picture is drawn a little smaller so the high platform and his head stay in the frame.
import React from 'react';
import type { ChildPalette, ChildHeadwear } from './Mamas';
import { ProfileChild, type Point } from './ProfileChild';
import { CHUTE_START_X, CHUTE_STRAIGHT_PX, DECK_TOP_Y, RAIL_HEIGHT_PX, bedTopY, slideTopSkeleton } from './sittingOnSlideTop';

const GROUND_Y = 392;
/** The picture is shrunk around the middle of the floor so the platform, high above it, still fits (1 = rig size). */
const PICTURE_SCALE = 0.8;
const PICTURE_CENTER_X = 120;

const FRAME = { fill: '#D9604C', edge: '#A8443A' } as const;
const CHUTE = { fill: '#F2B93B', edge: '#C98E22' } as const;
const RAIL = { fill: '#3E8ED0', edge: '#2C6A9E' } as const;
const OUTLINE_PX = 2.5;

/** The platform: from its back edge to the chute, and its thickness (rig px). */
const DECK_BACK_X = -100;
const DECK_THICKNESS_PX = 14;
/** Posts holding the platform up, and the post under the end of the chute's straight part (rig px, x). */
const DECK_POST_X = [-92, 18];
const POST_WIDTH_PX = 10;
/** Guard rail behind the child: two posts rising from the platform and a bar across their tops (rig px). */
const GUARD_POST_X = [-92, -34];
const GUARD_TOP_Y = 80;
const GUARD_BAR_PX = 8;
/** Ladder up to the platform: foot and top of its front rail, gap to the back rail, rung spacing (rig px). */
const LADDER_FOOT: Point = { x: -132, y: GROUND_Y };
const LADDER_TOP: Point = { x: -96, y: DECK_TOP_Y };
const LADDER_GAP_PX = 20;
const RUNG_SPACING_PX = 34;
const LADDER_RAIL_PX = 7;
const RUNG_PX = 5;

/** The chute: its bed curves from the end of the straight part down to a short flat run-out on the ground (rig px). */
const CHUTE_THICKNESS_PX = 14;
const BEND_CONTROL_1: Point = { x: 200, y: 172 };
const BEND_CONTROL_2: Point = { x: 250, y: 330 };
const BEND_END: Point = { x: 310, y: 368 };
const RUNOUT_CONTROL: Point = { x: 335, y: 376 };
const RUNOUT_END: Point = { x: 380, y: 374 };
/** The rails begin a little back on the platform (rig px). */
const RAIL_LEAD_PX = 16;
const RAIL_PX = 7;
/** The near side wall of the chute, see-through enough to show the legs resting inside. */
const NEAR_WALL_OPACITY = 0.45;
/** The far rail sits a little behind and above the near one, like the child's far limbs (rig px). */
const FAR_SIDE: Point = { x: -6, y: -4 };
/** The near hand is drawn again over the near rail, so it grips it (rig px). */
const HAND_RADIUS_PX = 11;

const STRAIGHT_END: Point = { x: CHUTE_START_X + CHUTE_STRAIGHT_PX, y: bedTopY(CHUTE_START_X + CHUTE_STRAIGHT_PX) };

/** The chute bed line from its start at the platform, shifted up by `liftPx` (rig px). */
function chutePath(liftPx: number, fromX = CHUTE_START_X): string {
  const at = (p: Point) => `${p.x} ${p.y - liftPx}`;
  return [
    `M${at({ x: fromX, y: bedTopY(fromX) })}`,
    `L${at({ x: CHUTE_START_X, y: DECK_TOP_Y })}`,
    `L${at(STRAIGHT_END)}`,
    `C${at(BEND_CONTROL_1)} ${at(BEND_CONTROL_2)} ${at(BEND_END)}`,
    `Q${at(RUNOUT_CONTROL)} ${at(RUNOUT_END)}`,
  ].join(' ');
}

const RAIL_PATH = chutePath(RAIL_HEIGHT_PX, CHUTE_START_X - RAIL_LEAD_PX);

/** A handrail along the chute: a blue tube with a darker edge. */
const Rail: React.FC<{ shift?: Point }> = ({ shift = { x: 0, y: 0 } }) => (
  <g transform={`translate(${shift.x} ${shift.y})`}>
    <path d={RAIL_PATH} stroke={RAIL.edge} strokeWidth={RAIL_PX + OUTLINE_PX} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d={RAIL_PATH} stroke={RAIL.fill} strokeWidth={RAIL_PX} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

const Post: React.FC<{ x: number; top: number; bottom: number }> = ({ x, top, bottom }) => (
  <rect x={x - POST_WIDTH_PX / 2} y={top} width={POST_WIDTH_PX} height={bottom - top} rx={POST_WIDTH_PX / 3} fill={FRAME.fill} stroke={FRAME.edge} strokeWidth={OUTLINE_PX} />
);

/** The ladder: two slanted rails with rungs between them. */
const Ladder: React.FC = () => {
  const rise = LADDER_FOOT.y - LADDER_TOP.y;
  const rungs = Array.from({ length: Math.floor(rise / RUNG_SPACING_PX) }, (_, i) => (i + 1) * RUNG_SPACING_PX);
  const railX = (y: number) => LADDER_FOOT.x + ((LADDER_FOOT.y - y) / rise) * (LADDER_TOP.x - LADDER_FOOT.x);
  return (
    <g stroke={RAIL.edge} strokeLinecap="round">
      {rungs.map((up) => (
        <line key={up} x1={railX(LADDER_FOOT.y - up)} y1={LADDER_FOOT.y - up} x2={railX(LADDER_FOOT.y - up) + LADDER_GAP_PX} y2={LADDER_FOOT.y - up} strokeWidth={RUNG_PX} />
      ))}
      {[0, LADDER_GAP_PX].map((dx) => (
        <line key={dx} x1={LADDER_FOOT.x + dx} y1={LADDER_FOOT.y} x2={LADDER_TOP.x + dx} y2={LADDER_TOP.y} stroke={RAIL.fill} strokeWidth={LADDER_RAIL_PX} />
      ))}
    </g>
  );
};

/** The platform with its posts and the guard rail behind the child. */
const Platform: React.FC = () => (
  <g>
    {GUARD_POST_X.map((x) => (
      <Post key={x} x={x} top={GUARD_TOP_Y} bottom={DECK_TOP_Y} />
    ))}
    <line x1={GUARD_POST_X[0]} y1={GUARD_TOP_Y} x2={GUARD_POST_X[1]} y2={GUARD_TOP_Y} stroke={FRAME.edge} strokeWidth={GUARD_BAR_PX} strokeLinecap="round" />
    {DECK_POST_X.map((x) => (
      <Post key={x} x={x} top={DECK_TOP_Y} bottom={GROUND_Y} />
    ))}
    <Post x={STRAIGHT_END.x} top={STRAIGHT_END.y} bottom={GROUND_Y} />
    <rect x={DECK_BACK_X} y={DECK_TOP_Y} width={CHUTE_START_X - DECK_BACK_X} height={DECK_THICKNESS_PX} rx={4} fill={FRAME.fill} stroke={FRAME.edge} strokeWidth={OUTLINE_PX} />
  </g>
);

/** The chute's side face under the bed, the part seen from the side. */
const ChuteSide: React.FC = () => (
  <g transform={`translate(0 ${CHUTE_THICKNESS_PX / 2})`}>
    <path d={chutePath(0)} stroke={CHUTE.edge} strokeWidth={CHUTE_THICKNESS_PX + OUTLINE_PX} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d={chutePath(0)} stroke={CHUTE.fill} strokeWidth={CHUTE_THICKNESS_PX} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

/** The low near wall of the chute between bed and rail, in front of the legs. */
const NearWall: React.FC = () => (
  <path d={chutePath(RAIL_HEIGHT_PX / 2)} stroke={CHUTE.fill} strokeWidth={RAIL_HEIGHT_PX} fill="none" strokeLinejoin="round" opacity={NEAR_WALL_OPACITY} />
);

interface ChildOnSlideTopProps {
  k: ChildPalette;
  id: string;
  /** frames since the action started */
  elapsed: number;
  headwear: ChildHeadwear;
}

/** The slide with the child sitting at its top, both hands on the rails, taking slow breaths before sliding. */
export const ChildOnSlideTop: React.FC<ChildOnSlideTopProps> = ({ k, id, elapsed, headwear }) => {
  const skeleton = slideTopSkeleton(elapsed);
  return (
    <g transform={`translate(${PICTURE_CENTER_X} ${GROUND_Y}) scale(${PICTURE_SCALE}) translate(${-PICTURE_CENTER_X} ${-GROUND_Y})`}>
      <Ladder />
      <Platform />
      <Rail shift={FAR_SIDE} />
      <ChuteSide />
      <ProfileChild k={k} id={id} skeleton={skeleton} headwear={headwear} />
      <NearWall />
      <Rail />
      <circle cx={skeleton.hand.x} cy={skeleton.hand.y} r={HAND_RADIUS_PX} fill={k.kulit} />
    </g>
  );
};
