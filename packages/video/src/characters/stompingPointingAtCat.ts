// Motion of an annoyed child (action 'stomping-pointing-at-cat'): standing on a play carpet with toy blocks
// scattered around his feet, the shoulders tense up, the front hand points down at Mochi beside him and the
// back fist rests on the hip, then he gently stamps one foot twice (the same soft stamps as 'stomping-arms-crossed').
// One-off motion: pure functions of the frames since the action started, unit-tested.
import { mixPose, type ArmPose } from './motion';
import { STAMP_LIFT_PX, stampLiftPx } from './stompingArmsCrossed';

/** The shoulders rise and the arms move into place during the first frames of the action. */
export const RAISE_FRAMES = 16;
/** How far the tense shoulders rise (rig px). */
export const SHOULDER_RAISE_PX = 6;

/** Arms hanging at rest, before he points. */
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
/** Front arm pointing out and down to the screen right, where Mochi sits on the floor (degrees). */
export const POINT_ARM: ArmPose = { bahu: 62, siku: 8 };
/** Back arm with the fist on the hip, the elbow out to the side (solved for the 50 + 44 px arm). */
export const HIP_ARM: ArmPose = { bahu: 40, siku: -80 };
/** With each stamp the pointing hand lifts a little, as if saying "that one!" (degrees at the top of a stamp). */
export const POINT_NUDGE_DEG = 5;

/** The annoyed look: brows down in a pout, the head bowed a little towards Mochi, the eyes on it. */
export const ANNOYED_LOOK = { headDuckPx: 3, headTiltDeg: 4, gazeX: 1, gazeY: 0.7 } as const;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** How far the child has tensed up and raised the pointing arm (0..1, eased). */
export function raiseShare(elapsed: number): number {
  return smooth(clamp01(elapsed / RAISE_FRAMES));
}

/** How far the tense shoulders are raised (rig px, ≥ 0). */
export function annoyedShoulderRaisePx(elapsed: number): number {
  return raiseShare(elapsed) * SHOULDER_RAISE_PX;
}

/** Arm poses: the front hand points at Mochi (nudging up with each stamp), the back fist rests on the hip. */
export function annoyedPointingArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const t = raiseShare(elapsed);
  const nudge = (stampLiftPx(elapsed) / STAMP_LIFT_PX) * POINT_NUDGE_DEG;
  const point = mixPose(REST_ARM, POINT_ARM, t);
  return { kiri: mixPose(REST_ARM, HIP_ARM, t), kanan: { bahu: point.bahu + nudge, siku: point.siku } };
}
