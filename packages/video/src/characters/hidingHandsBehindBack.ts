// Motion of a child caught out (action 'hiding-hands-behind-back'): he stiffens and quickly, but smoothly, tucks
// both hands behind his back, the shoulders lift a little and the head bows, with an awkward little smile.
// One-off motion: pure functions of the frames since the action started, unit-tested.
import { mixPose, type ArmPose } from './motion';

/** Both hands slip behind the back within these frames: quick, yet eased so it never jerks. */
export const HIDE_FRAMES = 10;
/** The shoulders lift and the head bows a little slower than the hands (frames). */
export const SHRUG_FRAMES = 16;
/** The stiff smile appears once the hands are hidden (fraction of the hide). */
const SMILE_FROM = 0.8;

/** Arms hanging at rest, before they hide (the usual idle pose). */
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
/**
 * Hands behind the back (solved for the 50 + 44 px arm): the upper arm hangs just out from the side, so the
 * elbow peeks past the shirt, and the forearm folds in towards the middle of the back, the hand behind the
 * shirt at about y 290.
 */
export const HIDDEN_ARM: ArmPose = { bahu: 10, siku: -70 };
/** Standing stiffly, the arms only shift with a very small breath (degrees, frames). */
const BREATH_SWAY_DEG = 0.8;
const BREATH_PERIOD_FRAMES = 36;

/** Sheepish posture once hidden: raised shoulders, head bowed a little and tilted, eyes down and to the front. */
const SHOULDER_LIFT_PX = 5;
const HEAD_DUCK_PX = 6;
const HEAD_TILT_DEG = -4;
const GAZE_DOWN = 0.5;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** How far the hands have slipped behind the back (0..1, eased). */
export function hideProgress(elapsed: number): number {
  return smooth(clamp01(elapsed / HIDE_FRAMES));
}

/** Both arm poses: from hanging at the sides to tucked behind the back, then held there stiffly. */
export function hiddenHandsArms(elapsed: number, f: number): { kiri: ArmPose; kanan: ArmPose } {
  const sway = Math.sin(f / BREATH_PERIOD_FRAMES) * BREATH_SWAY_DEG;
  const pose = mixPose(REST_ARM, HIDDEN_ARM, hideProgress(elapsed));
  const held: ArmPose = { bahu: pose.bahu + sway, siku: pose.siku };
  return { kiri: held, kanan: held };
}

export interface SheepishLook {
  shoulderLiftPx: number;
  headDuckPx: number;
  headTiltDeg: number;
  /** Face lihatY (-1..1): the eyes drop a little. */
  gazeY: number;
  /** The awkward smile shows. */
  smiling: boolean;
}

/** Shoulders, head and smile while hiding the hands. */
export function sheepishLook(elapsed: number): SheepishLook {
  const shrug = smooth(clamp01(elapsed / SHRUG_FRAMES));
  return {
    shoulderLiftPx: shrug * SHOULDER_LIFT_PX,
    headDuckPx: shrug * HEAD_DUCK_PX,
    headTiltDeg: shrug * HEAD_TILT_DEG,
    gazeY: shrug * GAZE_DOWN,
    smiling: hideProgress(elapsed) >= SMILE_FROM,
  };
}
