// Motion of a puzzled child scratching the cap (action 'scratching-head'): the head tilts towards the front
// hand, which reaches up to the side of the cap and rubs it gently. Pure functions of the frame, unit-tested.
import type { ArmPose } from './motion';

export interface Point {
  x: number;
  y: number;
}

/** Base head tilt towards the scratching hand (degrees, clockwise) plus a slow, small sway. */
const HEAD_TILT_DEG = 14;
const HEAD_SWAY_DEG = 1.5;
const HEAD_SWAY_PERIOD_FRAMES = 40;
/** The head ducks a little towards the hand (rig px). */
export const SCRATCH_HEAD_DUCK_PX = 8;
/** The scratching shoulder shrugs up so the short arm reaches the big head (rig px). */
export const SCRATCH_SHOULDER_LIFT_PX = 12;

/** Rig geometry of the child (see Mamas.tsx): head pivot and scale, front shoulder, arm lengths. */
const HEAD_PIVOT: Point = { x: 120, y: 196 };
const HEAD_SCALE = 1.14;
const FRONT_SHOULDER: Point = { x: 164, y: 216 };
const UPPER_ARM_PX = 50;
/** Forearm plus the offset of the palm's centre beyond the wrist. */
const FOREARM_TO_PALM_PX = 44 + 7;
/** Keeps the arm a hair short of fully straight, so the elbow never snaps. */
const MIN_ELBOW_BEND_PX = 1;

/** Spot on the side of the cap, just above the brim (head drawing coordinates). */
const CAP_SIDE: Point = { x: 174, y: 98 };
const RUB_PX = 4;
const RUB_PERIOD_FRAMES = 2.5;

const DEG = 180 / Math.PI;

/** Head tilt while scratching (degrees, positive = towards the front hand). */
export function scratchHeadTilt(frame: number): number {
  return HEAD_TILT_DEG + Math.sin(frame / HEAD_SWAY_PERIOD_FRAMES) * HEAD_SWAY_DEG;
}

/** Where a point drawn on the head ends up on the body, after the head's scale, tilt and duck. */
export function headPointOnBody(point: Point, tiltDeg: number, duckPx: number): Point {
  const dx = (point.x - HEAD_PIVOT.x) * HEAD_SCALE;
  const dy = (point.y - HEAD_PIVOT.y) * HEAD_SCALE;
  const cos = Math.cos(tiltDeg / DEG);
  const sin = Math.sin(tiltDeg / DEG);
  return { x: HEAD_PIVOT.x + dx * cos - dy * sin, y: HEAD_PIVOT.y + dx * sin + dy * cos + duckPx };
}

/** Palm centre of the mirrored front arm for a pose (forward kinematics). */
export function frontPalm(pose: ArmPose, shoulder: Point): Point {
  const elbow = { x: shoulder.x + UPPER_ARM_PX * Math.sin(pose.bahu / DEG), y: shoulder.y + UPPER_ARM_PX * Math.cos(pose.bahu / DEG) };
  const forearm = (pose.bahu + pose.siku) / DEG;
  return { x: elbow.x + FOREARM_TO_PALM_PX * Math.sin(forearm), y: elbow.y + FOREARM_TO_PALM_PX * Math.cos(forearm) };
}

/** Two-bone reach of the mirrored front arm towards a target, elbow pointing outwards (falls short when too far). */
export function reachFrontArm(shoulder: Point, target: Point): ArmPose {
  const dx = target.x - shoulder.x;
  const dy = target.y - shoulder.y;
  const reach = Math.min(Math.hypot(dx, dy), UPPER_ARM_PX + FOREARM_TO_PALM_PX - MIN_ELBOW_BEND_PX);
  const direction = Math.atan2(dx, dy) * DEG;
  const atShoulder = lawOfCosines(UPPER_ARM_PX, reach, FOREARM_TO_PALM_PX);
  const atElbow = lawOfCosines(UPPER_ARM_PX, FOREARM_TO_PALM_PX, reach);
  return { bahu: direction - atShoulder, siku: 180 - atElbow };
}

/** Angle (degrees) between sides a and b of a triangle whose third side is c. */
function lawOfCosines(a: number, b: number, c: number): number {
  const cos = (a * a + b * b - c * c) / (2 * a * b);
  return Math.acos(Math.min(1, Math.max(-1, cos))) * DEG;
}

/** The scratching spot on the cap, rubbed gently up and down. */
export function scratchTarget(frame: number): Point {
  const spot = headPointOnBody(CAP_SIDE, scratchHeadTilt(frame), SCRATCH_HEAD_DUCK_PX);
  return { x: spot.x, y: spot.y + Math.sin(frame / RUB_PERIOD_FRAMES) * RUB_PX };
}

/** Front shoulder while scratching, shrugged up. */
export function scratchShoulder(): Point {
  return { x: FRONT_SHOULDER.x, y: FRONT_SHOULDER.y - SCRATCH_SHOULDER_LIFT_PX };
}

/** The back arm hangs loosely, a little away from the body (degrees). */
const LOOSE_ARM: ArmPose = { bahu: 8, siku: 10 };

/** Arms while scratching: the front hand rubs the side of the cap, the other hangs loosely. */
export function childScratchArms(frame: number): { kiri: ArmPose; kanan: ArmPose } {
  return { kiri: LOOSE_ARM, kanan: reachFrontArm(scratchShoulder(), scratchTarget(frame)) };
}

const QUESTION_BOB_PX = 3;
const QUESTION_BOB_PERIOD_FRAMES = 18;

/** Gentle up-and-down float of the little question mark beside the head (rig px). */
export function questionMarkBob(frame: number): number {
  return Math.sin(frame / QUESTION_BOB_PERIOD_FRAMES) * QUESTION_BOB_PX;
}
