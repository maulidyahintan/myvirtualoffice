// Motion of a child sitting on the carpet stacking blocks (action 'stacking-blocks'): the front hand picks one
// block at a time from a small heap and slowly sets it on top of a growing tower. Pure functions of the
// frames since the action started, unit-tested. Coordinates are in the child's rig (before the sitting shift).
import type { ArmPose } from './motion';

export interface Point {
  x: number;
  y: number;
}

/** Edge of one toy block (rig px). */
export const BLOCK_SIZE_PX = 26;
/** Blocks in the finished tower. */
export const TOWER_BLOCKS = 6;
/** Blocks already standing when the scene starts (the tower's base). */
export const STARTING_BLOCKS = 1;
/** Carpet level inside the sitting child's rig (rig px). */
export const FLOOR_Y = 328;
/** Center line of the tower, at the child's right (screen right). */
export const TOWER_X = 232;
/** One block picked up and placed: about 2.7 seconds at 30 fps, slow and calm. */
export const BLOCK_CYCLE_FRAMES = 80;
/** After the last block the hand goes back to the lap: 1.5 seconds at 30 fps. */
export const RETURN_FRAMES = 45;

/** Loose blocks lying on the carpet in front of the right knee; picked from the last one backwards. */
export const HEAP_SLOTS: readonly { x: number; bottomY: number; tiltDeg: number }[] = [
  { x: 150, bottomY: FLOOR_Y, tiltDeg: -6 },
  { x: 176, bottomY: FLOOR_Y, tiltDeg: 4 },
  { x: 202, bottomY: FLOOR_Y, tiltDeg: -3 },
  { x: 163, bottomY: FLOOR_Y - BLOCK_SIZE_PX, tiltDeg: 8 },
  { x: 189, bottomY: FLOOR_Y - BLOCK_SIZE_PX, tiltDeg: -5 },
];

/** Right (screen right) shoulder and the arm segments up to the gripping point under the palm (rig px). */
const SHOULDER: Point = { x: 164, y: 216 };
const UPPER_ARM_PX = 50;
const FOREARM_TO_GRIP_PX = 48;
/** Keeps the solved arm from locking fully straight (rig px). */
const STRAIGHT_ARM_SLACK_PX = 1;
/** Where the front hand rests on the lap before the first and after the last block. */
const REST_GRIP: Point = { x: 176, y: 292 };
/** How high the carried block arcs above the straight line from heap to tower (rig px). */
const CARRY_ARC_PX = 16;
/** The other hand rests on the lap. */
const LAP_ARM: ArmPose = { bahu: 0, siku: -30 };
/** Gentle breathing sway of the resting hand (degrees, frames per radian). */
const REST_SWAY_DEG = 2;
const REST_SWAY_FRAMES = 30;

/**
 * Phases within one block cycle (fractions of BLOCK_CYCLE_FRAMES): reach the heap, close the fingers,
 * carry the block over, set it down; then it rests a moment on the tower.
 */
const PHASE = { reach: 0.38, grab: 0.44, place: 0.92 } as const;
/** The block is in the hand from the moment the fingers close until it is set down. */
const GRAB_CLOSED = 0.41;

const RAD_TO_DEG = 180 / Math.PI;

export interface StackingState {
  /** Blocks standing in the tower. */
  placed: number;
  /** Whether the hand is carrying a block right now. */
  holding: boolean;
  /** Point under the palm where a carried block is held (block's top center). */
  grip: Point;
}

/** Top edge of the tower block at `index` (0 = on the carpet). */
export function towerBlockTop(index: number): number {
  return FLOOR_Y - BLOCK_SIZE_PX * (index + 1);
}

/** Blocks still lying in the heap. */
export function heapCount(state: StackingState): number {
  return TOWER_BLOCKS - state.placed - Number(state.holding);
}

const smoothstep = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

function blend(a: Point, b: Point, t: number): Point {
  const s = smoothstep(t);
  return { x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s };
}

/** Carrying the block from the heap to the tower along a low, soft arc. */
function carry(pick: Point, drop: Point, t: number): Point {
  const p = blend(pick, drop, t);
  return { x: p.x, y: p.y - Math.sin(smoothstep(t) * Math.PI) * CARRY_ARC_PX };
}

/** Where block number `placedBefore` (tower index) is picked from and set down. */
function blockRoute(placedBefore: number): { pick: Point; drop: Point } {
  const slot = HEAP_SLOTS[TOWER_BLOCKS - placedBefore - 1];
  return { pick: { x: slot.x, y: slot.bottomY - BLOCK_SIZE_PX }, drop: { x: TOWER_X, y: towerBlockTop(placedBefore) } };
}

