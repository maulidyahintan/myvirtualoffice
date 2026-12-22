// Motion of Mochi chasing its own ribbon (action 'chasing-own-ribbon'): on a round carpet Mochi slowly turns round and
// round after the loose red end of the ribbon bow at its neck, which always swings just out of reach; then it stops,
// sways dizzily with little stars circling its head, and sits down.
// Pure functions of `elapsed` = frames since the action started, in Mochi's rig coordinates (240×400, floor y≈392).
// Mochi is drawn from the front, so a turn is shown by the body sliding round a small circle, narrowing as it faces
// sideways and leaning after the ribbon end, which swings from side to side.
import type { PawOffset } from './pushingToyCar';

/** Full slow turns Mochi makes after the ribbon. */
const TURNS = 3;
/** Frames the whole chase takes, easing in and out (6 s at 30 fps, so one turn takes about 2 s). */
export const CHASE_FRAMES = 180;
/** Frames Mochi sways dizzily after stopping (2 s). */
const DIZZY_FRAMES = 60;
/** Frame at which Mochi starts sitting down, and how long that takes (1 s). */
export const SIT_START_FRAME = CHASE_FRAMES + DIZZY_FRAMES;
const SIT_FRAMES = 30;
/** Frame at which Mochi sits fully. */
export const SEATED_FRAME = SIT_START_FRAME + SIT_FRAMES;
/** Frames the dizzy stars take to fade in and to fade out. */
const STAR_FADE_FRAMES = 15;

/** Radius of the small circle the body slides round while turning (rig px). */
const CIRCLE_RADIUS_PX = 14;
/** How much narrower the body looks when it faces sideways (fraction of its width). */
const SIDEWAYS_NARROWING = 0.14;
/** Lean of the body after the ribbon end (degrees). */
const CHASE_LEAN_DEG = 6;
/** Head tilt towards the ribbon end (degrees). */
const CHASE_HEAD_TILT_DEG = 12;
/** How far the front paw reaches and lifts towards the ribbon end on the left (rig px). */
const PAW_REACH_PX = 22;
const PAW_LIFT_PX = 26;
/** Tail swing opposite the ribbon end while turning (degrees). */
const CHASE_TAIL_SWING_DEG = 18;

/** Dizzy sway of the head and body: largest swing (degrees) and one slow sway (frames, 1.5 s). */
const DIZZY_HEAD_SWAY_DEG = 14;
const DIZZY_BODY_SWAY_DEG = 4;
const DIZZY_SWAY_PERIOD_FRAMES = 45;

/** Sitting down: how much the body settles (fraction of its height) and how far the head lowers (rig px). */
const SIT_SQUASH = 0.06;
const SIT_HEAD_BOW_PX = 8;
/** Slow tail sway once seated: swing to each side (degrees) and one sway (frames, 3 s). */
const SEATED_TAIL_SWAY_DEG = 8;
const SEATED_TAIL_PERIOD_FRAMES = 90;

/** One circle of the dizzy stars round the head (frames, 2 s). */
const STAR_ORBIT_FRAMES = 60;

const FULL_TURN_RAD = Math.PI * 2;

