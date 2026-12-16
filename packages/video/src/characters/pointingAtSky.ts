// Motion of a happy child pointing at the sky (action 'pointing-at-sky'): the head tilts back to look up, the
// front hand rises slowly and points high up towards the crescent moon, and the body bobs softly on tiptoe.
// The raise happens once, then the pose is held: pure functions of the frames since the action started.
import { lerp, mixPose, type ArmPose } from './motion';

/** The arm rises and the child goes up on tiptoe until this frame (frames since the action started). */
export const RAISE_END_FRAME = 24;

/** Front arm pointing up and out to the sky, the hand clear of the big head (degrees). */
export const POINT_ARM: ArmPose = { bahu: 124, siku: 14 };
/** Back arm bent softly in front of the tummy, glad and relaxed (degrees). */
const GLAD_BACK_ARM: ArmPose = { bahu: 18, siku: -44 };
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
/** The pointing arm sways a little while the child keeps looking (degrees, frames per radian). */
const POINT_SWAY_DEG = 2;
const POINT_SWAY_PERIOD_FRAMES = 28;

/** Up on tiptoe: a steady lift plus a small, slow bob of joy (rig px, frames per radian). */
export const TIPTOE_LIFT_PX = 7;
export const TIPTOE_BOB_PX = 4;
const TIPTOE_BOB_PERIOD_FRAMES = 9;

/** The front shoulder reaches up with the arm (rig px). */
export const POINT_SHOULDER_LIFT_PX = 6;
/** Looking up: the gaze goes up and to the pointing side (Face lihatX / lihatY, -1..1). */
const GAZE_UP = -1;
const GAZE_SIDE = 0.8;
/** The head tilts back towards the hand and the chin lifts (degrees, rig px). */
const HEAD_TILT_DEG = 6;
const HEAD_LIFT_PX = 5;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** How far the child has raised the arm and looked up (0..1, eased). */
export function raiseShare(elapsed: number): number {
  return smooth(clamp01(elapsed / RAISE_END_FRAME));
}

/** Arm poses: the front hand rises to point at the sky, the back hand rests in front of the tummy. */
export function pointingArms(elapsed: number, frame: number): { kiri: ArmPose; kanan: ArmPose } {
  const t = raiseShare(elapsed);
  const sway = Math.sin(frame / POINT_SWAY_PERIOD_FRAMES) * POINT_SWAY_DEG * t;
  const kanan = mixPose(REST_ARM, POINT_ARM, t);
  return { kiri: mixPose(REST_ARM, GLAD_BACK_ARM, t), kanan: { bahu: kanan.bahu + sway, siku: kanan.siku } };
}

/** Height of the body on tiptoe (rig px, ≥ 0). */
export function tiptoeLift(elapsed: number, frame: number): number {
  const bob = (1 + Math.sin(frame / TIPTOE_BOB_PERIOD_FRAMES)) / 2;
  return raiseShare(elapsed) * (TIPTOE_LIFT_PX + TIPTOE_BOB_PX * bob);
}

export interface SkyLook {
  gazeX: number;
  gazeY: number;
  headTiltDeg: number;
  headLiftPx: number;
  shoulderLiftPx: number;
}

/** Gaze and head while looking up at the sky. */
export function skyLook(elapsed: number): SkyLook {
  const t = raiseShare(elapsed);
  return {
    gazeX: lerp(0, GAZE_SIDE, t),
    gazeY: lerp(0, GAZE_UP, t),
    headTiltDeg: HEAD_TILT_DEG * t,
    headLiftPx: HEAD_LIFT_PX * t,
    shoulderLiftPx: POINT_SHOULDER_LIFT_PX * t,
  };
}
