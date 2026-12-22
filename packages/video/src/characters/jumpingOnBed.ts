// A happy child jumping on the bed (action 'jumping-on-bed'): standing on the mattress, he spreads both arms wide
// towards the starry window, bends the knees softly three times while counting "1, 2, 3", then makes one small hop
// up and lands gently, the mattress bouncing slowly under him until it settles. The bed is drawn with him, in the
// child's rig coordinates. Pure functions of the frames since the action started.
import { mixPose, type ArmPose } from './motion';

/** The arms rise and spread wide until this frame (frames since the action started). */
export const SPREAD_END_FRAME = 24;
/** Counting starts once the arms are spread; each number gets one soft knee bend (frames, 0.8 s each). */
export const COUNT_START_FRAME = SPREAD_END_FRAME;
export const COUNT_BEAT_FRAMES = 24;
export const COUNT_TO = 3;
/** The small hop starts right after the last count (frames since the action started). */
export const JUMP_START_FRAME = COUNT_START_FRAME + COUNT_TO * COUNT_BEAT_FRAMES;
/** Time in the air (frames, about 0.7 s) and how high the feet rise above the mattress (rig px). */
export const JUMP_FRAMES = 22;
export const JUMP_HEIGHT_PX = 38;
/** The mattress lands the child here (frames since the action started). */
export const LANDING_FRAME = JUMP_START_FRAME + JUMP_FRAMES;

/** Standing on the mattress the feet are this much higher than the floor (rig px). */
export const BED_STAND_LIFT_PX = 56;
/** Where the feet touch the floor in the rig, the pivot of the knee bend (rig px). */
const FEET_Y = 392;
const BODY_CENTER_X = 120;

/** A knee bend squashes the body down over the feet by this share of its height; the last, deeper one winds up the hop. */
export const COUNT_SQUASH = 0.045;
export const WINDUP_SQUASH = 0.07;
/** The wound-up crouch springs open over the first frames of the hop. */
const LAUNCH_FRAMES = 6;
/** Each knee bend presses the mattress down a little (rig px at the deepest bend). */
const CROUCH_PRESS_PX = 4;

/** Landing: the mattress sinks, springs back and sinks again ever less (rig px, frames). */
export const LANDING_SINK_PX = 9;
const BOUNCE_HALF_PERIOD_FRAMES = 9;
const BOUNCE_DECAY_FRAMES = 16;
/** After this long the mattress lies still again (frames since landing). */
export const SETTLE_FRAMES = 60;

/** Arms: hanging, spread wide up towards the window, swung down in a bend, lifted high in the hop (degrees). */
const REST_ARM: ArmPose = { bahu: 7, siku: 6 };
export const SPREAD_ARM: ArmPose = { bahu: 112, siku: 12 };
const BEND_ARM: ArmPose = { bahu: 74, siku: 18 };
export const HOP_ARM: ArmPose = { bahu: 136, siku: 8 };
/** The spread arms sway a little, happily (degrees, frames per radian). */
const SPREAD_SWAY_DEG = 3;
const SPREAD_SWAY_PERIOD_FRAMES = 26;

/** Looking up at the starry window: eyes up and to the side, the chin lifted (Face lihatX/lihatY, degrees, rig px). */
const GAZE_SIDE = 0.6;
const GAZE_UP = -0.8;
const HEAD_TILT_DEG = 5;
const HEAD_LIFT_PX = 4;

/** A counted number fades in and out softly within its beat (frames). */
const NUMBER_FADE_FRAMES = 6;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smooth = (t: number): number => t * t * (3 - 2 * t);

/** How far the arms have spread (0..1, eased). */
export function spreadShare(elapsed: number): number {
  return smooth(clamp01(elapsed / SPREAD_END_FRAME));
}

/** Which count is being said (0-based) and how far into its beat (0..1), or null outside the counting. */
function countBeat(elapsed: number): { index: number; t: number } | null {
  const sinceStart = elapsed - COUNT_START_FRAME;
  if (sinceStart < 0 || elapsed >= JUMP_START_FRAME) return null;
  const index = Math.floor(sinceStart / COUNT_BEAT_FRAMES);
  return { index, t: (sinceStart - index * COUNT_BEAT_FRAMES) / COUNT_BEAT_FRAMES };
}

/** Squash of a counting bend: soft dips down and up, the last easing into the deeper wind-up crouch. */
function countingSquash(index: number, t: number): number {
  if (index < COUNT_TO - 1) return Math.sin(t * Math.PI) * COUNT_SQUASH;
  return smooth(t) * WINDUP_SQUASH;
}

