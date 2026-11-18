// Mamas lying on his right side in bed (action 'lying-on-right-side'): he first lies flat on his tummy, then
// slowly rolls onto his right side, the right hand tucked under the cheek, the head on the pillow and the legs
// slightly bent, awake and breathing calmly. Pure motion, unit-tested.
import { mixPose, type ArmPose } from './motion';
import { lyingTransform, sleepBreath } from './sleepMotion';

/** Frames he lies still on his tummy before starting to roll (30 fps). */
export const PRONE_HOLD_FRAMES = 20;
/** Frames the slow roll onto the right side takes (2.5 s at 30 fps). */
export const ROLL_FRAMES = 75;
/** On his tummy the body looks flatter: its thickness above the mattress, as a share of lying on the side. */
export const PRONE_THICKNESS = 0.78;
/** Rig x of the body's side that rests on the mattress; the body flattens towards it (rig px). */
const MATTRESS_SIDE_X_PX = 40;
/** Both legs swing this far forward from the hips once on the side, knees drawn up a little (degrees). */
export const LEG_BEND_DEG = -14;

/** The right hand (screen left, under the head) tucked between the lower cheek and the pillow. */
export const HAND_UNDER_CHEEK: ArmPose = { bahu: 186, siku: -104 };
/** On the tummy the same hand lies folded under the head, beside the pillow. */
const HAND_UNDER_HEAD: ArmPose = { bahu: 175, siku: -80 };
/** The upper (left) arm rests along the body over the hip the whole time. */
const RESTING_ARM: ArmPose = { bahu: 6, siku: -34 };
/** How far the resting arm drifts with each calm breath (degrees). */
const RESTING_ARM_DRIFT_DEG = 1.5;

/** Smooth ease in and out between 0 and 1. */
function easeInOut(t: number): number {
  return (1 - Math.cos(Math.PI * t)) / 2;
}

function clamp01(t: number): number {
  return Math.min(1, Math.max(0, t));
}

/** How far he has rolled from the tummy (0) onto the right side (1), `elapsed` frames into the action. */
export function rollProgress(elapsed: number): number {
  return easeInOut(clamp01((elapsed - PRONE_HOLD_FRAMES) / ROLL_FRAMES));
}

/** Body thickness above the mattress: flat on the tummy, full on the side. */
export function bodyThickness(elapsed: number): number {
  return PRONE_THICKNESS + (1 - PRONE_THICKNESS) * rollProgress(elapsed);
}

/** SVG transform laying the child on the bed (breathing slowly), flattened towards the mattress while prone. */
export function lyingOnSideTransform(frame: number, elapsed: number): string {
  const pivot = MATTRESS_SIDE_X_PX;
  return `${lyingTransform(frame)} translate(${pivot} 0) scale(${bodyThickness(elapsed)} 1) translate(${-pivot} 0)`;
}

/** Forward swing of both legs from the hips: straight on the tummy, slightly bent on the side (degrees). */
export function legBend(elapsed: number): number {
  return LEG_BEND_DEG * rollProgress(elapsed);
}

/** Arms: the right hand slides from under the head to under the cheek; the left rests on the hip. */
export function lyingOnSideArms(frame: number, elapsed: number): { kiri: ArmPose; kanan: ArmPose } {
  const resting: ArmPose = { bahu: RESTING_ARM.bahu + sleepBreath(frame) * RESTING_ARM_DRIFT_DEG, siku: RESTING_ARM.siku };
  return { kiri: mixPose(HAND_UNDER_HEAD, HAND_UNDER_CHEEK, rollProgress(elapsed)), kanan: resting };
}
