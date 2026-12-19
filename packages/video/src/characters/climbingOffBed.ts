// A child climbing carefully off the bed (action 'climbing-off-bed-carefully'): the bed stands at the child's
// right (screen right). He starts up on the mattress edge, then slides slowly sideways off it and lowers himself
// to the floor, the body stooped forward a little, the front hand still holding the corner of the blanket that
// trails from the bed. All the while he glances carefully to the left and to the right, the eyes going back to
// the floor in between. Pure functions of the frames since the action started.
import type { ArmPose } from './motion';
import { reachFrontArm, type Point } from './scratchingHead';

/** The whole way down from the mattress to the floor takes this long (frames, 3 s). */
export const DESCENT_FRAMES = 90;
/** Up on the mattress the feet stand this much higher than the floor (rig px). */
export const BED_RISE_PX = 70;
/** Up on the mattress the body stands this far towards the bed (rig px). */
export const BED_SHIFT_X_PX = 60;
/** The sideways slide happens in the first part of the descent, the lowering in the later part (0..1). */
const SLIDE_END = 0.6;
const LOWER_START = 0.3;

/** The body stoops forward over the feet, towards the side he steps to (degrees, negative = screen left). */
export const STOOP_DEG = -7;
/** The stoop eases in over the first frames of the action. */
const STOOP_IN_FRAMES = 20;
/** Where the stooped body pivots: between the feet on the ground (rig px). */
export const FEET_PIVOT: Point = { x: 120, y: 392 };
/** The head ducks while stooping, watching the floor (rig px). */
export const STOOP_HEAD_DUCK_PX = 6;

/** One round of looking left, right and back down at the floor (frames, 3.6 s). */
export const GLANCE_CYCLE_FRAMES = 108;
/** Where the eyes are during a round: left = -1, right = 1, the floor = 0 (frame in the round, gaze). */
const GLANCE_KEYS: readonly { at: number; x: number }[] = [
  { at: 0, x: 0 },
  { at: 16, x: -1 },
  { at: 34, x: -1 },
  { at: 58, x: 1 },
  { at: 76, x: 1 },
  { at: 92, x: 0 },
  { at: GLANCE_CYCLE_FRAMES, x: 0 },
];
/** Watching the floor the eyes go down this far (Face lihatY). */
export const FLOOR_GAZE_DOWN = 0.6;
/** The head turns a little towards the side he glances at (degrees). */
export const GLANCE_TILT_DEG = 5;

/** Rig geometry: front shoulder (screen right). */
const FRONT_SHOULDER: Point = { x: 164, y: 216 };
/** The front hand holds the blanket corner beside the hip, a little behind the body (body coordinates). */
export const BLANKET_GRIP: Point = { x: 196, y: 298 };
/** The back arm is held out a little for balance, swaying softly (degrees, frames). */
const BALANCE_ARM: ArmPose = { bahu: 24, siku: 22 };
const BALANCE_SWAY_DEG = 3;
const BALANCE_SWAY_PERIOD_FRAMES = 22;

/** The bed beside the child, in rig px: the mattress top and its near (left) edge. */
export const BED = { left: 150, right: 340, mattressTop: 320, mattressHeight: 34, legHeight: 38 } as const;
/** Where the blanket leaves the mattress edge on its way down to the hand (rig px). */
export const BLANKET_EDGE: Point = { x: BED.left + 6, y: BED.mattressTop + 6 };
/** The trailing blanket sags this far below the straight line from the bed to the hand (rig px). */
const BLANKET_SAG_PX = 22;

const DEG = 180 / Math.PI;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);

/** Progress of the part of the descent between `start` and `end` (0..1, eased). */
function stage(elapsed: number, start: number, end: number): number {
  const t = elapsed / DESCENT_FRAMES;
  return smoothstep(clamp01((t - start) / (end - start)));
}

export interface ClimbOffset {
  /** Sideways shift of the body towards the bed (rig px, positive = screen right). */
  x: number;
  /** Height of the feet above the floor (rig px). */
  lift: number;
}

