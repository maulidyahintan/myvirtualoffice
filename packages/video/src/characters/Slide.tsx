// Pictures for a child sliding down a slide (action 'sliding-down-slide'), in the child's rig coordinates: a patch of
// sand, the tall slide behind the child (ladder, platform, chute and its two side rails) and the puff of sand when he
// lands.
import React from 'react';
import { LIP_SCALE, LIP_SEAT, RAIL_OFFSET, SAND_SEAT, TOP_SCALE, TOP_SEAT, railLine, sandPuff } from './slidingDownSlide';
import type { Point } from './scratchingHead';

const GROUND_Y = 392;
const SAND = { base: '#EED9A4', shade: '#D9BE80' } as const;
const CHUTE = { base: '#F27B5B', shade: '#C9573C', light: '#F9A88E' } as const;
const RAIL = { base: '#F7C948', shade: '#C99A22' } as const;
const FRAME = { base: '#4A90C8', shade: '#356F9E' } as const;

/** The chute surface reaches this far below the rails, and its side panel is this thick (rig px). */
const CHUTE_BELOW_RAIL_PX = 20;
const CHUTE_THICKNESS_PX = 14;
const RAIL_WIDTH_PX = 10;
const RAIL_OUTLINE_PX = 4;
/** The platform at the top, under the seat (rig px). */
const PLATFORM = { left: TOP_SEAT.x - 96, right: TOP_SEAT.x + 50, height: 12 } as const;
/** Ladder up to the platform at its left, its handles reaching above it (rig px). */
const LADDER = { left: PLATFORM.left + 6, right: PLATFORM.left + 40, rungGap: 32, handleRise: 46 } as const;
const POST_WIDTH_PX = 9;
/** The post holding up the end of the chute stands this far left of its end seat (rig px). */
const END_POST_OFFSET_PX = 30;

/** The sand patch the child lands on (rig px). */
const SAND_PATCH = { rx: 160, ry: 18, offsetX: -10 } as const;
const SAND_SPECKS: readonly Point[] = [
  { x: 10, y: 396 },
  { x: 60, y: 402 },
  { x: 190, y: 398 },
  { x: 230, y: 404 },
  { x: -20, y: 404 },
];

/** The puff of sand: a few soft clouds spreading out from beside the seat (rig px). */
const PUFF_CLOUDS: readonly { dx: number; dy: number; r: number }[] = [
  { dx: -70, dy: -4, r: 12 },
  { dx: -96, dy: -14, r: 8 },
  { dx: 70, dy: -4, r: 12 },
  { dx: 96, dy: -14, r: 8 },
];
const PUFF_SPREAD_PX = 26;
/** The clouds drift up a little while they spread sideways (rise per px of spread). */
const PUFF_RISE_PER_SPREAD = 0.3;

const pathOf = (points: readonly Point[]): string => `M${points.map((p) => `${p.x} ${p.y}`).join(' L')} Z`;

/** The chute surface between the rails, with its darker side panel underneath. */
const Chute: React.FC = () => {
  const left = railLine(-1);
  const right = railLine(1);
  const below = (p: Point, scale: number): Point => ({ x: p.x, y: p.y + CHUTE_BELOW_RAIL_PX * scale });
  const surface = [left.from, right.from, below(right.to, LIP_SCALE), below(left.to, LIP_SCALE)];
  const panel = surface.map((p) => ({ x: p.x, y: p.y + CHUTE_THICKNESS_PX }));
  return (
    <g strokeLinejoin="round">
      <path d={pathOf(panel)} fill={CHUTE.shade} />
      <path d={pathOf(surface)} fill={CHUTE.base} stroke={CHUTE.shade} strokeWidth={3} />
      <path d={`M${TOP_SEAT.x} ${TOP_SEAT.y + CHUTE_BELOW_RAIL_PX * TOP_SCALE} L${LIP_SEAT.x} ${LIP_SEAT.y}`} stroke={CHUTE.light} strokeWidth={16} strokeLinecap="round" opacity={0.5} />
    </g>
  );
};