export interface RibbonChasePose {
  /** sideways slide of the body round its small circle (rig px) */
  shiftX: number;
  /** horizontal and vertical scale of the body (1 = normal) */
  scaleX: number;
  scaleY: number;
  /** lean of the whole body around the feet (degrees) */
  leanDeg: number;
  /** where the loose ribbon end swings: -1 screen left .. 1 screen right, 0 hanging down */
  ribbonSide: number;
  /** extra head tilt (degrees) and bow (rig px) */
  headTiltDeg: number;
  headBowPx: number;
  /** eyes follow the ribbon end (-1 .. 1) */
  lookX: number;
  /** front paw reaching for the ribbon end */
  paw: PawOffset;
  /** swing of the tail around its base (degrees) */
  tailWagDeg: number;
  /** eyes shut while dizzy */
  eyesShut: boolean;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Gentle ease in and out, 0..1. */
function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

/** Turn angle of the chase (radians): starts and stops softly, `TURNS` full turns in all. */
export function turnAngle(elapsed: number): number {
  return smoothstep(clamp01(elapsed / CHASE_FRAMES)) * TURNS * FULL_TURN_RAD;
}

/** Side the loose ribbon end swings to (-1 .. 1); back to hanging down once the chase is over. */
export function ribbonSide(elapsed: number): number {
  return Math.sin(turnAngle(elapsed));
}

/** How far Mochi has sat down (0..1). */
export function sitProgress(elapsed: number): number {
  return smoothstep(clamp01((elapsed - SIT_START_FRAME) / SIT_FRAMES));
}

/** Strength of the dizzy sway (0..1): grows when the chase stops, dies away while Mochi sits down. */
function dizziness(elapsed: number): number {
  if (elapsed < CHASE_FRAMES) return 0;
  const growIn = smoothstep(clamp01((elapsed - CHASE_FRAMES) / STAR_FADE_FRAMES));
  return growIn * (1 - sitProgress(elapsed));
}

/** Slow dizzy sway (-1 .. 1, scaled by how dizzy Mochi is). */
function dizzySway(elapsed: number): number {
  const since = Math.max(0, elapsed - CHASE_FRAMES);
  return Math.sin((since / DIZZY_SWAY_PERIOD_FRAMES) * FULL_TURN_RAD) * dizziness(elapsed);
}

/** Front paw reaching and lifting towards the ribbon end while it swings on the left (the paw is the left one). */
function reachingPaw(side: number): PawOffset {
  const reach = Math.max(0, -side);
  return { dx: -reach * PAW_REACH_PX, lift: reach * PAW_LIFT_PX };
}

/** Tail: swinging opposite the ribbon while turning, then a slow sway once seated. */
function tailSwing(elapsed: number, side: number): number {
  const seatedSway = Math.sin((elapsed / SEATED_TAIL_PERIOD_FRAMES) * FULL_TURN_RAD) * SEATED_TAIL_SWAY_DEG;
  return -side * CHASE_TAIL_SWING_DEG + seatedSway * sitProgress(elapsed);
}

/** How Mochi holds itself, `elapsed` frames after the action started. */
export function ribbonChasePose(elapsed: number): RibbonChasePose {
  const angle = turnAngle(elapsed);
  const side = Math.sin(angle);
  const sway = dizzySway(elapsed);
  const sit = sitProgress(elapsed);
  return {
    shiftX: side * CIRCLE_RADIUS_PX,
    scaleX: 1 - Math.abs(side) * SIDEWAYS_NARROWING,
    scaleY: 1 - sit * SIT_SQUASH,
    leanDeg: side * CHASE_LEAN_DEG + sway * DIZZY_BODY_SWAY_DEG,
    ribbonSide: side,
    headTiltDeg: side * CHASE_HEAD_TILT_DEG + sway * DIZZY_HEAD_SWAY_DEG,
    headBowPx: sit * SIT_HEAD_BOW_PX,
    lookX: side,
    paw: reachingPaw(side),
    tailWagDeg: tailSwing(elapsed, side),
    eyesShut: elapsed >= CHASE_FRAMES && elapsed < SIT_START_FRAME,
  };
}

/** Opacity of the little dizzy stars: fade in when the chase stops, fade out as Mochi sits. */
export function starOpacity(elapsed: number): number {
  const fadeIn = clamp01((elapsed - CHASE_FRAMES) / STAR_FADE_FRAMES);
  const fadeOut = 1 - clamp01((elapsed - SIT_START_FRAME) / STAR_FADE_FRAMES);
  return Math.min(fadeIn, fadeOut);
}

/** Angle of the dizzy stars on their slow circle round the head (radians). */
export function starOrbitAngle(elapsed: number): number {
  return (elapsed / STAR_ORBIT_FRAMES) * FULL_TURN_RAD;
}
