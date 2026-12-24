// Motion of a child secretly wiping his hands with a napkin (action 'wiping-hands-with-napkin'): he sits on a dining
// chair, both hands hidden under the table rubbing a napkin between them, the head bowed over them. Now and then the
// hands slow down guiltily while he glances sideways towards Mother, and now and then he parts them to peek at the
// fingers: the brown soil stains are still there, so he sighs and rubs again. Loops for as long as the scene lasts.
// Pure functions of the frames since the action started, unit-tested.
import { lerp, type ArmPose } from './motion';
import { reachFrontArm, type Point } from './scratchingHead';
import { reachBackArm } from './wudhu';

/** One round (frames at 30 fps): rub 2.7 s, glance at Mother 1.5 s, rub 2 s, peek at the fingers 1.4 s. */
export const FIRST_RUB_FRAMES = 80;
export const GLANCE_FRAMES = 45;
export const SECOND_RUB_FRAMES = 60;
export const PEEK_FRAMES = 42;
export const GLANCE_START = FIRST_RUB_FRAMES;
export const PEEK_START = GLANCE_START + GLANCE_FRAMES + SECOND_RUB_FRAMES;
export const CYCLE_FRAMES = PEEK_START + PEEK_FRAMES;
/** Glancing and peeking ease in and out over this many frames, so nothing jerks. */
const EASE_FRAMES = 12;

/** Where the hands rub the napkin, in front of the tummy just under the table edge (rig px). */
const BACK_PALM_RUBBING: Point = { x: 110, y: 296 };
const FRONT_PALM_RUBBING: Point = { x: 130, y: 294 };
/** Peeking, the hands part a little and lift towards the eyes, still under the table (rig px). */
const BACK_PALM_PEEKING: Point = { x: 98, y: 288 };
const FRONT_PALM_PEEKING: Point = { x: 144, y: 286 };
/** The child's front shoulder (see Mamas.tsx). */
const FRONT_SHOULDER: Point = { x: 164, y: 216 };

/** The palms slide against each other in small soft circles (rig px; frames per radian, about 1 s per circle). */
const RUB_SIDEWAYS_PX = 5;
const RUB_UPDOWN_PX = 2;
const RUB_PERIOD_FRAMES = 5;
/** While glancing at Mother the rubbing slows to this share, guiltily. */
const GLANCE_RUB_SHARE = 0.25;

/** The head stays bowed over the hands under the table; peeking it ducks a little more, sighing (rig px). */
const BOWED_HEAD_DUCK_PX = 5;
const PEEK_SIGH_DUCK_PX = 3;
/** Glancing, the head turns a little towards Mother (degrees). */
const GLANCE_TILT_DEG = 5;
/** Gaze (Face lihatX/lihatY, -1..1): down at the hands, and sideways at Mother when glancing. */
const HANDS_GAZE: Point = { x: 0, y: 0.9 };
const GLANCE_GAZE_Y = 0.1;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smooth = (t: number): number => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
const blend = (a: Point, b: Point, t: number): Point => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });

/** Frames into the current round; without a known start he is rubbing. */
const inCycle = (elapsed: number): number => (Number.isFinite(elapsed) ? Math.max(0, elapsed) % CYCLE_FRAMES : 0);

/** 0 outside a window, easing up to 1 inside it and back down at its end. */
function windowWeight(frame: number, start: number, length: number): number {
  return smooth((frame - start) / EASE_FRAMES) * smooth((start + length - frame) / EASE_FRAMES);
}

/** How far he is glancing towards Mother (0..1). */
export function glanceAmount(elapsed: number): number {
  return windowWeight(inCycle(elapsed), GLANCE_START, GLANCE_FRAMES);
}

/** How far he has parted the hands to peek at the stained fingers (0..1). */
export function peekAmount(elapsed: number): number {
  return windowWeight(inCycle(elapsed), PEEK_START, PEEK_FRAMES);
}

/** How strongly the hands rub the napkin (0..1): fully, slowed while glancing, still while peeking. */
export function rubStrength(elapsed: number): number {
  const slowed = lerp(1, GLANCE_RUB_SHARE, glanceAmount(elapsed));
  return slowed * (1 - peekAmount(elapsed));
}

/** Where the back and front palms are (rig px): rubbing in small opposite circles, or parted to peek. */
export function palmTargets(elapsed: number): { back: Point; front: Point } {
  const frame = Math.max(0, Number.isFinite(elapsed) ? elapsed : 0);
  const peek = peekAmount(elapsed);
  const strength = rubStrength(elapsed);
  const sideways = Math.sin(frame / RUB_PERIOD_FRAMES) * RUB_SIDEWAYS_PX * strength;
  const updown = Math.cos(frame / RUB_PERIOD_FRAMES) * RUB_UPDOWN_PX * strength;
  const back = blend(BACK_PALM_RUBBING, BACK_PALM_PEEKING, peek);
  const front = blend(FRONT_PALM_RUBBING, FRONT_PALM_PEEKING, peek);
  return { back: { x: back.x + sideways, y: back.y + updown }, front: { x: front.x - sideways, y: front.y - updown } };
}

/** Both arms reaching down under the table to the rubbing hands. */
export function wipingArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const { back, front } = palmTargets(elapsed);
  return { kiri: reachBackArm(back), kanan: reachFrontArm(FRONT_SHOULDER, front) };
}

/** Turn of the napkin between the hands as it is rubbed (degrees). */
const NAPKIN_TWIST_DEG = 8;

/** The napkin twists back and forth with the rubbing (degrees). */
export function napkinTwist(elapsed: number): number {
  const frame = Math.max(0, Number.isFinite(elapsed) ? elapsed : 0);
  return Math.sin(frame / RUB_PERIOD_FRAMES) * NAPKIN_TWIST_DEG * rubStrength(elapsed);
}

export interface WipingLook {
  headTiltDeg: number;
  headDuckPx: number;
  gazeX: number;
  gazeY: number;
}

/** Which way Mother is (+1 right, -1 left), from where the child looks when not busy; right when unknown. */
const sideOf = (restingGazeX: number): number => (restingGazeX < 0 ? -1 : 1);

/**
 * Head and gaze: bowed over the hidden hands, turning a little and glancing sideways at Mother (`restingGazeX` is
 * where the child looks when not busy), ducking a little more with a sigh while peeking at the stains.
 */
export function wipingLook(elapsed: number, restingGazeX: number): WipingLook {
  const glance = glanceAmount(elapsed);
  const side = sideOf(restingGazeX);
  return {
    headTiltDeg: GLANCE_TILT_DEG * side * glance,
    headDuckPx: BOWED_HEAD_DUCK_PX + PEEK_SIGH_DUCK_PX * peekAmount(elapsed),
    gazeX: lerp(HANDS_GAZE.x, side, glance),
    gazeY: lerp(HANDS_GAZE.y, GLANCE_GAZE_Y, glance),
  };
}