/** One side rail of the chute, the hand holds it beside the hip. */
const Rail: React.FC<{ side: -1 | 1 }> = ({ side }) => {
  const { from, to } = railLine(side);
  const d = `M${from.x} ${from.y} L${to.x} ${to.y}`;
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke={RAIL.shade} strokeWidth={RAIL_WIDTH_PX + RAIL_OUTLINE_PX} />
      <path d={d} stroke={RAIL.base} strokeWidth={RAIL_WIDTH_PX} />
    </g>
  );
};

/** The ladder up to the platform, with handles above it. */
const Ladder: React.FC = () => {
  const top = TOP_SEAT.y - LADDER.handleRise;
  const rungs = Array.from({ length: Math.floor((GROUND_Y - TOP_SEAT.y) / LADDER.rungGap) }, (_, i) => TOP_SEAT.y + (i + 1) * LADDER.rungGap);
  return (
    <g stroke={FRAME.shade} strokeLinecap="round">
      {rungs.map((y) => (
        <line key={y} x1={LADDER.left} y1={y} x2={LADDER.right} y2={y} strokeWidth={6} />
      ))}
      <line x1={LADDER.left} y1={top} x2={LADDER.left} y2={GROUND_Y} strokeWidth={POST_WIDTH_PX} stroke={FRAME.base} />
      <line x1={LADDER.right} y1={top} x2={LADDER.right} y2={GROUND_Y} strokeWidth={POST_WIDTH_PX} stroke={FRAME.base} />
    </g>
  );
};

/** The sand patch under the end of the slide. */
export const SandPatch: React.FC = () => (
  <g>
    <ellipse cx={SAND_SEAT.x + SAND_PATCH.offsetX} cy={GROUND_Y} rx={SAND_PATCH.rx} ry={SAND_PATCH.ry} fill={SAND.base} />
    {SAND_SPECKS.map((p) => (
      <circle key={`${p.x}-${p.y}`} cx={p.x} cy={p.y} r={2} fill={SAND.shade} />
    ))}
  </g>
);

/** The whole slide behind the child: posts, ladder, platform, chute and rails. */
export const PlaygroundSlide: React.FC = () => {
  const endPostX = LIP_SEAT.x - END_POST_OFFSET_PX;
  return (
    <g>
      <line x1={endPostX} y1={LIP_SEAT.y} x2={endPostX} y2={GROUND_Y} stroke={FRAME.shade} strokeWidth={POST_WIDTH_PX} strokeLinecap="round" />
      <line x1={PLATFORM.right - 8} y1={TOP_SEAT.y} x2={PLATFORM.right - 8} y2={GROUND_Y} stroke={FRAME.shade} strokeWidth={POST_WIDTH_PX} strokeLinecap="round" />
      <Ladder />
      <rect x={PLATFORM.left} y={TOP_SEAT.y - RAIL_OFFSET.y * TOP_SCALE} width={PLATFORM.right - PLATFORM.left} height={PLATFORM.height} rx={4} fill={FRAME.base} stroke={FRAME.shade} strokeWidth={3} />
      <Chute />
      <Rail side={-1} />
      <Rail side={1} />
    </g>
  );
};

/** A soft puff of sand spreading out beside him and fading, just after he lands. */
export const SandPuff: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const puff = sandPuff(elapsed);
  if (!puff) return null;
  return (
    <g fill={SAND.base} stroke={SAND.shade} strokeWidth={2} opacity={puff.opacity}>
      {PUFF_CLOUDS.map((c) => (
        <circle key={`${c.dx}-${c.dy}`} cx={SAND_SEAT.x + c.dx + Math.sign(c.dx) * puff.spread * PUFF_SPREAD_PX} cy={SAND_SEAT.y + c.dy - puff.spread * PUFF_SPREAD_PX * PUFF_RISE_PER_SPREAD} r={c.r * (1 + puff.spread)} />
      ))}
    </g>
  );
};
