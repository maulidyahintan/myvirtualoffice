// A child asleep in bed (action 'sleeping-in-bed'): lying on the right side with the head on the pillow at
// the left, tucked in up to the chest, breathing slowly. Pure geometry and motion, unit-tested.
import type { ArmPose } from './motion';

/** One slow, calm breath of a sleeping child: about 3.5 seconds at 30 fps. */
export const SLEEP_BREATH_PERIOD_FRAMES = 105;
/** How far the blanket over the chest rises with each breath (rig px). */
export const SLEEP_BREATH_LIFT_PX = 3;
/** Share of the breath the body itself rises (the blanket over the chest rises the most). */
const BODY_BREATH_SHARE = 0.5;

/**
 * The standing child is turned a quarter turn anticlockwise (head to the left, the child's right side down on
 * the mattress) and moved so the head rests on the pillow and the body lies along the bed (rig px, degrees).
 */
const LYING_ANGLE_DEG = -90;
const LYING_OFFSET = { x: -203, y: 427 } as const;

/** Pillow under the head, in the lying child's rig coordinates (rig px). */
export const SLEEP_PILLOW = { x: -92, y: 392, halfWidth: 96, halfHeight: 26 } as const;

/** Blanket edges (rig px): the hem at the chest, the top over chest and hips, over the legs, the feet end. */
const BLANKET = {
  hemX: 16,
  foldWidth: 24,
  chestTopY: 250,
  legsTopY: 280,
  hipX: 104,
  feetX: 214,
  bottomY: 402,
  cornerRadius: 18,
} as const;

/** Forearms folded softly in front of the chest, under the blanket; a very slight drift with the breath. */
const SLEEP_ARM_SHOULDER_DEG = 4;
const SLEEP_ARM_ELBOW_DEG = -80;
const SLEEP_ARM_DRIFT_DEG = 1.5;

/** How far into the current breath the child is: 0 (breathed out) .. 1 (breathed in), smooth both ways. */
export function sleepBreath(frame: number): number {
  return (1 - Math.cos((frame / SLEEP_BREATH_PERIOD_FRAMES) * 2 * Math.PI)) / 2;
}

/** How high the blanket over the chest has risen with the breath (rig px, ≥ 0). */
export function sleepBreathLift(frame: number): number {
  return sleepBreath(frame) * SLEEP_BREATH_LIFT_PX;
}

/** SVG transform that lays the standing child down on the bed, its chest rising a little with the breath. */
export function lyingTransform(frame: number): string {
  const rise = sleepBreathLift(frame) * BODY_BREATH_SHARE;
  return `translate(${LYING_OFFSET.x} ${LYING_OFFSET.y - rise}) rotate(${LYING_ANGLE_DEG})`;
}

/** Both arms folded in front of the chest while asleep. */
export function childSleepArms(frame: number): { kiri: ArmPose; kanan: ArmPose } {
  const fold: ArmPose = { bahu: SLEEP_ARM_SHOULDER_DEG + sleepBreath(frame) * SLEEP_ARM_DRIFT_DEG, siku: SLEEP_ARM_ELBOW_DEG };
  return { kiri: fold, kanan: fold };
}

/** Outline of the blanket from the chest to past the feet; its top rises by `lift` rig px. */
export function sleepBlanketPath(lift: number): string {
  const { hemX, chestTopY, legsTopY, hipX, feetX, bottomY, cornerRadius } = BLANKET;
  const chestY = chestTopY - lift;
  const legsY = legsTopY - lift / 2;
  return [
    `M${hemX} ${bottomY}`,
    `L${hemX} ${chestY + cornerRadius}`,
    `Q${hemX} ${chestY} ${hemX + cornerRadius} ${chestY}`,
    `C${hipX - cornerRadius} ${chestY - cornerRadius / 2} ${hipX} ${chestY} ${hipX + cornerRadius} ${legsY}`,
    `L${feetX - cornerRadius} ${legsY}`,
    `Q${feetX} ${legsY} ${feetX} ${legsY + cornerRadius * 2}`,
    `L${feetX} ${bottomY}`,
    'Z',
  ].join(' ');
}

/** The turned-down hem of the blanket at the chest, rising with it. */
export function sleepBlanketFold(lift: number): { x: number; y: number; width: number; height: number } {
  const y = BLANKET.chestTopY - lift;
  return { x: BLANKET.hemX, y, width: BLANKET.foldWidth, height: BLANKET.bottomY - y };
}
