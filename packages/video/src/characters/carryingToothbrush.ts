// Motion of Mochi proudly carrying Mamas's blue toothbrush in its mouth (action 'carrying-toothbrush-in-mouth'): it
// walks in from the left with its head held high, a small proud bob in every step, then stops and stands tall. The
// tail stays raised upright and sways slowly the whole time. Pure functions of `elapsed` = frames since the action
// started, in Mochi's rig coordinates (240×400, floor at y≈392).

/** One unhurried strutting step (0.7 s at 30 fps) and how many Mochi takes. */
export const STEP_CYCLE_FRAMES = 21;
const WALK_STEP_CYCLES = 5;
/** Frames Mochi walks, and how far to the left of its spot it starts (rig px). */
export const WALK_FRAMES = STEP_CYCLE_FRAMES * WALK_STEP_CYCLES;
export const WALK_START_X_PX = -90;
/** The body rises this much at each step, a proud little bob (rig px). */
export const STEP_BOB_PX = 3;
/** The head is held high: raised this far (rig px), easing up over the first frames. */
export const HEAD_RAISE_PX = 8;
const HEAD_RAISE_FRAMES = 15;
/** The head sways slightly from side to side with the steps, a proud swagger (degrees). */
export const HEAD_SWAGGER_DEG = 3;
/** The tail is raised this far upright from its usual curl (degrees, negative = turned up). */
export const TAIL_RAISE_DEG = -28;
/** The upright tail sways slowly: one sway every 2 s at 30 fps, at most this far either side (degrees). */
export const TAIL_SWAY_PERIOD_FRAMES = 60;
export const TAIL_SWAY_DEG = 7;
/** While walking Mochi looks ahead in its walking direction (right); once standing it looks at the viewer. */
const LOOK_WALKING = 1;
const LOOK_STANDING = 0;
const FULL_TURN = Math.PI * 2;

export interface CarryingToothbrushPose {
  /** sideways offset of Mochi (rig px) */
  x: number;
  /** how far the whole body is lifted by the strut (rig px, positive = up) */
  lift: number;
  /** walking step phase; null = standing still */
  step: number | null;
  /** where the eyes look: -1 left .. 1 right */
  lookX: number;
  /** bow of the head (rig px, negative = raised) */
  headBowPx: number;
  /** tilt of the head (degrees) */
  headTiltDeg: number;
  /** swing of the tail around its base (degrees) */
  tailWagDeg: number;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Gentle ease in and out, 0..1. */
function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

/** Walking step phase while Mochi walks in; null once it has stopped. */
export function strutStep(elapsed: number): number | null {
  if (elapsed < 0 || elapsed >= WALK_FRAMES) return null;
  return (elapsed / STEP_CYCLE_FRAMES) * FULL_TURN;
}

/** Sideways offset while walking in from the left at an even pace; 0 once it stops. */
export function strutX(elapsed: number): number {
  return WALK_START_X_PX - WALK_START_X_PX * clamp01(elapsed / WALK_FRAMES);
}

/** Small soft rise of the body at every step (each foot lifts once per cycle); 0 when standing. */
export function strutLift(elapsed: number): number {
  const step = strutStep(elapsed);
  if (step === null) return 0;
  return Math.abs(Math.sin(step)) * STEP_BOB_PX;
}

/** The head lifted high, easing up at the start and then held (rig px, negative = raised). */
export function headRaise(elapsed: number): number {
  return -HEAD_RAISE_PX * smoothstep(clamp01(elapsed / HEAD_RAISE_FRAMES));
}

/** A slight side-to-side swagger of the head with the steps; still once standing. */
export function headSwagger(elapsed: number): number {
  const step = strutStep(elapsed);
  if (step === null) return 0;
  return Math.sin(step) * HEAD_SWAGGER_DEG;
}

/** The tail raised upright and swaying slowly from side to side, the whole time. */
export function uprightTailWag(elapsed: number): number {
  return TAIL_RAISE_DEG + Math.sin((elapsed / TAIL_SWAY_PERIOD_FRAMES) * FULL_TURN) * TAIL_SWAY_DEG;
}

/** Where Mochi is and how it holds itself, `elapsed` frames after the action started. */
export function carryingToothbrushPose(elapsed: number): CarryingToothbrushPose {
  const step = strutStep(elapsed);
  return {
    x: strutX(elapsed),
    lift: strutLift(elapsed),
    step,
    lookX: step === null ? LOOK_STANDING : LOOK_WALKING,
    headBowPx: headRaise(elapsed),
    headTiltDeg: headSwagger(elapsed),
    tailWagDeg: uprightTailWag(elapsed),
  };
}
