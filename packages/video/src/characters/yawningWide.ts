// A sleepy child yawning wide (action 'yawning-wide'): sitting on the bed, he slowly stretches both arms up into
// a V, the shoulders lifting and the head tipping back a little while the mouth opens wide and the eyes squeeze
// shut; then the arms come slowly down onto the knees, the shoulders sink and he stays drowsy, the eyes half
// closed and the head swaying softly. The mouth is not covered (he does not know the manners yet). Pure functions
// of the frames since the action started, unit-tested.
import { mixPose, type ArmPose, type Mouth } from './motion';

/** Timeline (frames since the action started): a short pause, the slow stretch, the yawn held, the slow drop. */
export const YAWN_START_FRAMES = 12;
export const YAWN_RAISE_FRAMES = 36;
export const YAWN_HOLD_FRAMES = 54;
export const YAWN_LOWER_FRAMES = 48;
const HOLD_STARTS = YAWN_START_FRAMES + YAWN_RAISE_FRAMES;
const LOWER_STARTS = HOLD_STARTS + YAWN_HOLD_FRAMES;
export const YAWN_END_FRAME = LOWER_STARTS + YAWN_LOWER_FRAMES;

/** Both arms stretched up and out in a V, the hands clear of the big head (degrees). */
export const STRETCH_ARM: ArmPose = { bahu: 148, siku: 8 };
/** Sitting, the hands rest on the knees (degrees). */
export const KNEE_REST_ARM: ArmPose = { bahu: 4, siku: -60 };
/** The stretched arms tremble only a hair while the yawn is held (degrees, frames per radian). */
const STRETCH_SWAY_DEG = 2;
const STRETCH_SWAY_PERIOD_FRAMES = 14;

/** Shoulders rise with the stretch (rig px), then sink a little lower than before, sleepy (rig px). */
export const YAWN_SHOULDER_LIFT_PX = 9;
export const DROWSY_SHOULDER_DROP_PX = 3;
/** The head tips back a little and the chin lifts during the yawn (degrees, rig px). */
const YAWN_HEAD_TILT_DEG = -5;
export const YAWN_HEAD_LIFT_PX = 7;
/** Afterwards the drowsy head hangs a little and sways softly (rig px, degrees, frames per radian). */
const DROWSY_HEAD_DROP_PX = 4;
const DROWSY_SWAY_DEG = 2.5;
const DROWSY_SWAY_PERIOD_FRAMES = 30;
/** Eyelids (0 = open, 1 = shut): squeezed shut while yawning, half closed and drowsy afterwards. */
export const YAWN_EYELID = 0.95;
export const DROWSY_EYELID = 0.5;
/** Widest yawn on the Face mouth scale (0 = closed; above 1 is wider than speech). */
export const YAWN_MOUTH_OPEN = 1.4;
/** Looking up while the head tips back (Face lihatY, -1..1). */
const YAWN_GAZE_UP = -0.6;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);

/** How far into the stretch and yawn: 0 (resting) .. 1 (fully stretched, mouth wide), rising and falling smoothly. */
export function yawnAmount(elapsed: number): number {
  const raised = smoothstep(clamp01((elapsed - YAWN_START_FRAMES) / YAWN_RAISE_FRAMES));
  return raised * (1 - drowsiness(elapsed));
}

/** How sleepy he has become after the yawn: 0 before the arms come down .. 1 once they rest on the knees. */
export function drowsiness(elapsed: number): number {
  return smoothstep(clamp01((elapsed - LOWER_STARTS) / YAWN_LOWER_FRAMES));
}

/** Both arms: from the knees up into the V stretch and slowly back onto the knees. */
export function yawnArms(elapsed: number, f: number): { kiri: ArmPose; kanan: ArmPose } {
  const amount = yawnAmount(elapsed);
  const sway = Math.sin(f / STRETCH_SWAY_PERIOD_FRAMES) * STRETCH_SWAY_DEG * amount;
  const arm = mixPose(KNEE_REST_ARM, { bahu: STRETCH_ARM.bahu + sway, siku: STRETCH_ARM.siku }, amount);
  return { kiri: arm, kanan: arm };
}

/** How high both shoulders are lifted (rig px; negative = sunk lower than at rest). */
export function yawnShoulderLiftPx(elapsed: number): number {
  return yawnAmount(elapsed) * YAWN_SHOULDER_LIFT_PX - drowsiness(elapsed) * DROWSY_SHOULDER_DROP_PX;
}

export interface YawnHead {
  /** Added to the head tilt (degrees). */
  tiltDeg: number;
  /** Added to the head's downward offset (rig px; negative = up). */
  dropPx: number;
  gazeY: number;
  eyelid: number;
}

/** Head, gaze and eyes: tipped back with the eyes shut while yawning, then hanging drowsily. */
export function yawnHead(elapsed: number, f: number): YawnHead {
  const amount = yawnAmount(elapsed);
  const sleepy = drowsiness(elapsed);
  return {
    tiltDeg: amount * YAWN_HEAD_TILT_DEG + sleepy * Math.sin(f / DROWSY_SWAY_PERIOD_FRAMES) * DROWSY_SWAY_DEG,
    dropPx: sleepy * DROWSY_HEAD_DROP_PX - amount * YAWN_HEAD_LIFT_PX,
    gazeY: amount * YAWN_GAZE_UP,
    eyelid: Math.max(amount * YAWN_EYELID, sleepy * DROWSY_EYELID),
  };
}

/** The mouth opened wide by the yawn (never closing it further than the speech already opens it). */
export function yawnMouth(mouth: Mouth, elapsed: number): Mouth {
  const open = yawnAmount(elapsed) * YAWN_MOUTH_OPEN;
  return open > mouth.buka ? { buka: open, bulat: 0 } : mouth;
}