/** Where the body is on its way down: up on the mattress at the start, on the floor at the end. */
export function climbOffset(elapsed: number): ClimbOffset {
  return {
    x: (1 - stage(elapsed, 0, SLIDE_END)) * BED_SHIFT_X_PX,
    lift: (1 - stage(elapsed, LOWER_START, 1)) * BED_RISE_PX,
  };
}

/** Forward stoop of the body (degrees), easing in at the start and then held. */
export function stoopAngle(elapsed: number): number {
  return smoothstep(clamp01(elapsed / STOOP_IN_FRAMES)) * STOOP_DEG;
}

/** SVG transform of the body: shifted and lifted on the way down, stooped over the feet. */
export function climbTransform(elapsed: number): string {
  const { x, lift } = climbOffset(elapsed);
  return `translate(${x} ${-lift}) rotate(${stoopAngle(elapsed)} ${FEET_PIVOT.x} ${FEET_PIVOT.y})`;
}

/** Frame within the current glance round (works for any frame, also negative ones). */
function frameInCycle(elapsed: number): number {
  return ((elapsed % GLANCE_CYCLE_FRAMES) + GLANCE_CYCLE_FRAMES) % GLANCE_CYCLE_FRAMES;
}

/** Sideways gaze: -1 = glancing left, 1 = glancing right, 0 = eyes on the floor; eased between the keys. */
export function climbGlanceX(elapsed: number): number {
  const t = frameInCycle(elapsed);
  const next = GLANCE_KEYS.findIndex((key) => key.at > t);
  const from = GLANCE_KEYS[next - 1];
  const to = GLANCE_KEYS[next];
  return from.x + (to.x - from.x) * smoothstep((t - from.at) / (to.at - from.at));
}

export interface ClimbLook {
  /** Face lihatX: the eyes glance sideways. */
  gazeX: number;
  /** Face lihatY: down at the floor when not glancing. */
  gazeY: number;
  /** Head tilt towards the glance (degrees). */
  headTiltDeg: number;
  /** Head ducking with the stoop (rig px). */
  headDuckPx: number;
}

/** Eyes and head: glancing carefully left and right, watching the floor in between. */
export function climbLook(elapsed: number): ClimbLook {
  const x = climbGlanceX(elapsed);
  return {
    gazeX: x,
    gazeY: (1 - Math.abs(x)) * FLOOR_GAZE_DOWN,
    headTiltDeg: x * GLANCE_TILT_DEG,
    headDuckPx: (stoopAngle(elapsed) / STOOP_DEG) * STOOP_HEAD_DUCK_PX,
  };
}

/** Arms: the front hand holds the blanket corner by the hip, the back arm is held out for balance. */
export function climbingArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const sway = Math.sin(elapsed / BALANCE_SWAY_PERIOD_FRAMES) * BALANCE_SWAY_DEG;
  return {
    kiri: { bahu: BALANCE_ARM.bahu + sway, siku: BALANCE_ARM.siku },
    kanan: reachFrontArm(FRONT_SHOULDER, BLANKET_GRIP),
  };
}

/** Where the hand holding the blanket is in the rig, after the body's shift, lift and stoop. */
export function gripInRig(elapsed: number): Point {
  const { x, lift } = climbOffset(elapsed);
  const angle = stoopAngle(elapsed) / DEG;
  const dx = BLANKET_GRIP.x - FEET_PIVOT.x;
  const dy = BLANKET_GRIP.y - FEET_PIVOT.y;
  return {
    x: FEET_PIVOT.x + dx * Math.cos(angle) - dy * Math.sin(angle) + x,
    y: FEET_PIVOT.y + dx * Math.sin(angle) + dy * Math.cos(angle) - lift,
  };
}

/** Path of the blanket corner trailing from the mattress edge down to the hand, sagging softly between. */
export function trailingBlanketPath(elapsed: number): string {
  const hand = gripInRig(elapsed);
  const sagX = (BLANKET_EDGE.x + hand.x) / 2;
  const sagY = (BLANKET_EDGE.y + hand.y) / 2 + BLANKET_SAG_PX;
  return `M${BLANKET_EDGE.x} ${BLANKET_EDGE.y} Q${sagX} ${sagY} ${hand.x} ${hand.y}`;
}
