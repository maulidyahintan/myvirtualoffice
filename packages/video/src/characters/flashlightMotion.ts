// Mother turning on a small flashlight (action 'turning-on-flashlight'): she raises it towards Mamas, presses
// its button with the thumb, then a warm beam fades in softly and sways a little. Pure functions of the frames
// since the action started, unit-tested.
import { mixPose, type ArmPose } from './motion';

/** Frames to raise the flashlight from her chest to pointing at Mamas. */
export const RAISE_FRAMES = 22;
/** Frame the thumb starts pressing the button, and how long the press lasts. */
export const PRESS_START_FRAME = 26;
export const PRESS_FRAMES = 10;
/** Frame the light starts to glow (at the bottom of the press), and how long it takes to reach full brightness. */
export const LIGHT_ON_FRAME = PRESS_START_FRAME + PRESS_FRAMES / 2;
export const LIGHT_FADE_FRAMES = 16;
/** The beam tilts down towards the shorter child (degrees) and sways slowly around that. */
export const BEAM_TILT_DEG = 14;
const BEAM_SWAY_DEG = 2.5;
const BEAM_SWAY_PERIOD_FRAMES = 90;

/** Flashlight held in front of the chest, forearm across the body. */
const HOLD_POSE: ArmPose = { bahu: 8, siku: -88 };
/** Arm stretched forward-down, pointing the flashlight at the child. */
const AIM_POSE: ArmPose = { bahu: 48, siku: 12 };

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Smooth start and stop, so nothing jerks. */
const smoothstep = (t: number): number => t * t * (3 - 2 * t);

/** How far the arm has been raised, 0 (at the chest) .. 1 (pointing). */
export function flashlightRaise(elapsed: number): number {
  return smoothstep(clamp01(elapsed / RAISE_FRAMES));
}

/** How deep the button is pressed, 0..1: one soft press that comes back up. */
export function buttonPress(elapsed: number): number {
  const t = (elapsed - PRESS_START_FRAME) / PRESS_FRAMES;
  if (t <= 0 || t >= 1) return 0;
  return Math.sin(t * Math.PI);
}

/** Brightness of the beam, 0 (off) .. 1: a gentle fade-in once the button is pressed, no flicker. */
export function beamGlow(elapsed: number): number {
  return smoothstep(clamp01((elapsed - LIGHT_ON_FRAME) / LIGHT_FADE_FRAMES));
}

/** Angle of the beam below the horizontal (degrees), with a slow, small sway. */
export function beamAngle(frame: number): number {
  return BEAM_TILT_DEG + Math.sin((frame / BEAM_SWAY_PERIOD_FRAMES) * 2 * Math.PI) * BEAM_SWAY_DEG;
}

/** Screen direction of the beam: towards where Mother looks, right when she looks straight ahead. */
export function beamDirection(lookX: number): 1 | -1 {
  return lookX < 0 ? -1 : 1;
}

/** Arm holding the flashlight: raised from the chest to pointing at the child. */
export function flashlightArm(elapsed: number): ArmPose {
  return mixPose(HOLD_POSE, AIM_POSE, flashlightRaise(elapsed));
}

/** Both arms: the one on Mamas's side holds the flashlight, the other one rests. */
export function flashlightArms(elapsed: number, direction: 1 | -1, rest: ArmPose): { kiri: ArmPose; kanan: ArmPose } {
  const aiming = flashlightArm(elapsed);
  return direction === 1 ? { kiri: rest, kanan: aiming } : { kiri: aiming, kanan: rest };
}
