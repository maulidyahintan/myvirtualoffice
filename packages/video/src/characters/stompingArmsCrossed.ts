// Motion of a sulking child (action 'stomping-arms-crossed'): standing with his back to a football goal, the
// shoulders droop and both arms fold across the chest, then he gently stamps one foot twice in annoyance.
// One-off motion: pure functions of the frames since the action started, unit-tested.
import { mixPose, type ArmPose } from './motion';

/** The arms fold across the chest during the first frames of the action. */
export const ARMS_FOLD_FRAMES = 14;
/** Each stamp starts at one of these frames (two stamps, then he stands still, sulking). */
export const STAMP_START_FRAMES = [24, 58] as const;
/** A stamp: the foot rises slowly, then comes down a little quicker, but still softly (frames). */
export const STAMP_LIFT_FRAMES = 12;
export const STAMP_DROP_FRAMES = 7;
/** How high the stamping foot is lifted (rig px). */
export const STAMP_LIFT_PX = 14;
/** A small dust puff spreads by the foot for this many frames after it lands. */
export const PUFF_FRAMES = 16;

/** Arms hanging at rest, before they fold. */
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
/**
 * Folded arms (solved for the 50 + 44 px arm): both upper arms against the sides, the forearms lying across the
 * chest at about y 255–262; the front forearm sits a little higher, over the back one.
 */
export const FOLDED_BACK_ARM: ArmPose = { bahu: -12, siku: -84 };
export const FOLDED_FRONT_ARM: ArmPose = { bahu: -12, siku: -92 };
/** The folded arms rise and fall softly with the breath (degrees, frames). */
const BREATH_SWAY_DEG = 1.5;
const BREATH_PERIOD_FRAMES = 40;

/** Sulky posture: drooping shoulders, the head bowed and tilted, looking down and away. */
export const SULK_LOOK = {
  shoulderDropPx: 5,
  headDuckPx: 6,
  headTiltDeg: -5,
  /** Face lihatX/lihatY (-1..1): a pouting look down and to the side, away from the goal's centre. */
  gazeX: -0.6,
  gazeY: 0.6,
} as const;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Both arm poses: folding across the chest, then held there, breathing softly. */
export function foldedArms(elapsed: number, f: number): { kiri: ArmPose; kanan: ArmPose } {
  const fold = smooth(clamp01(elapsed / ARMS_FOLD_FRAMES));
  const sway = Math.sin(f / BREATH_PERIOD_FRAMES) * BREATH_SWAY_DEG;
  const breathe = (pose: ArmPose): ArmPose => ({ bahu: pose.bahu + sway, siku: pose.siku });
  return {
    kiri: breathe(mixPose(REST_ARM, FOLDED_BACK_ARM, fold)),
    kanan: breathe(mixPose(REST_ARM, FOLDED_FRONT_ARM, fold)),
  };
}

/** Lift (0..1) of the foot during one stamp, given the frames since that stamp started. */
function oneStampLift(sinceStart: number): number {
  if (sinceStart <= 0) return 0;
  if (sinceStart < STAMP_LIFT_FRAMES) return smooth(sinceStart / STAMP_LIFT_FRAMES);
  const down = (sinceStart - STAMP_LIFT_FRAMES) / STAMP_DROP_FRAMES;
  if (down >= 1) return 0;
  // easing in: the foot gathers speed as it comes down, the stamp itself
  return 1 - down * down;
}

/** How high the stamping foot is lifted (rig px). */
export function stampLiftPx(elapsed: number): number {
  const lift = Math.max(...STAMP_START_FRAMES.map((start) => oneStampLift(elapsed - start)));
  return lift * STAMP_LIFT_PX;
}

/** Progress (0..1) of the dust puff after the latest landing, or null when no puff is showing. */
export function stampPuff(elapsed: number): number | null {
  for (const start of STAMP_START_FRAMES) {
    const sinceLanding = elapsed - (start + STAMP_LIFT_FRAMES + STAMP_DROP_FRAMES);
    if (sinceLanding >= 0 && sinceLanding < PUFF_FRAMES) return sinceLanding / PUFF_FRAMES;
  }
  return null;
}
