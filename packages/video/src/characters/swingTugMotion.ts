// Motion of two children tugging one swing between them (action 'tugging-swing-rope'): Mamas on the left and Ali
// on the right each grip one rope with both fists at the tummy and lean back, yanking it towards themselves in a
// slow rhythm. The seat hangs still in the middle, tilted towards whoever pulls harder. Pure functions of the
// frame, unit-tested; SwingTug draws them. Coordinates are rig px (240 × 400, feet at y 392).
import type { ArmPose } from './motion';

export interface Point {
  x: number;
  y: number;
}

/** Child arm: shoulders (left/back, right/front) and the upper and lower arm lengths (rig px). */
const BACK_SHOULDER: Point = { x: 76, y: 216 };
const FRONT_SHOULDER: Point = { x: 164, y: 216 };
const UPPER_ARM_PX = 50;
const LOWER_ARM_PX = 44;
/** Keeps the solved arm from going fully straight or fully folded (rig px). */
const REACH_MARGIN_PX = 0.5;

/** Where both fists hold the rope, in the child's own (unleaned) rig, before a yank (rig px). */
const GRIP: Point = { x: 150, y: 258 };
/** A yank draws the fists this far towards the body (rig px). */
const GRIP_PULL_PX = 8;
/** The child leans back from the feet: always a little, more with every yank (degrees). */
const LEAN_BASE_DEG = 8;
const LEAN_YANK_DEG = 5;
/** One slow yank and ease every two seconds (frames). */
const YANK_PERIOD_FRAMES = 60;
/** Ali yanks out of step with Mamas, so the two don't move like mirror images (frames). */
export const PARTNER_FRAME_OFFSET = 37;

/** The feet the child leans back from, and the swing in the middle of the rig (rig px). */
const FEET: Point = { x: 120, y: 392 };
export const SWING_CENTER_X = 120;
/** Each child stands this far beside the swing (rig px from the middle to the child's own middle). */
export const CHILD_SIDE_OFFSET_PX = 110;

/** The swing: the top beam the ropes hang from, the seat height and half its width (rig px). */
export const BEAM_Y = 4;
const SEAT_Y = 300;
export const SEAT_HALF_WIDTH_PX = 48;
/** The seat tilts up on Mamas's side, a bit more when he out-pulls Ali (degrees). */
const SEAT_BASE_TILT_DEG = 6;
const SEAT_TILT_PER_PULL_DEG = 4;

const DEG = 180 / Math.PI;
const toRad = (deg: number) => deg / DEG;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Arm pose that puts the wrist on the target, the elbow bent outwards (away from the other hand).
 * `mirrored` = the screen-right arm, drawn mirrored so positive angles still point away from the body.
 */
export function solveArm(shoulder: Point, target: Point, mirrored: boolean): ArmPose {
  const localX = (target.x - shoulder.x) * (mirrored ? -1 : 1);
  const localY = target.y - shoulder.y;
  const reach = clamp(Math.hypot(localX, localY), Math.abs(UPPER_ARM_PX - LOWER_ARM_PX) + REACH_MARGIN_PX, UPPER_ARM_PX + LOWER_ARM_PX - REACH_MARGIN_PX);
  const towardTarget = Math.atan2(-localX, localY);
  const shoulderOpen = Math.acos((UPPER_ARM_PX ** 2 + reach ** 2 - LOWER_ARM_PX ** 2) / (2 * UPPER_ARM_PX * reach));
  const elbowInner = Math.acos((UPPER_ARM_PX ** 2 + LOWER_ARM_PX ** 2 - reach ** 2) / (2 * UPPER_ARM_PX * LOWER_ARM_PX));
  return { bahu: (towardTarget + shoulderOpen) * DEG, siku: -(Math.PI - elbowInner) * DEG };
}

/** Where the wrist of an arm pose ends up (rig px), the inverse of `solveArm`. */
export function wristOf(shoulder: Point, pose: ArmPose, mirrored: boolean): Point {
  const side = mirrored ? -1 : 1;
  const upper = toRad(pose.bahu);
  const lower = toRad(pose.bahu + pose.siku);
  return {
    x: shoulder.x - side * (UPPER_ARM_PX * Math.sin(upper) + LOWER_ARM_PX * Math.sin(lower)),
    y: shoulder.y + UPPER_ARM_PX * Math.cos(upper) + LOWER_ARM_PX * Math.cos(lower),
  };
}

/** How hard the child is yanking right now, 0 (easing off) .. 1 (pulling hardest); smooth, no jerk. */
export function yank(frame: number): number {
  return (1 - Math.cos((frame / YANK_PERIOD_FRAMES) * 2 * Math.PI)) / 2;
}

/** How far the child leans back, away from the swing (degrees, ≥ LEAN_BASE_DEG). */
export function tugLean(frame: number): number {
  return LEAN_BASE_DEG + LEAN_YANK_DEG * yank(frame);
}

/** Where the fists hold the rope in the child's own (unleaned) rig (rig px). */
export function gripPoint(frame: number): Point {
  return { x: GRIP.x - GRIP_PULL_PX * yank(frame), y: GRIP.y };
}

/** Both fists on the rope at the tummy: the back arm crosses the body, the front arm bends in. */
export function tuggingArms(frame: number): { kiri: ArmPose; kanan: ArmPose } {
  const grip = gripPoint(frame);
  return { kiri: solveArm(BACK_SHOULDER, grip, false), kanan: solveArm(FRONT_SHOULDER, grip, true) };
}

/** The grip in the scene: leaned back from the feet, then moved to the child's side of the swing (rig px). */
export function gripInScene(frame: number, side: 'left' | 'right'): Point {
  const grip = gripPoint(frame);
  const lean = -toRad(tugLean(frame));
  const dx = grip.x - FEET.x;
  const dy = grip.y - FEET.y;
  const leanedX = FEET.x + dx * Math.cos(lean) - dy * Math.sin(lean);
  const leanedY = FEET.y + dx * Math.sin(lean) + dy * Math.cos(lean);
  const leftX = leanedX - CHILD_SIDE_OFFSET_PX;
  return { x: side === 'left' ? leftX : 2 * SWING_CENTER_X - leftX, y: leanedY };
}

/** Seat tilt (degrees, positive = Mamas's left end up): steady, swaying softly with who pulls harder. */
export function seatTilt(mamasFrame: number, aliFrame: number): number {
  return SEAT_BASE_TILT_DEG + SEAT_TILT_PER_PULL_DEG * (yank(mamasFrame) - yank(aliFrame));
}

/** The two ends of the seat where the ropes are tied (rig px); the seat itself stays in the middle. */
export function seatEnds(tiltDeg: number): { left: Point; right: Point } {
  const a = toRad(tiltDeg);
  const dx = SEAT_HALF_WIDTH_PX * Math.cos(a);
  const dy = SEAT_HALF_WIDTH_PX * Math.sin(a);
  return {
    left: { x: SWING_CENTER_X - dx, y: SEAT_Y - dy },
    right: { x: SWING_CENTER_X + dx, y: SEAT_Y + dy },
  };
}

/** Where a rope hangs from the beam, straight above its end of the untilted seat (rig px). */
export function ropeTop(side: 'left' | 'right'): Point {
  const sign = side === 'left' ? -1 : 1;
  return { x: SWING_CENTER_X + sign * SEAT_HALF_WIDTH_PX, y: BEAM_Y };
}

export const SEAT_CENTER: Point = { x: SWING_CENTER_X, y: SEAT_Y };
