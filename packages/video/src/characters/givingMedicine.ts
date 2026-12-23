// Mother giving the child medicine with a spoon (action 'giving-medicine-spoon'): she sits on the edge of a bed with
// the child standing at her right, lifts a small syrup bottle (left hand) over a little spoon (right hand), slowly
// tilts the bottle and pours until the spoon is full, sets the bottle down on her lap, then gently holds the spoon
// out in front of the child's mouth. Pure functions of the frames since the action started, in Mother's seated rig
// (inside her seat drop), unit-tested.
import type { Point } from './interactions';
import { mixPose, type ArmPose } from './motion';
import { MOTHER_FOREARM, MOTHER_RIG_HEIGHT, MOTHER_UPPER_ARM, reachPose } from './towelMotion';

/** The child stands this far to the right of Mother's centre, in Mother's rig units (240×400 rig). */
export const MEDICINE_CHILD_OFFSET_RIG = 150;
/** Mother sits on the bed: her upper body is drawn this much lower (rig units). */
export const SEATED_DROP_RIG = 60;
/** Mother's head leans this far (degrees) towards the child she gives the medicine to. */
export const MEDICINE_LEAN_DEG = 5;

/** Mother's shoulders in her rig (see Mother.tsx); the right arm is drawn mirrored. */
export const LEFT_SHOULDER: Point = { x: 74, y: 196 };
export const RIGHT_SHOULDER: Point = { x: 166, y: 196 };

/** The child's mouth in the child's rig, and the child's size relative to Mother (0.82 / 1.22). */
const CHILD_MOUTH: Point = { x: 120, y: 170 };
const CHILD_TO_MOTHER_SCALE = 0.82 / 1.22;
const RIG_CENTRE_X = 120;

/** The spoon's bowl sits this far right of (and above) the hand holding its handle (rig units). */
export const SPOON_BOWL_OFFSET: Point = { x: 24, y: -3 };

/** Where the hands are while pouring, in front of her chest: bottle above, spoon below (rig units). */
export const POUR_BOTTLE_HAND: Point = { x: 150, y: 210 };
export const POUR_SPOON_HAND: Point = { x: 146, y: 240 };
/** Both hands resting on her lap before and after. */
export const LAP_POSE: ArmPose = { bahu: 10, siku: -34 };

/** Timeline (frames since the action started, 30 fps): lift, tilt, pour, tilt back, offer the spoon. */
export const LIFT_FRAMES = 24;
const TILT_START = LIFT_FRAMES;
const TILT_FRAMES = 20;
export const POUR_START = TILT_START + TILT_FRAMES;
export const POUR_FRAMES = 40;
const UNTILT_START = POUR_START + POUR_FRAMES;
const UNTILT_FRAMES = 20;
export const OFFER_START = UNTILT_START + UNTILT_FRAMES;
export const OFFER_FRAMES = 40;
/** The syrup stream fades in and out over this many frames, so it never pops. */
const STREAM_FADE_FRAMES = 6;

/** How far the bottle tips over the spoon while pouring (degrees, clockwise towards the child). */
export const POUR_TILT_DEG = 110;
/** Once offered, the spoon bobs very softly in front of the mouth (rig units, frames). */
export const OFFER_BOB_RIG = 2;
const OFFER_BOB_PERIOD_FRAMES = 90;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);
/** Progress 0..1 of a step that starts at `start` and takes `length` frames, eased. */
const phase = (elapsed: number, start: number, length: number): number => smoothstep(clamp01((elapsed - start) / length));
const mixPoint = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** The child's mouth in Mother's seated rig (the child stands on the same floor at her right). */
export function childMouth(): Point {
  return {
    x: RIG_CENTRE_X + MEDICINE_CHILD_OFFSET_RIG + (CHILD_MOUTH.x - RIG_CENTRE_X) * CHILD_TO_MOTHER_SCALE,
    y: MOTHER_RIG_HEIGHT - (MOTHER_RIG_HEIGHT - CHILD_MOUTH.y) * CHILD_TO_MOTHER_SCALE - SEATED_DROP_RIG,
  };
}

/** How far the bottle is tipped over the spoon, in degrees: up, tipped while pouring, then upright again. */
export function bottleTilt(elapsed: number): number {
  return POUR_TILT_DEG * (phase(elapsed, TILT_START, TILT_FRAMES) - phase(elapsed, UNTILT_START, UNTILT_FRAMES));
}

/** How visible the thin stream of syrup is, 0 (none) .. 1 (flowing). */
export function syrupStream(elapsed: number): number {
  return phase(elapsed, POUR_START, STREAM_FADE_FRAMES) * (1 - phase(elapsed, UNTILT_START - STREAM_FADE_FRAMES, STREAM_FADE_FRAMES));
}

/** How full the spoon is, 0 (empty) .. 1 (full of syrup). */
export function spoonFill(elapsed: number): number {
  return phase(elapsed, POUR_START, POUR_FRAMES);
}

/** How far the spoon has been brought to the child's mouth, 0 (in front of her chest) .. 1 (at the mouth). */
export function offerReach(elapsed: number): number {
  return phase(elapsed, OFFER_START, OFFER_FRAMES);
}

/** Where the hand holding the spoon is: in front of her chest while pouring, then just before the child's mouth. */
export function spoonHand(elapsed: number): Point {
  const mouth = childMouth();
  const atMouth = { x: mouth.x - SPOON_BOWL_OFFSET.x, y: mouth.y - SPOON_BOWL_OFFSET.y };
  const reach = offerReach(elapsed);
  const bob = Math.sin((Math.max(0, elapsed - OFFER_START) / OFFER_BOB_PERIOD_FRAMES) * 2 * Math.PI) * OFFER_BOB_RIG * reach;
  const hand = mixPoint(POUR_SPOON_HAND, atMouth, reach);
  return { x: hand.x, y: hand.y + bob };
}

/** Right (mirrored) arm holding the spoon, lifted off her lap at the start. */
function spoonArm(elapsed: number): ArmPose {
  const hand = spoonHand(elapsed);
  // the right arm is drawn mirrored: mirror the hand around the shoulder to use the unmirrored convention
  const mirrored = { x: 2 * RIGHT_SHOULDER.x - hand.x, y: hand.y };
  return mixPose(LAP_POSE, reachPose(RIGHT_SHOULDER, mirrored, MOTHER_UPPER_ARM, MOTHER_FOREARM), phase(elapsed, 0, LIFT_FRAMES));
}

/** Left arm holding the bottle over the spoon, then back down on her lap while she offers the spoon. */
function bottleArm(elapsed: number): ArmPose {
  const raised = phase(elapsed, 0, LIFT_FRAMES) * (1 - offerReach(elapsed));
  return mixPose(LAP_POSE, reachPose(LEFT_SHOULDER, POUR_BOTTLE_HAND, MOTHER_UPPER_ARM, MOTHER_FOREARM), raised);
}

/** Both arms: the left one pours from the bottle, the right one holds the spoon and offers it. */
export function medicineArms(elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  return { kiri: bottleArm(elapsed), kanan: spoonArm(elapsed) };
}
