// A child climbing the ladder of a tall slide (action 'climbing-slide-ladder'): the ladder stands behind him, its
// two rails just beside his body, the slide chute going down to his right. He climbs slowly, one rung at a time:
// the back hand moves up the rail, then the front hand, then the front foot steps up onto the next rung and the
// body follows; then he rests a moment. Every second rest he looks carefully down at the ground before climbing on.
// Both hands stay fixed on the rails while the body rises, so they hold on tightly. Pure functions of the frames.
import type { ArmPose } from './motion';
import { reachPose, type Point } from './swingRopeGrip';

/** One rung climbed: hands, foot, body, then a short rest (frames, 3 s). */
export const STEP_FRAMES = 90;
/** The moves within one step (frames since the step started). */
const BACK_HAND_UP = { start: 0, end: 18 } as const;
const FRONT_HAND_UP = { start: 18, end: 36 } as const;
const FOOT_UP = { start: 36, end: 50 } as const;
const BODY_UP = { start: 50, end: 72 } as const;
/** After the body is up he rests until the end of the step. */
export const REST_START_FRAME = 72;
/** He climbs this many rungs, then stays up there holding on. */
export const RUNGS_CLIMBED = 3;

/** Distance between two rungs (rig px); the feet start on the ground at FLOOR_Y. */
export const RUNG_GAP_PX = 40;
export const FLOOR_Y = 392;
/** The ladder rails (rig px): just outside the body on both sides. */
export const BACK_RAIL_X = 36;
export const FRONT_RAIL_X = 204;
/** The ladder has this many rungs up to the slide platform. */
export const LADDER_RUNGS = 6;

/** Shoulders of the child rig (rig px). */
const BACK_SHOULDER: Point = { x: 76, y: 216 };
const FRONT_SHOULDER: Point = { x: 164, y: 216 };
/** A hand holding the rail low sits this far below the shoulder; reaching up it moves one rung higher (body px). */
const LOW_GRIP_Y = 246;

/** Looking down: the eyes go down, the head bows and tips towards the ground (Face lihatY, px, degrees). */
const LOOK_DOWN_GAZE = 1;
const LOOK_DOWN_DUCK_PX = 6;
const LOOK_DOWN_TILT_DEG = -6;
/** While climbing the eyes are a little up, on the next rung (Face lihatY). */
const CLIMB_GAZE_UP = -0.4;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);

/** Which step the child is in (0-based) and the frame within it; any frame, also negative ones. */
function stepAt(elapsed: number): { index: number; t: number } {
  const frame = Math.max(0, elapsed);
  return { index: Math.floor(frame / STEP_FRAMES), t: frame % STEP_FRAMES };
}

/** Progress of one move within the step (0..1, eased); a step after the last rung has no moves. */
function moveShare(elapsed: number, move: { start: number; end: number }): number {
  const { index, t } = stepAt(elapsed);
  if (index >= RUNGS_CLIMBED) return 0;
  return smoothstep(clamp01((t - move.start) / (move.end - move.start)));
}

/** Rungs fully climbed so far (whole steps behind him, at most RUNGS_CLIMBED). */
function rungsDone(elapsed: number): number {
  return Math.min(stepAt(elapsed).index, RUNGS_CLIMBED);
}

/** How high the feet stand above the ground (rig px): rising one rung per step, smoothly. */
export function climbHeight(elapsed: number): number {
  return (rungsDone(elapsed) + moveShare(elapsed, BODY_UP)) * RUNG_GAP_PX;
}

/** SVG transform of the body climbing the ladder. */
export function ladderTransform(elapsed: number): string {
  return `translate(0 ${-climbHeight(elapsed)})`;
}

/** The front foot lifted onto the next rung before the body follows (body px, ≥ 0). */
export function frontFootLiftPx(elapsed: number): number {
  return (moveShare(elapsed, FOOT_UP) - moveShare(elapsed, BODY_UP)) * RUNG_GAP_PX;
}

/** Height of a hand on its rail in body coordinates: up one rung when reached, back down as the body rises. */
function gripY(elapsed: number, handUp: { start: number; end: number }): number {
  return LOW_GRIP_Y - (moveShare(elapsed, handUp) - moveShare(elapsed, BODY_UP)) * RUNG_GAP_PX;
}

/** Both hands holding the rails: the back hand moves up first, then the front hand. */
export function ladderArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  return {
    kiri: reachPose(BACK_SHOULDER, { x: BACK_RAIL_X, y: gripY(elapsed, BACK_HAND_UP) }, false),
    kanan: reachPose(FRONT_SHOULDER, { x: FRONT_RAIL_X, y: gripY(elapsed, FRONT_HAND_UP) }, true),
  };
}

/** Where a hand is on its rail in the scene (rig px), for checking that it holds still while the body rises. */
export function handOnRail(elapsed: number, front: boolean): Point {
  const move = front ? FRONT_HAND_UP : BACK_HAND_UP;
  return { x: front ? FRONT_RAIL_X : BACK_RAIL_X, y: gripY(elapsed, move) - climbHeight(elapsed) };
}

/** How far he is looking down (0..1): softly in and out during the rest of every second step. */
export function lookDownShare(elapsed: number): number {
  const { index, t } = stepAt(elapsed);
  if (index % 2 === 0 || t < REST_START_FRAME) return 0;
  return Math.sin(((t - REST_START_FRAME) / (STEP_FRAMES - REST_START_FRAME)) * Math.PI);
}

export interface LadderLook {
  gazeY: number;
  headTiltDeg: number;
  headDuckPx: number;
}

/** Eyes and head: up at the next rung while climbing, now and then carefully down at the ground. */
export function ladderLook(elapsed: number): LadderLook {
  const down = lookDownShare(elapsed);
  return {
    gazeY: CLIMB_GAZE_UP + (LOOK_DOWN_GAZE - CLIMB_GAZE_UP) * down,
    headTiltDeg: LOOK_DOWN_TILT_DEG * down,
    headDuckPx: LOOK_DOWN_DUCK_PX * down,
  };
}
