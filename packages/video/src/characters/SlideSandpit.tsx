// A small playground slide ending in a sand pit, Mochi whizzing down it with all four legs spread wide, tumbling in
// the sand with its fur ruffled and sandy, then sitting up shaking its head (action 'sliding-and-tumbling-in-sand').
// Drawn in Mochi's rig coordinates (240×400, floor at y≈392); the slide stands to the left of where Mochi ends up.
import React from 'react';
import {
  CHUTE_BOTTOM,
  CHUTE_TOP,
  PUFF_ORIGIN,
  ROLL_PIVOT,
  sandPuff,
  slideTumblePose,
  type SlideTumblePose,
} from './slideTumble';

const FLOOR_Y = 392;
const OUTLINE_PX = 2.5;
const SLIDE_COLORS = { chute: '#F6C343', chuteEdge: '#D99A1E', rim: '#E8835A', frame: '#5FA8E8', frameEdge: '#3E7FBF' } as const;
const SAND_COLORS = { sand: '#F2D49B', edge: '#D9B26F', grain: '#C99A55' } as const;

/** The sand pit: a low mound under the foot of the slide and where Mochi lands (rig px). */
const SAND_CX = 60;
const SAND_RX = 220;
const SAND_RY = 18;
/** Thickness of the chute below its surface, and height of its side rim above it (rig px). */
const CHUTE_THICKNESS_PX = 14;
const RIM_HEIGHT_PX = 12;
/** Ladder rails and steps under the top of the chute, and the support leg under its lower end (rig px). */
const LADDER_LEFT_X = -250;
const LADDER_RIGHT_X = -210;
const LADDER_TOP_LEAN_PX = 20;
const LADDER_STEP_COUNT = 5;
const RAIL_WIDTH_PX = 7;
const STEP_WIDTH_PX = 5;
const PLATFORM_LEFT_X = -236;
const PLATFORM_HEIGHT_PX = 10;
const SUPPORT_X = -40;

/** The four legs at full spread (rig px): from where each leaves the body to where its paw ends up. */
const SPREAD_LEGS = [
  { from: { x: 70, y: 344 }, to: { x: 18, y: 322 } },
  { from: { x: 84, y: 374 }, to: { x: 36, y: 404 } },
  { from: { x: 170, y: 344 }, to: { x: 222, y: 322 } },
  { from: { x: 156, y: 374 }, to: { x: 204, y: 404 } },
] as const;
const LEG_WIDTH_PX = 20;
const PAW_RX = 13;
const PAW_RY = 9;
/** Below this spread the legs are tucked away under the body and not drawn. */
const MIN_VISIBLE_SPREAD = 0.05;

/** Ruffled tufts of fur: on the head (drawn inside the head so they shake along) and on the body sides (rig px, deg). */
const HEAD_TUFTS = [
  { x: 92, y: 186, deg: -30 },
  { x: 120, y: 180, deg: 8 },
  { x: 148, y: 188, deg: 36 },
  { x: 56, y: 238, deg: -80 },
  { x: 184, y: 234, deg: 84 },
] as const;
const BODY_TUFTS = [
  { x: 50, y: 322, deg: -72 },
  { x: 190, y: 318, deg: 76 },
  { x: 66, y: 360, deg: -110 },
] as const;
/** Grains of sand stuck in the fur, showing up as the fur ruffles (rig px). */
const HEAD_GRAINS = [
  { x: 84, y: 204 },
  { x: 152, y: 210 },
  { x: 136, y: 196 },
  { x: 70, y: 262 },
] as const;
const BODY_GRAINS = [
  { x: 96, y: 300 },
  { x: 150, y: 332 },
  { x: 176, y: 352 },
] as const;
const GRAIN_R = 3;
/** Grains thrown out by the landing puff: direction (unit-ish) and size. */
const PUFF_GRAINS = [
  { dx: -1, dy: -0.6, r: 5 },
  { dx: -0.5, dy: -1, r: 4 },
  { dx: 0.2, dy: -1.1, r: 5 },
  { dx: 0.8, dy: -0.8, r: 4 },
  { dx: 1.1, dy: -0.3, r: 5 },
] as const;

