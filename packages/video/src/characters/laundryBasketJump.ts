// Motion of Mochi jumping into a laundry basket (action 'jumping-into-laundry-basket'): a short trot up to a laundry
// basket standing by the fence, one light arcing hop into it, a soft landing among the colourful socks, then Mochi
// slowly curls up snugly so only its head and its gently swaying tail poke out. Pure functions of `elapsed` = frames
// since the action started, in Mochi's rig coordinates (240×400, floor y≈392; the basket stands in the middle and
// Mochi comes in from the left).

/** Frames of the little trot up to the basket (1 s at 30 fps). */
export const TROT_FRAMES = 30;
/** Frames Mochi is in the air (1 s at 30 fps). */
export const JUMP_FRAMES = 30;
/** Frame at which Mochi is at the top of its hop and starts dropping into the basket. */
export const PEAK_FRAME = TROT_FRAMES + JUMP_FRAMES / 2;
/** Frame at which Mochi lands inside the basket. */
export const LANDING_FRAME = TROT_FRAMES + JUMP_FRAMES;
/** Frames of the soft squash after landing. */
const LAND_FRAMES = 12;
/** Frames Mochi takes to curl up snugly after landing (1.3 s). */
const CURL_FRAMES = 40;
/** Frame at which Mochi lies fully curled up. */
export const CURLED_FRAME = LANDING_FRAME + CURL_FRAMES;
/** Mochi closes its eyes contentedly this long after it has curled up (1 s). */
const CONTENT_DELAY_FRAMES = 30;

/** Where the trot starts, where Mochi takes off and where it lands (rig px; 0 = in the middle of the basket). */
const TROT_START_X_PX = -280;
const TAKE_OFF_X_PX = -200;
const LANDING_X_PX = 0;
/** Peak height of the hop above the ground (rig px), well clear of the basket rim. */
export const JUMP_HEIGHT_PX = 120;
/** How far Mochi settles below the floor line once inside, hidden by the basket wall (rig px). */
export const SINK_PX = 16;
/** Leg swing per frame while trotting (radians) and the small bob of each step (rig px). */
const TROT_STEP_SPEED = 0.45;
const TROT_BOB_PX = 4;
/** Gentle stretch in the air and squash on landing (fraction of the size). */
const AIR_STRETCH = 0.05;
const LAND_SQUASH = 0.06;
/** Curled up: a little lower and rounder, the head nestled down (fraction of the size, rig px). */
const CURL_SQUASH_Y = 0.08;
const CURL_WIDEN_X = 0.04;
const CURL_HEAD_BOW_PX = 4;
/** Once inside, the tail is raised a little so it pokes up over the rim beside the head (degrees, negative = more upright). */
const TAIL_RAISE_DEG = -10;
/** Slow sway of the poking tail: one back-and-forth every 3 s at 30 fps, this far to each side (degrees). */
const TAIL_SWAY_PERIOD_FRAMES = 90;
const TAIL_SWAY_DEG = 8;

export interface LaundryJumpPose {
  /** sideways offset of Mochi (rig px) */
  x: number;
  /** height above the ground (rig px, up is positive; negative = settled down inside the basket) */
  lift: number;
  scaleX: number;
  scaleY: number;
  /** leg phase while trotting (null = legs still) */
  step: number | null;
  /** where the eyes look: 1 ahead at the basket (right) .. 0 at the viewer */
  lookX: number;
  /** Mochi is drawn between the back and the front of the basket (from the top of the hop on) */
  insideBasket: boolean;
  /** head bow (rig px, positive = down) */
  headBowPx: number;
  /** eyes shut contentedly */
  eyesShut: boolean;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Gentle ease in and out, 0..1. */
function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

/** Soft start that slows down towards the end, 0..1. */
function easeOut(t: number): number {
  return Math.sin((t * Math.PI) / 2);
}

function lerp(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

const STILL = { step: null, lookX: 1, headBowPx: 0, eyesShut: false } as const;

function trotPose(elapsed: number): LaundryJumpPose {
  const t = clamp01(elapsed / TROT_FRAMES);
  const step = Math.max(0, elapsed) * TROT_STEP_SPEED;
  return {
    ...STILL,
    x: lerp(TROT_START_X_PX, TAKE_OFF_X_PX, t),
    lift: Math.abs(Math.sin(step)) * TROT_BOB_PX,
    scaleX: 1,
    scaleY: 1,
    step,
    insideBasket: false,
  };
}

/** The hop: sideways it arrives early over the basket, so on the way down Mochi drops straight in. */
function jumpPose(elapsed: number): LaundryJumpPose {
  const t = clamp01((elapsed - TROT_FRAMES) / JUMP_FRAMES);
  const arc = Math.sin(t * Math.PI);
  return {
    ...STILL,
    x: lerp(TAKE_OFF_X_PX, LANDING_X_PX, easeOut(t)),
    lift: arc * JUMP_HEIGHT_PX - t * SINK_PX,
    scaleX: 1 - arc * AIR_STRETCH,
    scaleY: 1 + arc * AIR_STRETCH,
    insideBasket: elapsed >= PEAK_FRAME,
  };
}

/** How far Mochi has curled up (0..1), growing softly after landing. */
export function curlProgress(elapsed: number): number {
  return smoothstep(clamp01((elapsed - LANDING_FRAME) / CURL_FRAMES));
}

function settledPose(elapsed: number): LaundryJumpPose {
  const squash = Math.sin(clamp01((elapsed - LANDING_FRAME) / LAND_FRAMES) * Math.PI) * LAND_SQUASH;
  const curl = curlProgress(elapsed);
  return {
    x: LANDING_X_PX,
    lift: -SINK_PX,
    scaleX: 1 + squash + curl * CURL_WIDEN_X,
    scaleY: 1 - squash - curl * CURL_SQUASH_Y,
    step: null,
    lookX: 1 - curl,
    insideBasket: true,
    headBowPx: curl * CURL_HEAD_BOW_PX,
    eyesShut: elapsed >= CURLED_FRAME + CONTENT_DELAY_FRAMES,
  };
}

/** Where Mochi is and how it holds itself, `elapsed` frames after the action started. */
export function laundryJumpPose(elapsed: number): LaundryJumpPose {
  if (elapsed < TROT_FRAMES) return trotPose(elapsed);
  if (elapsed < LANDING_FRAME) return jumpPose(elapsed);
  return settledPose(elapsed);
}

/** Tail swing (degrees): still during the hop, then raised over the rim with a slow sway that grows in softly. */
export function laundryTailWag(elapsed: number): number {
  const sinceLanding = elapsed - LANDING_FRAME;
  if (sinceLanding <= 0) return 0;
  const sway = Math.sin((sinceLanding / TAIL_SWAY_PERIOD_FRAMES) * Math.PI * 2) * TAIL_SWAY_DEG;
  return curlProgress(elapsed) * (TAIL_RAISE_DEG + sway);
}
