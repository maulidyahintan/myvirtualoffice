// Motion of a curious child pointing at a bee (action 'pointing-at-bee'): the child leans forward a little
// towards a flower in front of him and points at the small bee on it with the front hand; the bee rests on the
// flower for a moment, then takes off and slowly circles the flower while the finger softly follows it.
// Pure functions of the frame, unit-tested.
import { lerp, mixPose, type ArmPose } from './motion';
import { frontPalm, reachFrontArm, type Point } from './scratchingHead';

/** The child leans from the feet towards the flower (degrees, clockwise) and sways a little while watching. */
export const LEAN_DEG = 7;
const LEAN_SWAY_DEG = 1;
const LEAN_SWAY_PERIOD_FRAMES = 45;
/** The lean eases in over this many frames after the action starts. */
const LEAN_IN_FRAMES = 24;
/** Pivot of the lean: between the shoes on the floor (rig px). */
const LEAN_PIVOT: Point = { x: 120, y: 392 };

/** The flower stands on the floor in front of the child, just out of reach of the finger (rig px). */
export const FLOWER_BASE: Point = { x: 290, y: 392 };
export const FLOWER_HEAD: Point = { x: 290, y: 324 };

/** The bee rests on the flower, then takes off and circles it on a flat ellipse (rig px, frames). */
export const BEE_PERCH_FRAMES = 36;
const BEE_TAKE_OFF_FRAMES = 30;
/** The bee rests on top of the flower head. */
const BEE_PERCH_OFFSET_PX = 12;
export const BEE_ORBIT_X_PX = 30;
const BEE_ORBIT_Y_PX = 12;
/** Height of the orbit above the flower head (rig px). */
const BEE_ORBIT_LIFT_PX = 18;
/** One slow lap around the flower (frames). */
export const BEE_LAP_FRAMES = 150;
const BEE_BOB_PX = 3;
const BEE_BOB_PERIOD_FRAMES = 9;
/** The wings flutter softly, not as a flicker (degrees, frames). */
const WING_FLUTTER_DEG = 14;
const WING_FLUTTER_PERIOD_FRAMES = 2.2;

/** The pointing arm rises after the lean has started (frames). */
const ARM_RAISE_START_FRAME = 8;
const ARM_RAISE_END_FRAME = 34;
/** The finger follows only part of the bee's way, so the arm moves calmly. */
const ARM_FOLLOW_SHARE = 0.5;
/** Front shoulder of the child (rig px, see Mamas.tsx). */
const FRONT_SHOULDER: Point = { x: 164, y: 216 };
/** Aim point distance from the shoulder: longer than the arm, so the elbow stays almost straight (rig px). */
const POINT_REACH_PX = 140;
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
/** The back hand hangs loosely, a little forward with the lean (degrees). */
const BACK_ARM: ArmPose = { bahu: 12, siku: 10 };

/** Head: tilted and ducked towards the flower; the gaze down at the bee (degrees, rig px, Face lihatY). */
export const HEAD_TILT_DEG = 6;
export const HEAD_DUCK_PX = 5;
const GAZE_DOWN = 0.5;

/** The index finger sticks out of the fist along the forearm (rig px). */
const FINGER_START_PX = 9;
const FINGER_END_PX = 20;

const DEG = 180 / Math.PI;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Progress (0..1) of the time between two frames. */
const progress = (elapsed: number, start: number, end: number) => clamp01((elapsed - start) / (end - start));

/** Forward lean of the whole child (degrees): eases in, then sways softly. */
export function leanAngle(elapsed: number, frame: number): number {
  const share = smooth(progress(elapsed, 0, LEAN_IN_FRAMES));
  return share * (LEAN_DEG + Math.sin(frame / LEAN_SWAY_PERIOD_FRAMES) * LEAN_SWAY_DEG);
}

/** SVG transform that leans the child's body from the feet. */
export function leanTransform(leanDeg: number): string {
  return `rotate(${leanDeg} ${LEAN_PIVOT.x} ${LEAN_PIVOT.y})`;
}

/** A point of the scene expressed in the leaned body's own coordinates (inverse of the lean). */
export function toLeanedBody(point: Point, leanDeg: number): Point {
  const dx = point.x - LEAN_PIVOT.x;
  const dy = point.y - LEAN_PIVOT.y;
  const cos = Math.cos(leanDeg / DEG);
  const sin = Math.sin(leanDeg / DEG);
  return { x: LEAN_PIVOT.x + dx * cos + dy * sin, y: LEAN_PIVOT.y - dx * sin + dy * cos };
}

