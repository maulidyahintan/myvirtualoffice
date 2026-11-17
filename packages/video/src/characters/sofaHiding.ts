// Motion of Mochi hiding under the sofa (action 'hiding-under-sofa'): a short trot towards the sofa, a crouch
// to squeeze under it, then only the orange tail sticks out from under the sofa and trembles gently.
// Pure functions of `elapsed` = frames since the action started, in Mochi's rig coordinates (240×400).

/** Frames of the little trot up to the sofa. */
export const TROT_FRAMES = 24;
/** Frames of the crouch while Mochi starts to slip under the sofa. */
const CROUCH_FRAMES = 8;
/** Frames of the slide until Mochi is fully under the sofa. */
const SLIDE_FRAMES = 12;
/** From this frame on only the tail is seen. */
export const HIDDEN_FRAME = TROT_FRAMES + CROUCH_FRAMES + SLIDE_FRAMES;
/** Frames for the tail to slide out from under the sofa. */
const TAIL_GROW_FRAMES = 10;

/** Horizontal offsets of Mochi from its usual place (rig px): beside the sofa, at its edge, under it. */
const START_OFFSET_PX = 230;
const SOFA_EDGE_OFFSET_PX = 170;
const CROUCH_END_OFFSET_PX = 130;
const HIDDEN_OFFSET_PX = -40;

/** Leg swing per frame while trotting (radians) and the bob of each step (rig px). */
const STEP_SPEED = 0.6;
const TROT_BOB_PX = 6;
/** Body squashed flat to fit under the sofa. */
const CROUCH_SCALE_Y = 0.45;
const CROUCH_SCALE_X = 1.15;

/** Tail: where it comes out from under the sofa skirt, its segments and their length (rig px). */
export const TAIL_BASE = { x: 196, y: 386 } as const;
const TAIL_SEGMENTS = 7;
const TAIL_SEGMENT_PX = 15;
/** The tail lies along the floor and curls upwards towards the tip (degrees per segment). */
const TAIL_CURL_DEG = -25;
/** Share of the wobble at the base of the tail (the tip moves the most). */
const BASE_WOBBLE_SHARE = 0.3;
/** Gentle trembling of the tail (radians per frame, degrees) and a slower sway on top of it. */
const TREMBLE_SPEED = 0.9;
const TREMBLE_DEG = 3;
const SWAY_PERIOD_FRAMES = 16;
const SWAY_DEG = 5;

export interface SofaHidingPose {
  /** Mochi's horizontal shift from its usual place (rig px). */
  x: number;
  /** Lift of the body while trotting (rig px, up is positive). */
  lift: number;
  scaleX: number;
  scaleY: number;
  /** Leg phase while trotting (null = standing still). */
  step: number | null;
  /** Mochi's body is out of sight under the sofa. */
  hidden: boolean;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function smooth(progress: number): number {
  return progress * progress * (3 - 2 * progress);
}

function lerp(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

function trotPose(elapsed: number): SofaHidingPose {
  const t = Math.max(0, elapsed);
  const step = t * STEP_SPEED;
  const x = lerp(START_OFFSET_PX, SOFA_EDGE_OFFSET_PX, smooth(t / TROT_FRAMES));
  return { x, lift: Math.abs(Math.sin(step)) * TROT_BOB_PX, scaleX: 1, scaleY: 1, step, hidden: false };
}

function crouchPose(elapsed: number): SofaHidingPose {
  const crouch = smooth(clamp01((elapsed - TROT_FRAMES) / CROUCH_FRAMES));
  const slide = smooth(clamp01((elapsed - TROT_FRAMES - CROUCH_FRAMES) / SLIDE_FRAMES));
  const x = slide > 0 ? lerp(CROUCH_END_OFFSET_PX, HIDDEN_OFFSET_PX, slide) : lerp(SOFA_EDGE_OFFSET_PX, CROUCH_END_OFFSET_PX, crouch);
  return { x, lift: 0, scaleX: lerp(1, CROUCH_SCALE_X, crouch), scaleY: lerp(1, CROUCH_SCALE_Y, crouch), step: null, hidden: false };
}

/** Where Mochi is and how it is squashed `elapsed` frames after it starts running to the sofa. */
export function sofaHidingPose(elapsed: number): SofaHidingPose {
  if (elapsed < TROT_FRAMES) return trotPose(elapsed);
  if (elapsed < HIDDEN_FRAME) return crouchPose(elapsed);
  return { x: HIDDEN_OFFSET_PX, lift: 0, scaleX: CROUCH_SCALE_X, scaleY: CROUCH_SCALE_Y, step: null, hidden: true };
}

/** How far the tail sticks out from under the sofa, 0 (not yet) .. 1 (fully out). */
export function tailReach(elapsed: number): number {
  return smooth(clamp01((elapsed - HIDDEN_FRAME) / TAIL_GROW_FRAMES));
}

/** Gentle wobble of the sticking-out tail (degrees), a small tremble on a slow sway. */
export function tailTremble(frame: number): number {
  return Math.sin(frame * TREMBLE_SPEED) * TREMBLE_DEG + Math.sin((frame / SWAY_PERIOD_FRAMES) * Math.PI) * SWAY_DEG;
}

/** SVG path of the tail sticking out from under the sofa, lying on the floor and curling up at the tip. */
export function peekingTailPath(frame: number, reach: number): string {
  let { x, y } = TAIL_BASE;
  let angle = tailTremble(frame) * BASE_WOBBLE_SHARE;
  const points = [`M${x} ${y}`];
  const segment = TAIL_SEGMENT_PX * reach;
  for (let i = 0; i < TAIL_SEGMENTS; i++) {
    // the tip moves more than the base, like a real tail
    angle += TAIL_CURL_DEG * (i / TAIL_SEGMENTS) + tailTremble(frame - i) * (i / TAIL_SEGMENTS);
    const rad = (angle * Math.PI) / 180;
    x += Math.cos(rad) * segment;
    y += Math.sin(rad) * segment;
    points.push(`L${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return points.join(' ');
}