/** Hand path within one cycle: from the lap or the last tower spot → heap → tower top. */
function gripInCycle(t: number, from: Point, pick: Point, drop: Point): Point {
  if (t < PHASE.reach) return blend(from, pick, t / PHASE.reach);
  if (t < PHASE.grab) return pick;
  return carry(pick, drop, (t - PHASE.grab) / (PHASE.place - PHASE.grab));
}

const LAST_DROP: Point = { x: TOWER_X, y: towerBlockTop(TOWER_BLOCKS - 1) };

/** Tower finished: the hand comes back from the top block to the lap. */
function finishedState(sinceLastBlock: number): StackingState {
  return { placed: TOWER_BLOCKS, holding: false, grip: blend(LAST_DROP, REST_GRIP, sinceLastBlock / RETURN_FRAMES) };
}

/** What the stacking looks like `elapsed` frames after the action started; finished if unknown. */
export function stackingState(elapsed: number): StackingState {
  if (!Number.isFinite(elapsed)) return finishedState(RETURN_FRAMES);
  const frames = Math.max(0, elapsed);
  const cycle = Math.floor(frames / BLOCK_CYCLE_FRAMES);
  const cycles = TOWER_BLOCKS - STARTING_BLOCKS;
  if (cycle >= cycles) return finishedState(frames - cycles * BLOCK_CYCLE_FRAMES);
  const t = (frames % BLOCK_CYCLE_FRAMES) / BLOCK_CYCLE_FRAMES;
  const before = STARTING_BLOCKS + cycle;
  const { pick, drop } = blockRoute(before);
  const from = cycle === 0 ? REST_GRIP : blockRoute(before - 1).drop;
  const done = t >= PHASE.place;
  return { placed: before + Number(done), holding: t >= GRAB_CLOSED && !done, grip: gripInCycle(t, from, pick, drop) };
}

/**
 * Pose of the right (screen right) arm whose gripping point reaches `target` (two-segment inverse
 * kinematics). The elbow bends outwards, the forearm folds back towards the body (negative `siku`).
 */
export function reachRightArm(target: Point): ArmPose {
  const dx = target.x - SHOULDER.x;
  const dy = target.y - SHOULDER.y;
  const maxReach = UPPER_ARM_PX + FOREARM_TO_GRIP_PX - STRAIGHT_ARM_SLACK_PX;
  const minReach = Math.abs(UPPER_ARM_PX - FOREARM_TO_GRIP_PX) + STRAIGHT_ARM_SLACK_PX;
  const reach = Math.min(maxReach, Math.max(minReach, Math.hypot(dx, dy)));
  const towardTarget = Math.atan2(dx, dy);
  const shoulderOffset = Math.acos((UPPER_ARM_PX ** 2 + reach ** 2 - FOREARM_TO_GRIP_PX ** 2) / (2 * UPPER_ARM_PX * reach));
  const elbowInner = Math.acos((UPPER_ARM_PX ** 2 + FOREARM_TO_GRIP_PX ** 2 - reach ** 2) / (2 * UPPER_ARM_PX * FOREARM_TO_GRIP_PX));
  return { bahu: (towardTarget + shoulderOffset) * RAD_TO_DEG, siku: -(Math.PI - elbowInner) * RAD_TO_DEG };
}

/** Where the gripping point of the right arm ends up for a pose (forward kinematics, for checks). */
export function rightArmGrip(pose: ArmPose): Point {
  const upper = pose.bahu / RAD_TO_DEG;
  const fore = (pose.bahu + pose.siku) / RAD_TO_DEG;
  return {
    x: SHOULDER.x + UPPER_ARM_PX * Math.sin(upper) + FOREARM_TO_GRIP_PX * Math.sin(fore),
    y: SHOULDER.y + UPPER_ARM_PX * Math.cos(upper) + FOREARM_TO_GRIP_PX * Math.cos(fore),
  };
}

/** Both arms while stacking: the left hand on the lap, the right hand moving blocks. */
export function stackingArms(elapsed: number, frame: number): { kiri: ArmPose; kanan: ArmPose } {
  const sway = Math.sin(frame / REST_SWAY_FRAMES) * REST_SWAY_DEG;
  return { kiri: { bahu: LAP_ARM.bahu + sway, siku: LAP_ARM.siku }, kanan: reachRightArm(stackingState(elapsed).grip) };
}
