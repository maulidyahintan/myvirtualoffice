// Motion of a block tower beside a child (action 'blocks-collapsing'): the tower wobbles more and more, then
// the blocks topple one after another from the top and land scattered on the carpet. Pure functions of the
// frames since the action started, in the child rig's coordinates (240×400, floor at y 392); unit-tested.

/** Side of one square block (rig px). */
export const BLOCK_SIZE_PX = 34;
const HALF_BLOCK_PX = BLOCK_SIZE_PX / 2;
const FLOOR_Y_PX = 392;
/** Centre of the tower's base, at the child's right (screen right). */
export const TOWER_BASE = { x: 300, y: FLOOR_Y_PX };

const WOBBLE_FRAMES = 36;
const WOBBLE_SWINGS = 3;
const WOBBLE_MAX_DEG = 6;
const FALL_FRAMES = 26;
/** Frames between one block starting to fall and the next one below it. */
const FALL_STAGGER_FRAMES = 9;
/** How high a block hops on landing before it settles (rig px). */
const LANDING_HOP_PX = 7;
const LANDING_HOP_FRAMES = 10;

/** Where each block (bottom first) comes to rest on the carpet: centre x and turn in degrees. */
const RESTING_SPOTS = [
  { x: 306, angle: 0 },
  { x: 344, angle: 90 },
  { x: 232, angle: -90 },
  { x: 382, angle: 180 },
  { x: 268, angle: -180 },
];
export const TOWER_BLOCK_COUNT = RESTING_SPOTS.length;

export interface BlockPlacement {
  x: number;
  y: number;
  /** Rotation around the block's centre (degrees). */
  angle: number;
}

/** Lean of the standing tower around its base (degrees): swings growing wider, back upright as it gives way. */
export function towerSway(elapsed: number): number {
  if (elapsed <= 0 || elapsed >= WOBBLE_FRAMES) return 0;
  const t = elapsed / WOBBLE_FRAMES;
  return Math.sin(t * WOBBLE_SWINGS * 2 * Math.PI) * WOBBLE_MAX_DEG * t;
}

/** Frame (since the action started) at which block `index` (0 = bottom) starts to fall; the top one goes first. */
export function blockFallStart(index: number): number {
  return WOBBLE_FRAMES + (TOWER_BLOCK_COUNT - 1 - index) * FALL_STAGGER_FRAMES;
}

/** How far block `index` has fallen, 0 (in the tower) .. 1 (resting on the carpet). */
export function blockFallProgress(elapsed: number, index: number): number {
  return clamp01((elapsed - blockFallStart(index)) / FALL_FRAMES);
}

/** Small hop of a block just after it lands (rig px, ≥ 0). */
function landingHop(elapsed: number, index: number): number {
  const sinceLanding = elapsed - blockFallStart(index) - FALL_FRAMES;
  if (sinceLanding <= 0 || sinceLanding >= LANDING_HOP_FRAMES) return 0;
  return Math.sin((sinceLanding / LANDING_HOP_FRAMES) * Math.PI) * LANDING_HOP_PX;
}

/** Where block `index` (0 = bottom) is drawn, `elapsed` frames into the action. */
export function blockPlacement(elapsed: number, index: number): BlockPlacement {
  const stacked = { x: TOWER_BASE.x, y: FLOOR_Y_PX - HALF_BLOCK_PX - index * BLOCK_SIZE_PX };
  const rest = RESTING_SPOTS[index] ?? RESTING_SPOTS[0];
  const p = blockFallProgress(elapsed, index);
  // drifting sideways evenly while dropping faster and faster, turning smoothly on the way down
  const restY = FLOOR_Y_PX - HALF_BLOCK_PX;
  return {
    x: lerp(stacked.x, rest.x, p),
    y: lerp(stacked.y, restY, p * p) - landingHop(elapsed, index),
    angle: lerp(0, rest.angle, smoothstep(p)),
  };
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function clamp01(t: number): number {
  return Math.min(1, Math.max(0, t));
}
