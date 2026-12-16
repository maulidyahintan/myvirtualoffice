// Mamas shaking a pillow once over the bed (action 'shaking-pillow'): he holds it by its top corners with
// both hands, slowly lifts it to his chest, gives it one soft flap down so the bottom of the pillow swings,
// lets it settle with a gentle wobble and then holds it still. Pure functions of the frames since the action
// started, in the child's 240×400 rig, unit-tested.
import { hangingAngle, type Point } from './interactions';
import type { ArmPose } from './motion';

/** The child's left shoulder and arm lengths (see Mamas.tsx); the right side mirrors it around x = 120. */
const LEFT_SHOULDER: Point = { x: 76, y: 216 };
const UPPER_ARM_PX = 50;
const FOREARM_PX = 44;

/** The hands hold the pillow's top corners, this far out from the shoulders (rig px). */
export const GRIP_OUTSIDE_SHOULDER_PX = 14;
/** Height of the hands: resting at the belly, lifted to the chest, lowest point of the flap (rig px). */
export const REST_GRIP_Y = 300;
export const LIFTED_GRIP_Y = 268;
export const LOW_GRIP_Y = 306;

/** Timeline (frames at 30 fps): hold still, lift slowly, one soft flap down, settle back. */
export const HOLD_FRAMES = 12;
export const LIFT_FRAMES = 36;
export const FLAP_FRAMES = 22;
export const SETTLE_FRAMES = 40;
const LIFT_END = HOLD_FRAMES + LIFT_FRAMES;
const FLAP_END = LIFT_END + FLAP_FRAMES;
export const SHAKE_END_FRAMES = FLAP_END + SETTLE_FRAMES;

/** Afterwards the pillow only rises and falls a little with his breathing (rig px, frames). */
const BREATH_PX = 1.5;
const BREATH_PERIOD_FRAMES = 90;

/** How far the pillow's bottom lags while being lifted, and swings on after the flap (fractions of a full bend). */
const LIFT_SAG = 0.3;
const SETTLE_SWING = 0.8;

/** Fluffs float off the pillow for this long after the flap (frames). */
export const FLUFF_FRAMES = 45;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);
const mix = (from: number, to: number, t: number): number => from + (to - from) * smoothstep(clamp01(t));
const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;
const toDegrees = (radians: number): number => (radians * 180) / Math.PI;

/** Height of the hands (the pillow's top edge) in the rig. */
export function pillowGripY(elapsed: number): number {
  if (elapsed < HOLD_FRAMES) return REST_GRIP_Y;
  if (elapsed < LIFT_END) return mix(REST_GRIP_Y, LIFTED_GRIP_Y, (elapsed - HOLD_FRAMES) / LIFT_FRAMES);
  if (elapsed < FLAP_END) return mix(LIFTED_GRIP_Y, LOW_GRIP_Y, (elapsed - LIFT_END) / FLAP_FRAMES);
  if (elapsed < SHAKE_END_FRAMES) return mix(LOW_GRIP_Y, REST_GRIP_Y, (elapsed - FLAP_END) / SETTLE_FRAMES);
  return REST_GRIP_Y + Math.sin(((elapsed - SHAKE_END_FRAMES) / BREATH_PERIOD_FRAMES) * 2 * Math.PI) * BREATH_PX;
}

/**
 * Bend of the pillow's bottom, -1 (bulging up, lagging behind the flap) .. 1 (swinging down); 0 when still.
 */
export function pillowBend(elapsed: number): number {
  if (elapsed < HOLD_FRAMES || elapsed >= SHAKE_END_FRAMES) return 0;
  if (elapsed < LIFT_END) return Math.sin(((elapsed - HOLD_FRAMES) / LIFT_FRAMES) * Math.PI) * LIFT_SAG;
  if (elapsed < FLAP_END) return -Math.sin(((elapsed - LIFT_END) / FLAP_FRAMES) * Math.PI);
  const t = (elapsed - FLAP_END) / SETTLE_FRAMES;
  return Math.sin(t * 2 * Math.PI) * (1 - t) * SETTLE_SWING;
}

/** Progress of the little fluffs drifting off the pillow after the flap, 0..1, or null when none show. */
export function fluffProgress(elapsed: number): number | null {
  const since = elapsed - FLAP_END;
  return since >= 0 && since < FLUFF_FRAMES ? since / FLUFF_FRAMES : null;
}

/** Left hand position; the right hand mirrors it around the rig's centre. */
export function leftGrip(elapsed: number): Point {
  return { x: LEFT_SHOULDER.x - GRIP_OUTSIDE_SHOULDER_PX, y: pillowGripY(elapsed) };
}

/** Two-part arm reaching `target` with the elbow bent outwards, away from the body (unmirrored Arm convention). */
export function elbowOutPose(shoulder: Point, target: Point): ArmPose {
  const distance = Math.min(Math.hypot(target.x - shoulder.x, target.y - shoulder.y), UPPER_ARM_PX + FOREARM_PX);
  const cosine = (UPPER_ARM_PX ** 2 + distance ** 2 - FOREARM_PX ** 2) / (2 * UPPER_ARM_PX * distance);
  const bahu = hangingAngle(shoulder, target) + toDegrees(Math.acos(Math.min(1, Math.max(-1, cosine))));
  const radians = toRadians(bahu);
  const elbow = { x: shoulder.x - Math.sin(radians) * UPPER_ARM_PX, y: shoulder.y + Math.cos(radians) * UPPER_ARM_PX };
  return { bahu, siku: hangingAngle(elbow, target) - bahu };
}

/** Both arms holding the pillow's top corners; the pose is the same on both sides because the rig is symmetric. */
export function pillowArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const pose = elbowOutPose(LEFT_SHOULDER, leftGrip(elapsed));
  return { kiri: pose, kanan: pose };
}