/** Share of the hop done (0..1), or null when not in the air. */
function airShare(elapsed: number): number | null {
  const t = (elapsed - JUMP_START_FRAME) / JUMP_FRAMES;
  return t >= 0 && t < 1 ? t : null;
}

/** How much the body is squashed over the feet by the bending knees (share of its height, ≥ 0). */
export function kneeSquash(elapsed: number): number {
  const beat = countBeat(elapsed);
  if (beat) return countingSquash(beat.index, beat.t);
  const sinceJump = elapsed - JUMP_START_FRAME;
  if (sinceJump >= 0 && sinceJump < LAUNCH_FRAMES) return (1 - smooth(sinceJump / LAUNCH_FRAMES)) * WINDUP_SQUASH;
  return 0;
}

/** Height of the feet above the mattress during the hop (rig px, ≥ 0). */
export function hopHeight(elapsed: number): number {
  const t = airShare(elapsed);
  return t === null ? 0 : Math.sin(t * Math.PI) * JUMP_HEIGHT_PX;
}

/** The mattress after landing: sinks, springs back softly, settles (rig px, positive = pressed down). */
export function landingSink(elapsed: number): number {
  const t = elapsed - LANDING_FRAME;
  if (t < 0 || t >= SETTLE_FRAMES) return 0;
  return LANDING_SINK_PX * Math.exp(-t / BOUNCE_DECAY_FRAMES) * Math.sin((t * Math.PI) / BOUNCE_HALF_PERIOD_FRAMES);
}

/** How far the mattress top is pressed down under the feet (rig px; negative = springing up a little). */
export function mattressSink(elapsed: number): number {
  return landingSink(elapsed) + (kneeSquash(elapsed) / WINDUP_SQUASH) * CROUCH_PRESS_PX;
}

/** Height of the feet above the floor: standing on the mattress, plus the hop, minus the mattress give (rig px). */
export function feetLift(elapsed: number): number {
  return BED_STAND_LIFT_PX + hopHeight(elapsed) - mattressSink(elapsed);
}

/** SVG transform of the body: up on the mattress, hopping, and squashed over the feet when the knees bend. */
export function bedJumpTransform(elapsed: number): string {
  const scaleY = 1 - kneeSquash(elapsed);
  return `translate(0 ${-feetLift(elapsed)}) translate(${BODY_CENTER_X} ${FEET_Y}) scale(1 ${scaleY}) translate(${-BODY_CENTER_X} ${-FEET_Y})`;
}

/** Arms: spread wide towards the window, swung down a little with each bend, lifted high in the hop. */
export function bedJumpArms(elapsed: number, frame: number): { kiri: ArmPose; kanan: ArmPose } {
  const spread = mixPose(REST_ARM, SPREAD_ARM, spreadShare(elapsed));
  const bent = mixPose(spread, BEND_ARM, kneeSquash(elapsed) / WINDUP_SQUASH);
  const air = airShare(elapsed);
  const pose = mixPose(bent, HOP_ARM, air === null ? 0 : Math.sin(air * Math.PI));
  const sway = Math.sin(frame / SPREAD_SWAY_PERIOD_FRAMES) * SPREAD_SWAY_DEG * spreadShare(elapsed);
  return { kiri: { bahu: pose.bahu + sway, siku: pose.siku }, kanan: { bahu: pose.bahu - sway, siku: pose.siku } };
}

export interface BedJumpLook {
  gazeX: number;
  gazeY: number;
  headTiltDeg: number;
  headLiftPx: number;
}

/** Eyes and head: looking up happily at the starry window as the arms spread. */
export function bedJumpLook(elapsed: number): BedJumpLook {
  const t = spreadShare(elapsed);
  return { gazeX: GAZE_SIDE * t, gazeY: GAZE_UP * t, headTiltDeg: HEAD_TILT_DEG * t, headLiftPx: HEAD_LIFT_PX * t };
}

/** The number being counted with its opacity (fading softly in and out), or null when not counting. */
export function countedNumber(elapsed: number): { value: number; opacity: number } | null {
  const beat = countBeat(elapsed);
  if (!beat) return null;
  const frameInBeat = beat.t * COUNT_BEAT_FRAMES;
  const fadeIn = clamp01(frameInBeat / NUMBER_FADE_FRAMES);
  const fadeOut = clamp01((COUNT_BEAT_FRAMES - frameInBeat) / NUMBER_FADE_FRAMES);
  return { value: beat.index + 1, opacity: smooth(Math.min(fadeIn, fadeOut)) };
}