function lerp(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

/** The chute surface offset straight up (negative) or down (positive) by `offsetPx`. */
function chuteLine(offsetPx: number): string {
  return `M${CHUTE_TOP.x} ${CHUTE_TOP.y + offsetPx} L${CHUTE_BOTTOM.x} ${CHUTE_BOTTOM.y + offsetPx}`;
}

/** Height of the chute surface above the given x (rig px). */
function chuteYAt(x: number): number {
  return lerp(CHUTE_TOP.y, CHUTE_BOTTOM.y, (x - CHUTE_TOP.x) / (CHUTE_BOTTOM.x - CHUTE_TOP.x));
}

const SandPit: React.FC = () => (
  <ellipse cx={SAND_CX} cy={FLOOR_Y} rx={SAND_RX} ry={SAND_RY} fill={SAND_COLORS.sand} stroke={SAND_COLORS.edge} strokeWidth={OUTLINE_PX} />
);

const Ladder: React.FC = () => {
  const steps = Array.from({ length: LADDER_STEP_COUNT }, (_, i) => (i + 1) / (LADDER_STEP_COUNT + 1));
  const railX = (baseX: number, along: number) => baseX + LADDER_TOP_LEAN_PX * along;
  const railY = (along: number) => lerp(FLOOR_Y, CHUTE_TOP.y, along);
  return (
    <g stroke={SLIDE_COLORS.frame} strokeLinecap="round">
      {steps.map((along) => (
        <path key={along} d={`M${railX(LADDER_LEFT_X, along)} ${railY(along)} L${railX(LADDER_RIGHT_X, along)} ${railY(along)}`} strokeWidth={STEP_WIDTH_PX} />
      ))}
      {[LADDER_LEFT_X, LADDER_RIGHT_X].map((x) => (
        <path key={x} d={`M${x} ${FLOOR_Y} L${x + LADDER_TOP_LEAN_PX} ${CHUTE_TOP.y}`} strokeWidth={RAIL_WIDTH_PX} />
      ))}
    </g>
  );
};

/** The slide: ladder, little platform, sloping yellow chute with a side rim, and a support leg. */
const PlaygroundSlide: React.FC = () => (
  <g>
    <Ladder />
    <path d={`M${SUPPORT_X} ${FLOOR_Y} L${SUPPORT_X} ${chuteYAt(SUPPORT_X)}`} stroke={SLIDE_COLORS.frame} strokeWidth={RAIL_WIDTH_PX} strokeLinecap="round" />
    <rect x={PLATFORM_LEFT_X} y={CHUTE_TOP.y} width={CHUTE_TOP.x - PLATFORM_LEFT_X} height={PLATFORM_HEIGHT_PX} fill={SLIDE_COLORS.frame} stroke={SLIDE_COLORS.frameEdge} strokeWidth={OUTLINE_PX} />
    <path d={chuteLine(-RIM_HEIGHT_PX)} stroke={SLIDE_COLORS.rim} strokeWidth={RAIL_WIDTH_PX} strokeLinecap="round" />
    <path
      d={`${chuteLine(0)} L${CHUTE_BOTTOM.x} ${CHUTE_BOTTOM.y + CHUTE_THICKNESS_PX} L${CHUTE_TOP.x} ${CHUTE_TOP.y + CHUTE_THICKNESS_PX} Z`}
      fill={SLIDE_COLORS.chute}
      stroke={SLIDE_COLORS.chuteEdge}
      strokeWidth={OUTLINE_PX}
      strokeLinejoin="round"
    />
  </g>
);

interface FurColors {
  fur: string;
  stripe: string;
}

/** All four legs sticking out wide like a little star while sliding, drawn behind the body. */
const SpreadLegs: React.FC<{ spread: number; colors: FurColors }> = ({ spread, colors }) => {
  if (spread < MIN_VISIBLE_SPREAD) return null;
  return (
    <g strokeLinecap="round">
      {SPREAD_LEGS.map(({ from, to }) => {
        const pawX = lerp(from.x, to.x, spread);
        const pawY = lerp(from.y, to.y, spread);
        const d = `M${from.x} ${from.y} L${pawX} ${pawY}`;
        return (
          <g key={`${to.x}-${to.y}`}>
            <path d={d} stroke={colors.stripe} strokeWidth={LEG_WIDTH_PX + OUTLINE_PX * 2} />
            <path d={d} stroke={colors.fur} strokeWidth={LEG_WIDTH_PX} />
            <ellipse cx={pawX} cy={pawY} rx={PAW_RX} ry={PAW_RY} fill={colors.fur} stroke={colors.stripe} strokeWidth={OUTLINE_PX} />
          </g>
        );
      })}
    </g>
  );
};

/** A small spiky tuft of fur sticking up, grown by `ruffle`. */
const Tuft: React.FC<{ x: number; y: number; deg: number; ruffle: number; colors: FurColors }> = ({ x, y, deg, ruffle, colors }) => (
  <path
    d="M-9 4 L-6 -12 L-1 -3 L3 -15 L6 -2 L10 -10 L9 4 Z"
    transform={`translate(${x} ${y}) rotate(${deg}) scale(${ruffle})`}
    fill={colors.fur}
    stroke={colors.stripe}
    strokeWidth={OUTLINE_PX}
    strokeLinejoin="round"
  />
);

const SandGrains: React.FC<{ grains: ReadonlyArray<{ x: number; y: number }>; ruffle: number }> = ({ grains, ruffle }) => (
  <g fill={SAND_COLORS.grain} opacity={ruffle}>
    {grains.map(({ x, y }) => (
      <circle key={`${x}-${y}`} cx={x} cy={y} r={GRAIN_R} />
    ))}
  </g>
);

/** Messy fur and sand on the head, worn inside the head so it shakes along with it. */
export const RuffledHeadFur: React.FC<{ ruffle: number; colors: FurColors }> = ({ ruffle, colors }) => {
  if (ruffle <= 0) return null;
  return (
    <g>
      {HEAD_TUFTS.map((t) => (
        <Tuft key={`${t.x}-${t.y}`} {...t} ruffle={ruffle} colors={colors} />
      ))}
      <SandGrains grains={HEAD_GRAINS} ruffle={ruffle} />
    </g>
  );
};

const RuffledBodyFur: React.FC<{ ruffle: number; colors: FurColors }> = ({ ruffle, colors }) => {
  if (ruffle <= 0) return null;
  return (
    <g>
      {BODY_TUFTS.map((t) => (
        <Tuft key={`${t.x}-${t.y}`} {...t} ruffle={ruffle} colors={colors} />
      ))}
      <SandGrains grains={BODY_GRAINS} ruffle={ruffle} />
    </g>
  );
};

/** The puff of sand grains thrown up where Mochi lands. */
const SandPuffArt: React.FC<{ elapsed: number }> = ({ elapsed }) => {
  const puff = sandPuff(elapsed);
  if (!puff.visible) return null;
  return (
    <g fill={SAND_COLORS.sand} stroke={SAND_COLORS.edge} strokeWidth={1} opacity={puff.opacity}>
      {PUFF_GRAINS.map(({ dx, dy, r }) => (
        <circle key={`${dx}-${dy}`} cx={PUFF_ORIGIN.x + dx * puff.spread} cy={PUFF_ORIGIN.y + dy * puff.spread} r={r} />
      ))}
    </g>
  );
};

function bodyTransform(pose: SlideTumblePose): string {
  return `translate(${pose.x} ${-pose.lift}) rotate(${pose.rollDeg} ${ROLL_PIVOT.x} ${ROLL_PIVOT.y})`;
}

interface MochiSlidingProps {
  /** frames since the action started */
  elapsed: number;
  colors: FurColors;
  /** draws the cat itself in the given pose (so this file doesn't depend on the Mochi rig) */
  renderMochi: (pose: SlideTumblePose) => React.ReactNode;
}

/** The slide and sand pit with Mochi sliding down, tumbling over and sitting up in the sand. */
export const MochiSlidingIntoSand: React.FC<MochiSlidingProps> = ({ elapsed, colors, renderMochi }) => {
  const pose = slideTumblePose(elapsed);
  return (
    <g>
      <SandPit />
      <PlaygroundSlide />
      <g transform={bodyTransform(pose)}>
        <SpreadLegs spread={pose.legSpread} colors={colors} />
        {renderMochi(pose)}
        <RuffledBodyFur ruffle={pose.ruffle} colors={colors} />
      </g>
      <SandPuffArt elapsed={elapsed} />
    </g>
  );
};
