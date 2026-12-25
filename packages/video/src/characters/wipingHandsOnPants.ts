// Motion of Mamas wiping his muddy hands on his trousers (action 'wiping-hands-on-pants'): he stoops a little, lays
// both palms on the tops of his thighs and rubs them up and down, the hands taking turns, while brown smudges of soil
// spread on the trousers and fade from the palms; then he straightens up, turns his eyes to the way home (screen
// left) and runs off there with the same small, soft steps as Ali running home. Pure functions of `elapsed` (frames
// since the action started) in the standing child's rig (240×400, feet at y 392).
import type { Action } from '@kantor/shared/types';
import { lerp, mixPose, type ArmPose } from './motion';
import { RUN_START as SLIP_RUN_START, RUN_STRIDE_DEG, runHome, type RunHome } from './slippingPaper';
import { reachRightArm } from './stackingBlocks';

/** Timeline (frames at 30 fps): palms to the thighs (0.6 s), four slow rubs (3.2 s), hands back (0.6 s). */
export const REACH_END = 18;
export const WIPE_STROKES = 4;
export const STROKE_FRAMES = 24;
export const WIPE_END = REACH_END + WIPE_STROKES * STROKE_FRAMES;
export const RELEASE_END = WIPE_END + 18;
/** Then the eyes turn to the way home (0.5 s), a short breath, and he runs (2 s, the run of Ali going home). */
export const TURN_END = RELEASE_END + 16;
export const RUN_START = TURN_END + 4;

/** The right shoulder in the rig; the left mirrors it (rig px). */
const SHOULDER = { x: 164, y: 216 } as const;
/** Where the palm rests on the thigh, from the shoulder: a little inwards, as low as the arm reaches (rig px). */
export const PALM_INWARD_PX = 16;
export const PALM_DOWN_PX = 90;
/** Each rub moves the palm this far up and down around the resting place (rig px). */
export const STROKE_PX = 5;
/** Stooping to wipe, the shoulders sink and the head bows a little (rig px). */
export const SLOUCH_PX = 12;
const HEAD_BOW_PX = 5;
/** Eyes on the hands while wiping (Face gaze, down), then towards home (screen left). */
const HANDS_GAZE_Y = 0.9;
const HOME_GAZE_X = -1;

/** The arms hang relaxed, and bend into a soft swing while running (degrees). */
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
const RUN_ARM: ArmPose = { bahu: 14, siku: -40 };
const RUN_ARM_SWING_DEG = 18;
/** The arms bend into the running swing over this many frames, never with a jerk. */
const RUN_ARM_EASE_FRAMES = 12;

/** Soil left on the palms once wiped: most of it is now on the trousers. */
const PALM_DIRT_LEFT = 0.3;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
/** Progress (0..1) of the time between two frames. */
const progress = (frames: number, start: number, end: number) => clamp01((frames - start) / (end - start));
/** Frames since the start (never negative). */
const framesOf = (elapsed: number) => Math.max(0, elapsed);

/** Up-and-down offset of the rubbing palm (rig px): zero at the start and end of the rubbing, the hands take turns. */
export function strokeOffsetPx(elapsed: number, side: 1 | -1): number {
  const frames = framesOf(elapsed);
  if (frames < REACH_END || frames > WIPE_END) return 0;
  return side * STROKE_PX * Math.sin(((frames - REACH_END) / STROKE_FRAMES) * 2 * Math.PI);
}

/** The arm pose with the palm on the thigh, rubbing (the same numbers serve the mirrored left arm). */
const palmOnThigh = (elapsed: number, side: 1 | -1): ArmPose =>
  reachRightArm({ x: SHOULDER.x - PALM_INWARD_PX, y: SHOULDER.y + PALM_DOWN_PX + strokeOffsetPx(elapsed, side) });

/** How far he is stooped over his hands: 0 upright, 1 stooped while rubbing. */
export function stoopShare(elapsed: number): number {
  const frames = framesOf(elapsed);
  if (frames < WIPE_END) return smooth(progress(frames, 0, REACH_END));
  return 1 - smooth(progress(frames, WIPE_END, RELEASE_END));
}

/** Sine of the running step (−1..1), read back from the shared run's leg swing. */
const runStep = (elapsed: number) => runOff(elapsed).strideDeg / RUN_STRIDE_DEG;

/** One arm: to the thigh, rubbing, back to hang, then swinging softly while running (the hands swing opposite). */
function wipingArm(elapsed: number, side: 1 | -1): ArmPose {
  const frames = framesOf(elapsed);
  if (frames < REACH_END) return mixPose(REST_ARM, palmOnThigh(REACH_END, side), smooth(progress(frames, 0, REACH_END)));
  if (frames < WIPE_END) return palmOnThigh(frames, side);
  if (frames < RUN_START) return mixPose(palmOnThigh(WIPE_END, side), REST_ARM, smooth(progress(frames, WIPE_END, RELEASE_END)));
  const runShare = smooth(progress(frames, RUN_START, RUN_START + RUN_ARM_EASE_FRAMES));
  const bent = mixPose(REST_ARM, RUN_ARM, runShare);
  return { bahu: bent.bahu + side * runStep(frames) * RUN_ARM_SWING_DEG * runShare, siku: bent.siku };
}

/** Both arms of the wiping and the run home. */
export function wipingArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  return { kiri: wipingArm(elapsed, -1), kanan: wipingArm(elapsed, 1) };
}

/** How much soil has been wiped onto the trousers (0 clean .. 1 fully smudged); it stays there afterwards. */
export const pantsStain = (elapsed: number) => smooth(progress(framesOf(elapsed), REACH_END, WIPE_END));

/** How much soil is still on the palms (1 muddy .. PALM_DIRT_LEFT once wiped). */
export const palmDirt = (elapsed: number) => lerp(1, PALM_DIRT_LEFT, pantsStain(elapsed));

/** Running home: the same gentle run as Ali's, starting after the wiping; still before that. */
export const runOff = (elapsed: number): RunHome => runHome(framesOf(elapsed) - RUN_START + SLIP_RUN_START);

/** The body's transform: running off home with little hops (nothing while wiping). */
export function wipeBodyTransform(elapsed: number): string {
  const run = runOff(elapsed);
  return `translate(${run.offsetPx} ${-run.hopPx})`;
}

export interface WipeLook {
  gazeX: number;
  gazeY: number;
  /** head lowered (rig px, positive = down) */
  headDropPx: number;
  /** shoulders sunk while stooping (rig px, positive = down) */
  shoulderDropPx: number;
}

/** Eyes on the rubbing hands, the head and shoulders bowed; upright again, the eyes turn to the way home. */
export function wipeLook(elapsed: number): WipeLook {
  const stoop = stoopShare(elapsed);
  const turnHome = smooth(progress(framesOf(elapsed), RELEASE_END, TURN_END));
  return {
    gazeX: lerp(0, HOME_GAZE_X, turnHome),
    gazeY: HANDS_GAZE_Y * stoop,
    headDropPx: HEAD_BOW_PX * stoop,
    shoulderDropPx: SLOUCH_PX * stoop,
  };
}

/** The run home of a child who runs off at the end of an action (its shadow goes along), or null. */
export function runningOffHome(action: Action | undefined, elapsed: number): RunHome | null {
  if (action === 'slipping-paper-under-door') return runHome(elapsed);
  if (action === 'wiping-hands-on-pants') return runOff(elapsed);
  return null;
}
