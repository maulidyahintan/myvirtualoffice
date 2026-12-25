// Mother washing Mamas's toothbrush (action 'washing-toothbrush'): she stands at a small sink, holds the blue
// toothbrush (right hand) under the running tap and slowly rubs its bristles clean with the fingers of her left hand,
// the tap stops, she lifts the brush, gives it one soft shake, then holds it out upright to the child standing at her
// right. Runs once, then the last pose is held. Pure functions of the frames since the action started, in Mother's
// standing rig, unit-tested.
import type { Point } from './interactions';
import { mixPose, type ArmPose } from './motion';
import { MOTHER_FOREARM, MOTHER_RIG_HEIGHT, MOTHER_UPPER_ARM, reachPose } from './towelMotion';
import { LEFT_SHOULDER, RIGHT_SHOULDER } from './givingMedicine';

/** The child stands this far to the right of Mother's centre, in Mother's rig units (240×400 rig). */
export const TOOTHBRUSH_CHILD_OFFSET_RIG = 140;

/** Where the child takes the brush in the child's rig (in front of his chest), and his size relative to Mother. */
const CHILD_HAND: Point = { x: 86, y: 240 };
const CHILD_TO_MOTHER_SCALE = 0.82 / 1.22;
const RIG_CENTRE_X = 120;

/** The water falls from the tap at this x, onto the brush head (Mother's rig units). */
export const TAP_WATER_X = 114;
/** The brush head sits this far left of (and above) the hand holding the handle (rig units). */
export const BRUSH_HEAD_OFFSET: Point = { x: -28, y: -3 };
/** The right hand holds the brush with its head under the stream; then lifts it out over the basin (rig units). */
export const RINSE_HAND: Point = { x: TAP_WATER_X - BRUSH_HEAD_OFFSET.x, y: 268 };
export const LIFTED_HAND: Point = { x: 150, y: 236 };
/** The left fingertips rest on the bristles and slide slowly back and forth along them (rig units). */
export const RUBBING_FINGERS: Point = { x: TAP_WATER_X, y: 262 };
export const RUB_STROKE_RIG = 6;
const RUB_PERIOD_FRAMES = 32;

/** Both hands folded softly in front before and the left one again after rubbing. */
export const FOLDED_POSE: ArmPose = { bahu: -12, siku: -42 };

/** Timeline (frames since the action started, 30 fps). */
export const REACH_FRAMES = 20;
export const RUB_START = REACH_FRAMES;
export const RUB_FRAMES = 120;
export const RUB_END = RUB_START + RUB_FRAMES;
/** The left hand lets go of the brush and folds back over this many frames. */
const RELEASE_FRAMES = 18;
/** The tap opens and closes softly over this many frames. */
export const TAP_FADE_FRAMES = 12;
export const LIFT_START = RUB_END + TAP_FADE_FRAMES;
const LIFT_FRAMES = 18;
export const FLICK_START = LIFT_START + LIFT_FRAMES + 4;
export const FLICK_FRAMES = 18;
export const GIVE_START = FLICK_START + FLICK_FRAMES + 8;
export const GIVE_FRAMES = 36;
export const GIVEN = GIVE_START + GIVE_FRAMES;

/** The single shake: the hand dips a little and the brush head tips down, then both come back (rig units, degrees). */
export const FLICK_DROP_RIG = 9;
const FLICK_TILT_DEG = -20;
/** Held out to the child the brush stands upright, its head up and bristles towards him (degrees). */
export const GIVE_UPRIGHT_DEG = 90;
/** Once held out, the brush bobs very softly (rig units, frames). */
export const GIVE_BOB_RIG = 1.5;
const GIVE_BOB_PERIOD_FRAMES = 90;

/** Leftover toothpaste is rubbed off during most of the rubbing (fraction of the rubbing time). */
const CLEANING_SHARE = 0.8;
/** The clean sparkle fades in near the end of the rubbing and out as the brush is held out (frames). */
const SPARKLE_LEAD_FRAMES = 10;
const SPARKLE_FADE_FRAMES = 16;
/** Water drops shaken off the bristles: how many, when each leaves, how long it falls and how far (frames, px). */
export const DROP_COUNT = 3;
const DROP_STAGGER_FRAMES = 3;
const DROP_LIFE_FRAMES = 18;
const DROP_FALL_PX = 22;
const DROP_SPREAD_PX = 6;
/** While rinsing she looks down at the brush (0 = ahead .. 1 = down). */
const LOOK_DOWN_FRAMES = 14;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);
/** Progress 0..1 of a step that starts at `start` and takes `length` frames, eased. */
const phase = (elapsed: number, start: number, length: number): number => smoothstep(clamp01((elapsed - start) / length));
const mixPoint = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
/** A soft out-and-back 0 → 1 → 0 over `length` frames, smooth at both ends. */
const bump = (elapsed: number, start: number, length: number): number => {
  const t = clamp01((elapsed - start) / length);
  return (1 - Math.cos(t * 2 * Math.PI)) / 2;
};

/** Where the child takes the brush, in Mother's standing rig (the child stands on the same floor at her right). */
export function childHand(): Point {
  return {
    x: RIG_CENTRE_X + TOOTHBRUSH_CHILD_OFFSET_RIG + (CHILD_HAND.x - RIG_CENTRE_X) * CHILD_TO_MOTHER_SCALE,
    y: MOTHER_RIG_HEIGHT - (MOTHER_RIG_HEIGHT - CHILD_HAND.y) * CHILD_TO_MOTHER_SCALE,
  };
}

