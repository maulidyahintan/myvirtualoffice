// Motion of a child waving goodbye (action 'waving-goodbye'): the front hand rises high, then the forearm waves
// slowly left and right a few times while the child bobs cheerfully on tiptoe. The raise happens once, the wave
// keeps going: pure functions of the frames since the action started.
import { mixPose, type ArmPose } from './motion';

/** The arm is up and the child is on tiptoe at this frame (frames since the action started). */
export const RAISE_END_FRAME = 18;

/** Front arm raised high and out to the side, the hand above the shoulder (degrees). */
export const WAVE_ARM: ArmPose = { bahu: 140, siku: 10 };
/** The forearm swings this far to each side of WAVE_ARM.siku (degrees). */
export const WAVE_SWING_DEG = 20;
/** Frames per radian of the wave: one slow left-right wave takes about 1.3 seconds. */
const WAVE_PERIOD_FRAMES = 6.5;
/** The back arm hangs relaxed beside the body (degrees). */
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };

/** Up on tiptoe: a steady lift plus a small cheerful bob in time with the wave (rig px). */
export const TIPTOE_LIFT_PX = 6;
export const TIPTOE_BOB_PX = 3;

/** The front shoulder reaches up with the arm (rig px). */
export const WAVE_SHOULDER_LIFT_PX = 5;
/** The head sways gently with the waving hand (degrees). */
export const HEAD_SWAY_DEG = 3;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** How far the hand has been raised (0..1, eased). */
export function raiseShare(elapsed: number): number {
  return smooth(clamp01(elapsed / RAISE_END_FRAME));
}

/** Phase of the wave, -1..1; it only starts once the hand is up, so the wave begins from the middle. */
export function wavePhase(elapsed: number): number {
  const waving = Math.max(0, elapsed - RAISE_END_FRAME);
  return Math.sin(waving / WAVE_PERIOD_FRAMES);
}

/** Arm poses: the front hand rises high and waves, the back arm hangs relaxed. */
export function wavingArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const raised = mixPose(REST_ARM, WAVE_ARM, raiseShare(elapsed));
  const swing = wavePhase(elapsed) * WAVE_SWING_DEG;
  return { kiri: REST_ARM, kanan: { bahu: raised.bahu, siku: raised.siku + swing } };
}

/** Height of the body on tiptoe (rig px, ≥ 0); it bobs up at both ends of every wave. */
export function waveTiptoeLift(elapsed: number): number {
  return raiseShare(elapsed) * (TIPTOE_LIFT_PX + TIPTOE_BOB_PX * Math.abs(wavePhase(elapsed)));
}

export interface WaveLook {
  headTiltDeg: number;
  shoulderLiftPx: number;
}

/** Head and front shoulder while waving. */
export function waveLook(elapsed: number): WaveLook {
  const t = raiseShare(elapsed);
  return { headTiltDeg: wavePhase(elapsed) * HEAD_SWAY_DEG * t, shoulderLiftPx: WAVE_SHOULDER_LIFT_PX * t };
}