/** How far the bee has lifted off the flower into its circle (0 = resting on the flower, 1 = circling). */
export function beeFlight(elapsed: number): number {
  return smooth(progress(elapsed, BEE_PERCH_FRAMES, BEE_PERCH_FRAMES + BEE_TAKE_OFF_FRAMES));
}

const lapPhase = (frame: number) => (frame / BEE_LAP_FRAMES) * 2 * Math.PI;

export interface BeeState {
  x: number;
  y: number;
  /** Horizontal facing (-1..1): the sign is the flying direction; near 0 while turning round. */
  facing: number;
  /** True while the bee flies round the back of the flower (drawn behind it). */
  behindFlower: boolean;
  /** Wing angle (degrees). */
  wingDeg: number;
}

/** Where the bee is: resting on the flower head, then gently circling it. */
export function beeState(elapsed: number, frame: number): BeeState {
  const flight = beeFlight(elapsed);
  const phase = lapPhase(frame);
  const perchY = FLOWER_HEAD.y - BEE_PERCH_OFFSET_PX;
  const orbitY = FLOWER_HEAD.y - BEE_ORBIT_LIFT_PX + Math.sin(phase) * BEE_ORBIT_Y_PX;
  const bob = Math.sin(frame / BEE_BOB_PERIOD_FRAMES) * BEE_BOB_PX * flight;
  return {
    x: FLOWER_HEAD.x + Math.cos(phase) * BEE_ORBIT_X_PX * flight,
    y: lerp(perchY, orbitY, flight) + bob,
    facing: flight > 0 ? -Math.sin(phase) : 1,
    behindFlower: flight > 0 && Math.sin(phase) < 0,
    wingDeg: Math.sin(frame / WING_FLUTTER_PERIOD_FRAMES) * WING_FLUTTER_DEG,
  };
}

/** Spot the finger points at: the flower head, drawn part of the way towards the bee. */
export function pointTarget(elapsed: number, frame: number): Point {
  const bee = beeState(elapsed, frame);
  return {
    x: lerp(FLOWER_HEAD.x, bee.x, ARM_FOLLOW_SHARE),
    y: lerp(FLOWER_HEAD.y, bee.y, ARM_FOLLOW_SHARE),
  };
}

/** A spot on the line from the shoulder through the target, past the arm's reach, so the arm points straight. */
function beyondReach(target: Point): Point {
  const dx = target.x - FRONT_SHOULDER.x;
  const dy = target.y - FRONT_SHOULDER.y;
  const scale = POINT_REACH_PX / Math.hypot(dx, dy);
  return { x: FRONT_SHOULDER.x + dx * scale, y: FRONT_SHOULDER.y + dy * scale };
}

/** Arms: the front arm rises and points at the bee (solved in the leaned body), the back arm hangs loosely. */
export function pointingArms(elapsed: number, frame: number): { kiri: ArmPose; kanan: ArmPose } {
  const target = toLeanedBody(pointTarget(elapsed, frame), leanAngle(elapsed, frame));
  const aim = reachFrontArm(FRONT_SHOULDER, beyondReach(target));
  const raise = smooth(progress(elapsed, ARM_RAISE_START_FRAME, ARM_RAISE_END_FRAME));
  return { kiri: BACK_ARM, kanan: mixPose(REST_ARM, aim, raise) };
}

export interface Segment {
  from: Point;
  to: Point;
}

/** The pointing index finger: from the fist outwards along the forearm (body coordinates). */
export function pointingFinger(pose: ArmPose): Segment {
  const palm = frontPalm(pose, FRONT_SHOULDER);
  const forearm = (pose.bahu + pose.siku) / DEG;
  const along = (px: number): Point => ({ x: palm.x + Math.sin(forearm) * px, y: palm.y + Math.cos(forearm) * px });
  return { from: along(FINGER_START_PX), to: along(FINGER_END_PX) };
}

/** Head tilt and duck towards the flower, easing in with the lean. */
export function curiousHead(elapsed: number): { tiltDeg: number; duckPx: number; gazeY: number } {
  const share = smooth(progress(elapsed, 0, LEAN_IN_FRAMES));
  return { tiltDeg: HEAD_TILT_DEG * share, duckPx: HEAD_DUCK_PX * share, gazeY: GAZE_DOWN * share };
}
