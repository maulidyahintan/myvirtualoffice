// Motion of a worried child pointing over a garden fence at the house next door (action 'pointing-over-fence'):
// he rises slowly onto tiptoe to see over the fence at his right, the front hand comes up and points over its top
// with small, gentle anxious jabs, the back hand rests worried against the tummy and the eyes peer over the fence.
// The rise happens once, then the pose is held: pure functions of the frames since the action started.
import { lerp, mixPose, type ArmPose } from './motion';

/** The child is up on tiptoe with the arm raised by this frame (frames since the action started). */
export const RISE_END_FRAME = 26;

/** Front arm raised up and out, the finger just over the top of the fence (degrees). */
export const FENCE_POINT_ARM: ArmPose = { bahu: 126, siku: 12 };
/** Back hand pressed worriedly against the tummy (degrees). */
export const WORRIED_BACK_ARM: ArmPose = { bahu: 16, siku: -62 };
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
/** Small anxious jabs of the pointing forearm: size and slow pace (degrees, frames per radian). */
export const JAB_DEG = 5;
const JAB_PERIOD_FRAMES = 6;
/** Each jab cycle: a few soft jabs, then a pause while he keeps peering (frames). */
const JAB_CYCLE_FRAMES = 64;
const JAB_ACTIVE_FRAMES = 38;

/** Up on tiptoe: a steady lift plus a slow stretch to see further over the fence (rig px, frames per radian). */
export const TIPTOE_LIFT_PX = 9;
export const STRETCH_PX = 3;
const STRETCH_PERIOD_FRAMES = 14;

/** The front shoulder reaches up with the arm (rig px). */
export const SHOULDER_LIFT_PX = 6;
/** Peering over the fence: the eyes go to the pointing side and a little up (Face lihatX / lihatY, -1..1). */
const GAZE_SIDE = 1;
const GAZE_UP = -0.45;
/** The head leans towards the fence and the chin lifts to look over it (degrees, rig px). */
const HEAD_TILT_DEG = 5;
const HEAD_LIFT_PX = 4;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** How far the child has risen onto tiptoe and raised the arm (0..1, eased). */
export function riseShare(elapsed: number): number {
  return smooth(clamp01(elapsed / RISE_END_FRAME));
}

/** Forward jab of the pointing arm (degrees, 0..JAB_DEG): soft bursts of jabs separated by calm pauses. */
export function jabDeg(elapsed: number): number {
  const sinceRaised = elapsed - RISE_END_FRAME;
  if (sinceRaised < 0) return 0;
  const inCycle = sinceRaised % JAB_CYCLE_FRAMES;
  if (inCycle >= JAB_ACTIVE_FRAMES) return 0;
  return JAB_DEG * (1 - Math.cos(inCycle / JAB_PERIOD_FRAMES)) / 2;
}

/** Arm poses: the front hand points over the fence, the back hand rests worried on the tummy. */
export function fencePointingArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const t = riseShare(elapsed);
  const kanan = mixPose(REST_ARM, FENCE_POINT_ARM, t);
  return { kiri: mixPose(REST_ARM, WORRIED_BACK_ARM, t), kanan: { bahu: kanan.bahu, siku: kanan.siku + jabDeg(elapsed) } };
}

/** Height of the body on tiptoe (rig px, ≥ 0). */
export function fenceTiptoeLift(elapsed: number): number {
  const stretch = (1 - Math.cos(Math.max(0, elapsed - RISE_END_FRAME) / STRETCH_PERIOD_FRAMES)) / 2;
  return riseShare(elapsed) * (TIPTOE_LIFT_PX + STRETCH_PX * stretch);
}

export interface FenceLook {
  gazeX: number;
  gazeY: number;
  headTiltDeg: number;
  headLiftPx: number;
  shoulderLiftPx: number;
  tiptoeLiftPx: number;
}

/** Gaze, head, shoulder and tiptoe while peering over the fence. */
export function fenceLook(elapsed: number): FenceLook {
  const t = riseShare(elapsed);
  return {
    gazeX: lerp(0, GAZE_SIDE, t),
    gazeY: lerp(0, GAZE_UP, t),
    headTiltDeg: HEAD_TILT_DEG * t,
    headLiftPx: HEAD_LIFT_PX * t,
    shoulderLiftPx: SHOULDER_LIFT_PX * t,
    tiptoeLiftPx: fenceTiptoeLift(elapsed),
  };
}
