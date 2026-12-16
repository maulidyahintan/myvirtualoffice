// Motion of a soaking wet, lost Mochi (action 'wandering-lost'): it walks slowly and uncertainly in from the left,
// turning its head to the left and then to the right, stops, trembles softly, then gives a small sad meow. Water
// keeps dripping off its fur the whole time. Pure functions of `elapsed` = frames since the action started, in
// Mochi's rig coordinates (240×400, floor at y≈392).

/** One slow, hesitant step cycle (0.8 s at 30 fps) and how many Mochi takes. */
export const STEP_CYCLE_FRAMES = 24;
const WALK_STEP_CYCLES = 4;
/** Frames Mochi walks, and how far to the left of its spot it starts (rig px). */
export const WALK_FRAMES = STEP_CYCLE_FRAMES * WALK_STEP_CYCLES;
export const WALK_START_X_PX = -70;
/** Head turns while walking: frames at which it starts looking left, then right, then ahead again. */
export const LOOK_LEFT_FRAME = 6;
export const LOOK_RIGHT_FRAME = 42;
export const LOOK_AHEAD_FRAME = 78;
/** Frames each slow head turn takes. */
const LOOK_TURN_FRAMES = 18;
/** How far the head tilts towards the side it looks at (degrees). */
const HEAD_TURN_DEG = 9;
/** Short still pause after stopping, before the trembling (frames). */
const PAUSE_FRAMES = 12;
/** Frame the soft trembling starts, and how long it lasts (2 s at 30 fps). */
export const TREMBLE_START_FRAME = WALK_FRAMES + PAUSE_FRAMES;
export const TREMBLE_FRAMES = 60;
/** Trembling: one small shiver every 0.25 s at 30 fps, at most this far (rig px / degrees), easing in and out. */
const TREMBLE_PERIOD_FRAMES = 7.5;
export const TREMBLE_PX = 1.5;
export const TREMBLE_DEG = 1.2;
const TREMBLE_EASE_FRAMES = 12;
/** Frame the small meow starts, and how long its "meong..." stays visible (1.8 s at 30 fps). */
export const MEOW_START_FRAME = TREMBLE_START_FRAME + TREMBLE_FRAMES;
export const MEOW_FRAMES = 54;
/** The body stretches up a little while meowing (fraction of the height). */
const MEOW_STRETCH = 0.03;
/** The "meong..." floats up this far while it fades (rig px). */
const MEOW_RISE_PX = 18;
/** A wet cat hunches a little lower (fraction of the height). */
export const WET_HUNCH = 0.96;

/** Drops dripping off the fur: where they start (rig px), the frames of a fall and of one drip cycle. */
const DRIP_POINTS = [
  { x: 56, y: 340, offset: 0 },
  { x: 120, y: 290, offset: 13 },
  { x: 184, y: 340, offset: 25 },
  { x: 90, y: 384, offset: 31 },
] as const;
const DRIP_FALL_FRAMES = 22;
export const DRIP_CYCLE_FRAMES = 40;
const DRIP_RADIUS_PX = 4;
const FLOOR_Y = 392;
const FULL_TURN = Math.PI * 2;

export interface WanderingLostPose {
  /** sideways offset of Mochi (rig px) */
  x: number;
  /** extra lean of the whole body while trembling (degrees) */
  tiltDeg: number;
  /** vertical scale of the body (hunched when wet, stretched while meowing) */
  scaleY: number;
  /** walking step phase; null = standing still */
  step: number | null;
  /** where the eyes look: -1 left .. 1 right */
  lookX: number;
  /** tilt of the head towards where it looks (degrees, negative = left) */
  headTiltDeg: number;
}

export interface MeowCue {
  visible: boolean;
  opacity: number;
  /** how far the text has floated up (rig px) */
  rise: number;
}

