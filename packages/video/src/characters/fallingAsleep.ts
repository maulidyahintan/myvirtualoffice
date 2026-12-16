// Mamas falling asleep in bed (action 'falling-asleep'): he lies on his right side like 'sleeping-in-bed', his
// heavy eyelids droop shut in a few slow steps, then he sleeps soundly with a small smile while little "z"s
// float up from his head. Pure motion, unit-tested.
import type { Expression } from '@kantor/shared/types';

/** Face shown while falling asleep: the calm face has a small closed smile (no open mouth). */
export const FALLING_ASLEEP_FACE: Expression = 'calm';

interface LidKey {
  /** Frames since the action started. */
  frame: number;
  /** Eyelid: 0 = open, 1 = shut. */
  lid: number;
}

/** Drowsy eyelids: they droop, lift a little twice as if fighting sleep, then close for good (30 fps). */
const LID_KEYS: readonly LidKey[] = [
  { frame: 0, lid: 0.15 },
  { frame: 30, lid: 0.55 },
  { frame: 50, lid: 0.35 },
  { frame: 85, lid: 0.8 },
  { frame: 105, lid: 0.65 },
  { frame: 140, lid: 1 },
];
/** Frame since the action started at which the eyes are fully shut. */
export const EYES_SHUT_FRAME = LID_KEYS[LID_KEYS.length - 1].frame;

/** Frames the floating "z"s take to fade in once the eyes are shut. */
const Z_FADE_IN_FRAMES = 30;
/** One "z" floats up and fades away in this many frames (3 s at 30 fps). */
export const Z_RISE_FRAMES = 90;
/** How many "z"s float at the same time, evenly spaced in time. */
const Z_COUNT = 3;
/** Where a "z" appears, above the head lying on the pillow (rig px, unrotated scene coordinates). */
const Z_START = { x: -30, y: 250 } as const;
/** How far a "z" drifts right and rises during its float (rig px). */
const Z_DRIFT_X_PX = 40;
const Z_RISE_PX = 80;
/** Font size of a "z" when it appears and when it vanishes (rig px). */
const Z_SIZE_START_PX = 16;
const Z_SIZE_END_PX = 28;

/** Smooth ease in and out between 0 and 1. */
function easeInOut(t: number): number {
  return (1 - Math.cos(Math.PI * t)) / 2;
}

function clamp01(t: number): number {
  return Math.min(1, Math.max(0, t));
}

/** How shut the eyes are `elapsed` frames into falling asleep: 0 open .. 1 shut, easing between keyframes. */
export function drowsyEyelid(elapsed: number): number {
  const next = LID_KEYS.findIndex((key) => key.frame > elapsed);
  if (next === -1) return 1;
  if (next === 0) return LID_KEYS[0].lid;
  const from = LID_KEYS[next - 1];
  const to = LID_KEYS[next];
  const t = (elapsed - from.frame) / (to.frame - from.frame);
  return from.lid + (to.lid - from.lid) * easeInOut(t);
}

/** How visible the floating "z"s are: 0 while still dozing off, fading in to 1 once asleep. */
export function sleepyZVisibility(elapsed: number): number {
  return easeInOut(clamp01((elapsed - EYES_SHUT_FRAME) / Z_FADE_IN_FRAMES));
}

export interface SleepyZ {
  x: number;
  y: number;
  size: number;
  opacity: number;
}

/** The little "z"s floating up above the sleeping head at scene frame `frame`. */
export function sleepyZs(frame: number, elapsed: number): SleepyZ[] {
  const visibility = sleepyZVisibility(elapsed);
  if (visibility === 0) return [];
  return Array.from({ length: Z_COUNT }, (_, i) => {
    const offset = (i * Z_RISE_FRAMES) / Z_COUNT;
    const progress = ((frame + offset) % Z_RISE_FRAMES) / Z_RISE_FRAMES;
    return {
      x: Z_START.x + progress * Z_DRIFT_X_PX,
      y: Z_START.y - progress * Z_RISE_PX,
      size: Z_SIZE_START_PX + progress * (Z_SIZE_END_PX - Z_SIZE_START_PX),
      opacity: Math.sin(Math.PI * progress) * visibility,
    };
  });
}
