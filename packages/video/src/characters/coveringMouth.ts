// Covering the mouth while yawning (action 'covering-mouth-with-hand'): the right palm rises slowly and rests
// softly in front of the mouth, the eyes half closing as in a yawn, then the hand comes down again and the head
// gives two gentle nods. Done by Mother (seated, showing Mamas how) and by Mamas (trying it). Pure functions of
// the frames since the action started, in each character's rig, unit-tested.
import type { Point } from './interactions';
import { mixPose, type ArmPose } from './motion';
import { reachPose } from './towelMotion';

/** Where the front (right) arm hangs from and how it reaches the mouth, in one character's 240×400 rig. */
export interface CoverRig {
  /** Right shoulder (the arm is drawn mirrored, in front of the head). */
  shoulder: Point;
  upperArm: number;
  /** Forearm plus the offset of the palm's centre beyond the wrist, so the palm itself covers the mouth. */
  forearmToPalm: number;
  /** The mouth with the head upright (head drawing transform applied). */
  mouth: Point;
  /** The right arm before and after covering the mouth. */
  rest: ArmPose;
  /** The left arm stays still the whole time. */
  otherArm: ArmPose;
  /** How far the head dips in one nod (rig px). */
  nodDepthPx: number;
}

/** Mother seated (see Mother.tsx: shoulder 166/196, arm 66 + 58, palm 8 past the wrist, mouth under the scaled head). */
export const MOTHER_COVER_RIG: CoverRig = {
  shoulder: { x: 166, y: 196 },
  upperArm: 66,
  forearmToPalm: 58 + 8,
  mouth: { x: 120, y: 137 },
  rest: { bahu: -4, siku: -72 },
  otherArm: { bahu: -4, siku: -72 },
  nodDepthPx: 6,
};

/** Mamas standing (see Mamas.tsx: shoulder 164/216, arm 50 + 44, palm 7 past the wrist, mouth under the scaled head). */
export const CHILD_COVER_RIG: CoverRig = {
  shoulder: { x: 164, y: 216 },
  upperArm: 50,
  forearmToPalm: 44 + 7,
  mouth: { x: 120, y: 170 },
  rest: { bahu: 7, siku: 6 },
  otherArm: { bahu: 8, siku: 10 },
  nodDepthPx: 5,
};

/** Timeline (frames since the action started): a short pause, the slow raise, the hold, lowering, the nods. */
export const COVER_START_FRAMES = 12;
export const COVER_RAISE_FRAMES = 30;
export const COVER_HOLD_FRAMES = 54;
export const COVER_LOWER_FRAMES = 30;
export const NOD_FRAMES = 30;
export const NOD_COUNT = 2;
/** The eyes half close behind the hand, as in a yawn (eyelid 0 = open, 1 = shut). */
export const YAWN_EYELID = 0.55;

const HOLD_STARTS = COVER_START_FRAMES + COVER_RAISE_FRAMES;
const LOWER_STARTS = HOLD_STARTS + COVER_HOLD_FRAMES;
export const NODS_START = LOWER_STARTS + COVER_LOWER_FRAMES;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);

/** How far the palm is over the mouth: 0 (resting) .. 1 (covering), rising and falling smoothly. */
export function coverAmount(elapsed: number): number {
  const raised = smoothstep(clamp01((elapsed - COVER_START_FRAMES) / COVER_RAISE_FRAMES));
  const lowered = smoothstep(clamp01((elapsed - LOWER_STARTS) / COVER_LOWER_FRAMES));
  return raised * (1 - lowered);
}

/** The right arm with its palm centred on the mouth. */
export function palmOnMouthPose(rig: CoverRig): ArmPose {
  // the right arm is drawn mirrored: mirror the target around the shoulder to use the unmirrored convention
  const mirrored = { x: 2 * rig.shoulder.x - rig.mouth.x, y: rig.mouth.y };
  return reachPose(rig.shoulder, mirrored, rig.upperArm, rig.forearmToPalm);
}

/** Both arms: the right palm goes to the mouth and back, the left arm stays still. */
export function coverMouthArms(elapsed: number, rig: CoverRig): { kiri: ArmPose; kanan: ArmPose } {
  return { kiri: rig.otherArm, kanan: mixPose(rig.rest, palmOnMouthPose(rig), coverAmount(elapsed)) };
}

/** Eyelid while yawning behind the hand (0 = open). */
export function yawnEyelid(elapsed: number): number {
  return coverAmount(elapsed) * YAWN_EYELID;
}

/** How far the head dips now: two soft nods once the hand is down, otherwise still (rig px). */
export function nodDropPx(elapsed: number, rig: CoverRig): number {
  const nodding = elapsed - NODS_START;
  if (nodding <= 0 || nodding >= NOD_FRAMES * NOD_COUNT) return 0;
  return ((1 - Math.cos((nodding / NOD_FRAMES) * 2 * Math.PI)) / 2) * rig.nodDepthPx;
}