export interface Drip {
  x: number;
  y: number;
  r: number;
  opacity: number;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Gentle ease in and out, 0..1. */
function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function lerp(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

/** Keyframes of the gaze: ahead, then left, then right, then ahead again. */
const LOOK_KEYS = [
  { frame: LOOK_LEFT_FRAME, from: 0, to: -1 },
  { frame: LOOK_RIGHT_FRAME, from: -1, to: 1 },
  { frame: LOOK_AHEAD_FRAME, from: 1, to: 0 },
] as const;

/** Where Mochi looks (-1 left .. 1 right): slow head turns to the left, then to the right, then ahead. */
export function lookAround(elapsed: number): number {
  let look = 0;
  for (const key of LOOK_KEYS) {
    if (elapsed < key.frame) return look;
    look = lerp(key.from, key.to, smoothstep(clamp01((elapsed - key.frame) / LOOK_TURN_FRAMES)));
  }
  return look;
}

/** Walking step phase while Mochi walks in; null once it has stopped. */
export function wanderStep(elapsed: number): number | null {
  if (elapsed < 0 || elapsed >= WALK_FRAMES) return null;
  return (elapsed / STEP_CYCLE_FRAMES) * FULL_TURN;
}

/** Sideways offset while walking in from the left at an even, slow pace; 0 once it stops. */
function walkX(elapsed: number): number {
  return lerp(WALK_START_X_PX, 0, clamp01(elapsed / WALK_FRAMES));
}

/** Strength of the trembling 0..1: eases in and out softly, 0 outside it. */
export function trembleStrength(elapsed: number): number {
  const since = elapsed - TREMBLE_START_FRAME;
  if (since <= 0 || since >= TREMBLE_FRAMES) return 0;
  const easeIn = smoothstep(clamp01(since / TREMBLE_EASE_FRAMES));
  const easeOut = smoothstep(clamp01((TREMBLE_FRAMES - since) / TREMBLE_EASE_FRAMES));
  return Math.min(easeIn, easeOut);
}

function shiver(elapsed: number): number {
  return Math.sin(((elapsed - TREMBLE_START_FRAME) / TREMBLE_PERIOD_FRAMES) * FULL_TURN) * trembleStrength(elapsed);
}

/** How far into the meow (0..1, 0 outside it). */
function meowProgress(elapsed: number): number {
  const since = elapsed - MEOW_START_FRAME;
  if (since <= 0 || since >= MEOW_FRAMES) return 0;
  return since / MEOW_FRAMES;
}

/** Where Mochi is and how it holds itself, `elapsed` frames after the action started. */
export function wanderingLostPose(elapsed: number): WanderingLostPose {
  const look = lookAround(elapsed);
  const stretch = Math.sin(meowProgress(elapsed) * Math.PI) * MEOW_STRETCH;
  return {
    x: walkX(elapsed) + shiver(elapsed) * TREMBLE_PX,
    tiltDeg: shiver(elapsed) * TREMBLE_DEG,
    scaleY: WET_HUNCH + stretch,
    step: wanderStep(elapsed),
    lookX: look,
    headTiltDeg: look * HEAD_TURN_DEG,
  };
}

/** The small "meong..." above Mochi's head: fades in and out softly while floating up. */
export function meowCue(elapsed: number): MeowCue {
  const p = meowProgress(elapsed);
  return { visible: p > 0, opacity: Math.sin(p * Math.PI), rise: p * MEOW_RISE_PX };
}

/** Drops dripping slowly off the wet fur, each falling to the floor and fading; relative to Mochi's body. */
export function drips(elapsed: number): Drip[] {
  return DRIP_POINTS.flatMap(({ x, y, offset }) => {
    const inCycle = (((elapsed + offset) % DRIP_CYCLE_FRAMES) + DRIP_CYCLE_FRAMES) % DRIP_CYCLE_FRAMES;
    if (inCycle >= DRIP_FALL_FRAMES) return [];
    const p = inCycle / DRIP_FALL_FRAMES;
    return [{ x, y: lerp(y, FLOOR_Y, p * p), r: DRIP_RADIUS_PX, opacity: 1 - p }];
  });
}
