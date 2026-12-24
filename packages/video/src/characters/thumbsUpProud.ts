// Motion of a proud child giving a thumbs up (action 'thumbs-up-proud'): he stands up tall with the chest puffed out
// a little, raises the front hand in front of him with the thumb up, then nods slowly twice and holds the pose.
// Pure functions of the frames since the action started.
import { lerp, mixPose, type ArmPose } from './motion';

/** Standing up tall and puffing the chest out takes this long (frames since the action started). */
export const STAND_TALL_END_FRAME = 12;
/** The front arm rises to the thumbs up between these frames. */
export const RAISE_START_FRAME = 8;
export const RAISE_END_FRAME = 26;
/** Two slow nods start after the thumb is up; each lasts this long (frames). */
export const NOD_START_FRAME = 30;
export const NOD_FRAMES = 18;
export const NOD_COUNT = 2;
/** How far the head dips at the bottom of a nod (rig px). */
export const NOD_DEPTH_PX = 6;

/** Front arm bent up in front of the chest, the fist held out with the thumb up (degrees). */
export const THUMB_ARM: ArmPose = { bahu: 30, siku: 118 };
/** Back hand resting proudly on the hip (degrees). */
export const HAND_ON_HIP: ArmPose = { bahu: 34, siku: -78 };
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
/** The raised thumb sways very slightly while held (degrees, frames per radian). */
const THUMB_SWAY_DEG = 1.5;
const THUMB_SWAY_PERIOD_FRAMES = 30;

/** Standing tall: the shoulders rise, the chin lifts and the body stretches a touch from the feet. */
export const SHOULDER_LIFT_PX = 4;
const HEAD_LIFT_PX = 3;
const CHIN_UP_GAZE = -0.2;
/** The head leans a little towards the raised thumb (degrees). */
const HEAD_TILT_DEG = 3;
/** Vertical stretch of the whole body when standing tall (1 = none). */
export const STAND_TALL_STRETCH = 0.015;
/** The feet stay on the floor while the body stretches (rig px). */
const FEET_Y = 392;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** How far the child has stood up tall and puffed the chest out (0..1, eased). */
export function standTallShare(elapsed: number): number {
  return smooth(clamp01(elapsed / STAND_TALL_END_FRAME));
}

/** How far the thumbs-up arm has risen (0..1, eased). */
export function raiseShare(elapsed: number): number {
  return smooth(clamp01((elapsed - RAISE_START_FRAME) / (RAISE_END_FRAME - RAISE_START_FRAME)));
}

/** Dip of the head while nodding: two soft nods, then still (rig px, ≥ 0). */
export function nodDropPx(elapsed: number): number {
  const local = elapsed - NOD_START_FRAME;
  if (local < 0 || local >= NOD_COUNT * NOD_FRAMES) return 0;
  const phase = (local % NOD_FRAMES) / NOD_FRAMES;
  return NOD_DEPTH_PX * Math.sin(Math.PI * phase) ** 2;
}

/** Arm poses: the front fist rises with the thumb up, the back hand settles on the hip. */
export function thumbsUpArms(elapsed: number, frame: number): { kiri: ArmPose; kanan: ArmPose } {
  const raise = raiseShare(elapsed);
  const kanan = mixPose(REST_ARM, THUMB_ARM, raise);
  const sway = Math.sin(frame / THUMB_SWAY_PERIOD_FRAMES) * THUMB_SWAY_DEG * raise;
  return { kiri: mixPose(REST_ARM, HAND_ON_HIP, standTallShare(elapsed)), kanan: { bahu: kanan.bahu + sway, siku: kanan.siku } };
}

export interface ProudLook {
  headTiltDeg: number;
  /** Positive = the head moves down (the nods minus the lifted chin). */
  headDropPx: number;
  gazeY: number;
  shoulderLiftPx: number;
}

/** Head, gaze and shoulders while standing proudly. */
export function proudLook(elapsed: number): ProudLook {
  const tall = standTallShare(elapsed);
  return {
    headTiltDeg: HEAD_TILT_DEG * raiseShare(elapsed),
    headDropPx: nodDropPx(elapsed) - HEAD_LIFT_PX * tall,
    gazeY: lerp(0, CHIN_UP_GAZE, tall),
    shoulderLiftPx: SHOULDER_LIFT_PX * tall,
  };
}

/** The body stretches up a touch from the feet when standing tall (SVG transform). */
export function standTallTransform(elapsed: number): string {
  const stretch = 1 + STAND_TALL_STRETCH * standTallShare(elapsed);
  return `translate(0 ${FEET_Y}) scale(1 ${stretch}) translate(0 ${-FEET_Y})`;
}
