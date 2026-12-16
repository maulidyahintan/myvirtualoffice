// Shaking out a blanket (action 'shaking-blanket'): the character holds the top edge of a blanket with both
// hands in front of the body and flaps it up and down a few times; then one strong flap sends the blanket
// floating softly up, after which it slowly drifts back down, and the cycle starts again. Pure functions of
// the frames since the action started, in the character's 240×400 rig, unit-tested.
import type { Point } from './interactions';
import type { ArmPose } from './motion';
import { reachPose } from './towelMotion';

/** Where a character's shoulders are and how it holds the blanket (rig px). */
export interface BlanketRig {
  leftShoulder: Point;
  rightShoulder: Point;
  upperArmPx: number;
  forearmPx: number;
  /** Height of the hands holding the blanket edge while resting. */
  gripYPx: number;
  /** Horizontal distance from the body centre to each hand. */
  gripHalfWidthPx: number;
  /** How far the blanket hangs below the hands. */
  blanketLengthPx: number;
}

const RIG_CENTRE_X = 120;

/** Mamas (and Ali): shoulders and arm lengths of the child rig, the blanket hanging almost to the floor. */
export const CHILD_BLANKET_RIG: BlanketRig = {
  leftShoulder: { x: 76, y: 216 },
  rightShoulder: { x: 164, y: 216 },
  upperArmPx: 50,
  forearmPx: 44,
  gripYPx: 284,
  gripHalfWidthPx: 30,
  blanketLengthPx: 96,
};

/** Mother: longer arms, shoulders higher up. */
export const MOTHER_BLANKET_RIG: BlanketRig = {
  leftShoulder: { x: 74, y: 196 },
  rightShoulder: { x: 166, y: 196 },
  upperArmPx: 66,
  forearmPx: 58,
  gripYPx: 282,
  gripHalfWidthPx: 32,
  blanketLengthPx: 100,
};

/** One gentle flap up and down (frames), how many flaps before the strong one, and how high the hands go (px). */
export const FLAP_PERIOD_FRAMES = 24;
export const FLAP_COUNT = 3;
export const FLAP_LIFT_PX = 14;
const SHAKING_FRAMES = FLAP_PERIOD_FRAMES * FLAP_COUNT;

/** The strong flap: hands rise, the blanket floats up, holds a moment in the air and slowly falls (frames). */
export const FLING_RISE_FRAMES = 20;
export const FLING_LIFT_PX = 38;
const FLOAT_RISE_FRAMES = 30;
const FLOAT_HOLD_FRAMES = 14;
export const FLOAT_FALL_FRAMES = 60;
const HANDS_LOWER_FRAMES = 30;
/** One full cycle: the flaps plus the float, then it starts again. */
export const SHAKE_CYCLE_FRAMES = SHAKING_FRAMES + FLOAT_RISE_FRAMES + FLOAT_HOLD_FRAMES + FLOAT_FALL_FRAMES;

/** How much each small flap puffs the blanket up (0..1 of a full float). */
const FLAP_BILLOW = 0.22;
/** Ripples running along the hem (frames per ripple, px). */
const RIPPLE_PERIOD_FRAMES = 30;
export const RIPPLE_PX = 7;
/** At full float the hem rises this fraction of the blanket length above the hands. */
export const FLOAT_ABOVE_FRACTION = 0.4;
/** The sides puff outwards with air at full float, and the top edge sags between the hands (px). */
export const BILLOW_FLARE_PX = 34;
const TOP_SAG_PX = 8;
const HEM_WAVES = 4;

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);
/** 0 → 1 → 0 once over a period, starting and ending at rest. */
const softPulse = (t: number, period: number): number => (1 - Math.cos((t / period) * 2 * Math.PI)) / 2;

/** Frames into the current cycle (before the start the character holds the blanket still). */
const cycleFrame = (elapsed: number): number => Math.max(0, elapsed) % SHAKE_CYCLE_FRAMES;

