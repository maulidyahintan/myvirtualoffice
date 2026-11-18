// Mamas rolling restlessly in bed (action 'rolling-in-bed'): lying in bed like 'sleeping-in-bed' but awake, he
// slowly rolls over to one side, then to the other, then onto his tummy, fidgeting a little all the while.
// The roll around his long axis is faked in 2D: the body narrows and shifts as he turns, and once he lies on
// his tummy the back of his head shows instead of his face. Pure motion, unit-tested.
import type { ArmPose } from './motion';
import { childSleepArms } from './sleepMotion';

interface RollKey {
  /** Frames since the action started (30 fps). */
  frame: number;
  /** Roll around the long axis of the body (degrees): 0 = on the back, ± = on a side, 180 = on the tummy. */
  rollDeg: number;
}

/** How far over he rolls onto each side (degrees). */
const SIDE_ROLL_DEG = 60;
/** Lying on the tummy (degrees). */
export const TUMMY_ROLL_DEG = 180;

/** On the back, roll to one side, pause, roll to the other side, pause, then roll on over onto the tummy. */
const ROLL_KEYS: readonly RollKey[] = [
  { frame: 0, rollDeg: 0 },
  { frame: 20, rollDeg: 0 },
  { frame: 65, rollDeg: -SIDE_ROLL_DEG },
  { frame: 90, rollDeg: -SIDE_ROLL_DEG },
  { frame: 155, rollDeg: SIDE_ROLL_DEG },
  { frame: 180, rollDeg: SIDE_ROLL_DEG },
  { frame: 240, rollDeg: TUMMY_ROLL_DEG },
];
/** Frame since the action started at which he lies on his tummy. */
export const ON_TUMMY_FRAME = ROLL_KEYS[ROLL_KEYS.length - 1].frame;

/** Small, slow restless wriggle on top of the rolls (degrees, frames per wriggle). */
const FIDGET_DEG = 4;
const FIDGET_PERIOD_FRAMES = 48;

/** Width of the body seen edge-on, as a share of its full width (so he never turns paper-thin). */
const MIN_WIDTH_SHARE = 0.62;
/** How far the body slides towards the side he rolls onto (rig px). */
const ROLL_SHIFT_PX = 14;
/** How much the body tips while rolling (degrees). */
const ROLL_TILT_DEG = 4;
/** Centre of the body the roll turns around (standing rig px). */
const ROLL_CENTER = { x: 120, y: 260 } as const;

/** Arms on the tummy: forearms folded under the chin, fidgeting a little. */
const TUMMY_ARM_SHOULDER_DEG = 30;
const TUMMY_ARM_ELBOW_DEG = -120;
const TUMMY_ARM_FIDGET_DEG = 6;

const DEG = Math.PI / 180;

function easeInOut(t: number): number {
  return (1 - Math.cos(Math.PI * t)) / 2;
}

function clamp01(t: number): number {
  return Math.min(1, Math.max(0, t));
}

/** Roll of the body `elapsed` frames into the action, easing between the keyframes (degrees, no fidget). */
export function plannedRoll(elapsed: number): number {
  const next = ROLL_KEYS.findIndex((key) => key.frame > elapsed);
  if (next === -1) return TUMMY_ROLL_DEG;
  if (next === 0) return ROLL_KEYS[0].rollDeg;
  const from = ROLL_KEYS[next - 1];
  const to = ROLL_KEYS[next];
  const t = (elapsed - from.frame) / (to.frame - from.frame);
  return from.rollDeg + (to.rollDeg - from.rollDeg) * easeInOut(t);
}

/** Roll of the body including the small restless wriggle (degrees). */
export function bodyRoll(elapsed: number, frame: number): number {
  return plannedRoll(elapsed) + Math.sin((frame / FIDGET_PERIOD_FRAMES) * 2 * Math.PI) * FIDGET_DEG;
}

/** How much the back of the head shows: 0 on the back or a side, 1 lying on the tummy. */
export function backView(rollDeg: number): number {
  return clamp01(-Math.cos(rollDeg * DEG));
}

/** SVG transform (standing rig coordinates, before laying him down) that narrows, slides and tips the body. */
export function rollTransform(rollDeg: number): string {
  const turn = Math.sin(rollDeg * DEG);
  const width = MIN_WIDTH_SHARE + (1 - MIN_WIDTH_SHARE) * Math.abs(Math.cos(rollDeg * DEG));
  const { x, y } = ROLL_CENTER;
  return `translate(${turn * ROLL_SHIFT_PX} 0) rotate(${turn * ROLL_TILT_DEG} ${x} ${y}) translate(${x} 0) scale(${width} 1) translate(${-x} 0)`;
}

/** The arms: folded on the chest as in bed, moving to under the chin as he turns onto his tummy. */
export function rollingArms(rollDeg: number, frame: number): { kiri: ArmPose; kanan: ArmPose } {
  const share = easeInOut(backView(rollDeg));
  const fidget = Math.sin((frame / FIDGET_PERIOD_FRAMES) * 2 * Math.PI) * TUMMY_ARM_FIDGET_DEG * share;
  const folded = childSleepArms(frame).kiri;
  const blend = (fidgetSign: number): ArmPose => ({
    bahu: folded.bahu + (TUMMY_ARM_SHOULDER_DEG - folded.bahu) * share + fidget * fidgetSign,
    siku: folded.siku + (TUMMY_ARM_ELBOW_DEG - folded.siku) * share,
  });
  return { kiri: blend(1), kanan: blend(-1) };
}