/** How strongly the tap runs (0..1): flowing while she rinses and rubs, then closed. */
export function tapFlow(elapsed: number): number {
  return phase(elapsed, 0, TAP_FADE_FRAMES) * (1 - phase(elapsed, RUB_END, TAP_FADE_FRAMES));
}

/** How much leftover toothpaste is still on the bristles (1 = dirty .. 0 = clean). */
export function pasteLeft(elapsed: number): number {
  return 1 - phase(elapsed, RUB_START, RUB_FRAMES * CLEANING_SHARE);
}

/** How far the brush has been brought to the child (0 = over the sink .. 1 = held out to him). */
export function giveReach(elapsed: number): number {
  return phase(elapsed, GIVE_START, GIVE_FRAMES);
}

/** How much the one soft shake is under way (0 = still .. 1 = deepest point of the shake). */
export function flickAmount(elapsed: number): number {
  return bump(elapsed, FLICK_START, FLICK_FRAMES);
}

/** How far the brush is turned (degrees): level under the tap, tipped down in the shake, upright when held out. */
export function brushTiltDeg(elapsed: number): number {
  return FLICK_TILT_DEG * flickAmount(elapsed) + GIVE_UPRIGHT_DEG * giveReach(elapsed);
}

/** Opacity of the little clean sparkle on the bristles (0..1). */
export function cleanSparkle(elapsed: number): number {
  return phase(elapsed, RUB_END - SPARKLE_LEAD_FRAMES, SPARKLE_FADE_FRAMES) * (1 - phase(elapsed, GIVE_START, SPARKLE_FADE_FRAMES));
}

/** A water drop shaken off the bristles: how far it has fallen and drifted (px, brush coordinates) and its opacity. */
export function shakenDrop(elapsed: number, index: number): { fallPx: number; driftPx: number; opacity: number } {
  const start = FLICK_START + FLICK_FRAMES / 2 + index * DROP_STAGGER_FRAMES;
  const t = (elapsed - start) / DROP_LIFE_FRAMES;
  if (t < 0 || t > 1) return { fallPx: 0, driftPx: 0, opacity: 0 };
  return { fallPx: t * t * DROP_FALL_PX, driftPx: (index - 1) * DROP_SPREAD_PX * t, opacity: 1 - t };
}

/** How far she looks down at the brush (0 = ahead .. 1 = down at the sink), looking up again to hand it over. */
export function lookingDown(elapsed: number): number {
  return phase(elapsed, 0, LOOK_DOWN_FRAMES) * (1 - phase(elapsed, GIVE_START, LOOK_DOWN_FRAMES));
}

/** Where the right hand holding the brush is: under the tap, lifted, dipped in the shake, then out to the child. */
export function brushHand(elapsed: number): Point {
  const lifted = mixPoint(RINSE_HAND, LIFTED_HAND, phase(elapsed, LIFT_START, LIFT_FRAMES));
  const shaken = { x: lifted.x, y: lifted.y + FLICK_DROP_RIG * flickAmount(elapsed) };
  const reach = giveReach(elapsed);
  const bob = Math.sin((Math.max(0, elapsed - GIVEN) / GIVE_BOB_PERIOD_FRAMES) * 2 * Math.PI) * GIVE_BOB_RIG * reach;
  const hand = mixPoint(shaken, childHand(), reach);
  return { x: hand.x, y: hand.y + bob };
}

/** Where the left fingertips are, sliding slowly along the bristles under the water. */
export function rubbingFingers(elapsed: number): Point {
  const rubbing = Math.max(0, elapsed - RUB_START);
  return { x: RUBBING_FINGERS.x + Math.sin((rubbing / RUB_PERIOD_FRAMES) * 2 * Math.PI) * RUB_STROKE_RIG, y: RUBBING_FINGERS.y };
}

/** Right (mirrored) arm holding the brush, raised from the folded hands at the start. */
function brushArm(elapsed: number): ArmPose {
  const hand = brushHand(elapsed);
  // the right arm is drawn mirrored: mirror the hand around the shoulder to use the unmirrored convention
  const mirrored = { x: 2 * RIGHT_SHOULDER.x - hand.x, y: hand.y };
  return mixPose(FOLDED_POSE, reachPose(RIGHT_SHOULDER, mirrored, MOTHER_UPPER_ARM, MOTHER_FOREARM), phase(elapsed, 0, REACH_FRAMES));
}

/** Left arm rubbing the bristles while the water runs, then folded back in front. */
function rubbingArm(elapsed: number): ArmPose {
  const onBrush = phase(elapsed, 0, REACH_FRAMES) * (1 - phase(elapsed, RUB_END, RELEASE_FRAMES));
  return mixPose(FOLDED_POSE, reachPose(LEFT_SHOULDER, rubbingFingers(elapsed), MOTHER_UPPER_ARM, MOTHER_FOREARM), onBrush);
}

/** Both arms: the right one holds the brush and hands it over, the left one rubs the bristles clean. */
export function toothbrushArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  return { kiri: rubbingArm(elapsed), kanan: brushArm(elapsed) };
}