/** How high the hands are lifted above the resting grip (px). */
export function handLift(elapsed: number): number {
  const t = cycleFrame(elapsed);
  if (t < SHAKING_FRAMES) return softPulse(t, FLAP_PERIOD_FRAMES) * FLAP_LIFT_PX;
  const fling = t - SHAKING_FRAMES;
  const rise = smoothstep(clamp01(fling / FLING_RISE_FRAMES));
  const lower = smoothstep(clamp01((fling - FLING_RISE_FRAMES) / HANDS_LOWER_FRAMES));
  return FLING_LIFT_PX * (rise - lower);
}

/** How far the blanket is puffed up: 0 (hanging) .. 1 (floating high in the air). */
export function billow(elapsed: number): number {
  const t = cycleFrame(elapsed);
  if (t < SHAKING_FRAMES) return softPulse(t, FLAP_PERIOD_FRAMES) * FLAP_BILLOW;
  const fling = t - SHAKING_FRAMES;
  const rise = smoothstep(clamp01(fling / FLOAT_RISE_FRAMES));
  const fall = smoothstep(clamp01((fling - FLOAT_RISE_FRAMES - FLOAT_HOLD_FRAMES) / FLOAT_FALL_FRAMES));
  return rise * (1 - fall);
}

/** Where the two hands hold the blanket edge. */
export function blanketHands(elapsed: number, rig: BlanketRig): { left: Point; right: Point } {
  const y = rig.gripYPx - handLift(elapsed);
  return { left: { x: RIG_CENTRE_X - rig.gripHalfWidthPx, y }, right: { x: RIG_CENTRE_X + rig.gripHalfWidthPx, y } };
}

/** Both arms reaching the hands that hold the blanket (the right arm is drawn mirrored). */
export function shakingBlanketArms(elapsed: number, rig: BlanketRig): { kiri: ArmPose; kanan: ArmPose } {
  const { left, right } = blanketHands(elapsed, rig);
  const mirroredRight = { x: 2 * rig.rightShoulder.x - right.x, y: right.y };
  return {
    kiri: reachPose(rig.leftShoulder, left, rig.upperArmPx, rig.forearmPx),
    kanan: reachPose(rig.rightShoulder, mirroredRight, rig.upperArmPx, rig.forearmPx),
  };
}

/** Height of the hem below the hands: the full length hanging, above the hands while floating (px). */
export function hemDrop(puff: number, rig: BlanketRig): number {
  return rig.blanketLengthPx * (1 - puff * (1 + FLOAT_ABOVE_FRACTION));
}

/** A wavy hem from right to left, the ripples running along it. */
function hemPath(rightX: number, leftX: number, hemY: number, ripple: number): string {
  const step = (rightX - leftX) / HEM_WAVES;
  return Array.from({ length: HEM_WAVES }, (_, i) => {
    const sign = i % 2 === 0 ? 1 : -1;
    const controlX = rightX - step * (i + 0.5);
    return `Q${controlX} ${hemY + sign * ripple} ${rightX - step * (i + 1)} ${hemY}`;
  }).join(' ');
}

/** SVG outline of the blanket held at its top corners, puffed up and rippling. */
export function blanketOutline(elapsed: number, rig: BlanketRig): string {
  const { left, right } = blanketHands(elapsed, rig);
  const puff = billow(elapsed);
  const flare = BILLOW_FLARE_PX * Math.sin(puff * Math.PI);
  const hemY = left.y + hemDrop(puff, rig);
  const midY = (left.y + hemY) / 2;
  const ripple = RIPPLE_PX * Math.sin((elapsed / RIPPLE_PERIOD_FRAMES) * 2 * Math.PI) * (FLAP_BILLOW + puff);
  const [hemLeft, hemRight] = [left.x - flare / 2, right.x + flare / 2];
  return [
    `M${left.x} ${left.y}`,
    `Q${RIG_CENTRE_X} ${left.y + TOP_SAG_PX * (1 - puff)} ${right.x} ${right.y}`,
    `Q${right.x + flare} ${midY} ${hemRight} ${hemY}`,
    hemPath(hemRight, hemLeft, hemY, ripple),
    `Q${left.x - flare} ${midY} ${left.x} ${left.y}`,
    'Z',
  ].join(' ');
}
