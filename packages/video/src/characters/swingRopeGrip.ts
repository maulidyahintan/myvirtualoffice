// Motion of a child gripping a swing rope (action 'gripping-swing-rope'): standing beside the swing, the child
// grabs its near rope tightly with both hands and leans the whole body towards it, stubborn, giving it slow,
// soft tugs. The rope hangs still and straight, so both hands stay fixed on it while the body leans: the arm
// poses are solved from the shoulders to the grip points. Pure functions of the frames, unit-tested.
import { mixPose, type ArmPose } from './motion';

export interface Point {
  x: number;
  y: number;
}

/**
 * The near swing rope hangs straight down at this x, just behind the child's shoulder, and the far rope this
 * far to its right (rig px).
 */
export const ROPE_X = 196;
export const ROPE_GAP_PX = 74;
/** The swing seat hangs at this height (rig px). */
export const SEAT_Y = 336;
/** Where the hands hold the rope: the back hand higher, the front hand lower (rig px, upright scene). */
export const UPPER_GRIP: Point = { x: ROPE_X, y: 232 };
export const LOWER_GRIP: Point = { x: ROPE_X, y: 290 };
/** Arms hanging at rest before the child grabs the rope (degrees). */
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };

/** The body leans over from the feet (rig px). */
export const LEAN_PIVOT: Point = { x: 120, y: 392 };
/** The child leans in towards the rope until this frame, then holds on (frames since the action started). */
export const LEAN_IN_END_FRAME = 20;
/** Lean towards the rope, and the slow soft tug on top of it (degrees, frames per radian). */
export const LEAN_DEG = 9;
export const TUG_DEG = 1.5;
const TUG_PERIOD_FRAMES = 16;

/** Shoulders of the child rig (rig px): the back arm on the left, the front arm on the right. */
const BACK_SHOULDER: Point = { x: 76, y: 216 };
const FRONT_SHOULDER: Point = { x: 164, y: 216 };
/** Upper arm, and forearm up to the middle of the hand (rig px). */
export const UPPER_ARM_PX = 50;
export const FOREARM_TO_HAND_PX = 51;
/** Keeps a reached-for point a little inside the arm's span, so the arm never snaps fully straight (rig px). */
const REACH_MARGIN_PX = 1;

/** The head tilts a little into the lean and the gaze goes to the rope (degrees, Face lihatX). */
const HEAD_TILT_DEG = 4;
const GAZE_AT_ROPE = 1;

/** The inner elbow angle of a fully straight arm (degrees). */
const STRAIGHT_ARM_DEG = 180;
const DEG_PER_RAD = 180 / Math.PI;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** How far the child has leant in towards the rope (0..1, eased). */
export function leanShare(elapsed: number): number {
  return smooth(clamp01(elapsed / LEAN_IN_END_FRAME));
}

/** Lean of the whole body towards the rope (degrees, SVG rotation around the feet; positive = towards the rope). */
export function ropeLean(elapsed: number, frame: number): number {
  const tug = (1 + Math.sin(frame / TUG_PERIOD_FRAMES)) / 2;
  return leanShare(elapsed) * (LEAN_DEG + TUG_DEG * tug);
}

/** A point of the upright scene seen in the coordinates of the body leaning `leanDeg` around LEAN_PIVOT. */
export function toLeaningBody(p: Point, leanDeg: number): Point {
  const a = leanDeg / DEG_PER_RAD;
  const dx = p.x - LEAN_PIVOT.x;
  const dy = p.y - LEAN_PIVOT.y;
  return {
    x: LEAN_PIVOT.x + dx * Math.cos(a) + dy * Math.sin(a),
    y: LEAN_PIVOT.y - dx * Math.sin(a) + dy * Math.cos(a),
  };
}

/** Direction of an arm segment at `angleDeg` (Arm convention; `mirrored` for the front arm). */
function segment(angleDeg: number, length: number, mirrored: boolean): Point {
  const a = angleDeg / DEG_PER_RAD;
  const side = mirrored ? 1 : -1;
  return { x: side * Math.sin(a) * length, y: Math.cos(a) * length };
}

/** Middle of the hand for an arm pose from a shoulder (rig px). */
export function handPosition(shoulder: Point, pose: ArmPose, mirrored: boolean): Point {
  const upper = segment(pose.bahu, UPPER_ARM_PX, mirrored);
  const fore = segment(pose.bahu + pose.siku, FOREARM_TO_HAND_PX, mirrored);
  return { x: shoulder.x + upper.x + fore.x, y: shoulder.y + upper.y + fore.y };
}

/** Arm pose that puts the hand on `target` (as close as the arm reaches), the elbow bent out away from the body. */
export function reachPose(shoulder: Point, target: Point, mirrored: boolean): ArmPose {
  const side = mirrored ? 1 : -1;
  const dx = (target.x - shoulder.x) * side;
  const dy = target.y - shoulder.y;
  const span = clamp(Math.hypot(dx, dy), Math.abs(UPPER_ARM_PX - FOREARM_TO_HAND_PX) + REACH_MARGIN_PX, UPPER_ARM_PX + FOREARM_TO_HAND_PX - REACH_MARGIN_PX);
  const towardsTarget = Math.atan2(dx, dy) * DEG_PER_RAD;
  const atShoulder = Math.acos((UPPER_ARM_PX ** 2 + span ** 2 - FOREARM_TO_HAND_PX ** 2) / (2 * UPPER_ARM_PX * span)) * DEG_PER_RAD;
  const atElbow = Math.acos((UPPER_ARM_PX ** 2 + FOREARM_TO_HAND_PX ** 2 - span ** 2) / (2 * UPPER_ARM_PX * FOREARM_TO_HAND_PX)) * DEG_PER_RAD;
  return { bahu: towardsTarget + atShoulder, siku: atElbow - STRAIGHT_ARM_DEG };
}

/** Both arms on the rope at a given lean: the back hand on the upper grip, the front hand on the lower grip. */
export function heldRopeArms(leanDeg: number): { kiri: ArmPose; kanan: ArmPose } {
  return {
    kiri: reachPose(BACK_SHOULDER, toLeaningBody(UPPER_GRIP, leanDeg), false),
    kanan: reachPose(FRONT_SHOULDER, toLeaningBody(LOWER_GRIP, leanDeg), true),
  };
}

/** Arm poses: the hands come up from rest onto the rope while leaning in, then stay fixed on it. */
export function ropeGripArms(elapsed: number, frame: number): { kiri: ArmPose; kanan: ArmPose } {
  const t = leanShare(elapsed);
  const held = heldRopeArms(ropeLean(elapsed, frame));
  return { kiri: mixPose(REST_ARM, held.kiri, t), kanan: mixPose(REST_ARM, held.kanan, t) };
}

/** Head and gaze while holding on: the head tilts into the lean and the eyes look at the rope. */
export function ropeLook(elapsed: number): { headTiltDeg: number; gazeX: number } {
  const t = leanShare(elapsed);
  return { headTiltDeg: HEAD_TILT_DEG * t, gazeX: GAZE_AT_ROPE * t };
}
