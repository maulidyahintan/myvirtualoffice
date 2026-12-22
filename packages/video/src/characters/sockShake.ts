// Motion of Mochi shaking a sock off its head (action 'shaking-sock-off-head'): Mochi starts hidden under a blanket
// lying on a sofa seat, the blanket wiggling softly; it crawls out to the right with Mamas's blue sock over its head and
// sits up, then shakes its head side to side in short, funny bursts to get the sock off. The sock lifts a little with
// every burst but always settles back, its floppy toe swinging after the head. Pure functions of `elapsed` = frames since
// the action started, in Mochi's rig coordinates (240×400; Mochi is lifted onto the sofa seat by the drawing).

/** Frames Mochi stays hidden under the wiggling blanket (1 s at 30 fps). */
export const HIDDEN_FRAMES = 30;
/** Frames Mochi takes to crawl out from under the blanket and sit up (1.7 s). */
const CRAWL_FRAMES = 50;
/** Frame at which Mochi sits fully out of the blanket. */
export const EMERGED_FRAME = HIDDEN_FRAMES + CRAWL_FRAMES;
/** One head shake (left and back to the right): 0.6 s at 30 fps. */
const SHAKE_PERIOD_FRAMES = 18;
/** Shakes in one burst, and the still pause after each burst (1 s). */
const SHAKES_PER_BURST = 3;
const BURST_FRAMES = SHAKE_PERIOD_FRAMES * SHAKES_PER_BURST;
const PAUSE_FRAMES = 30;
/** Frames of one burst plus its pause. */
export const SHAKE_CYCLE_FRAMES = BURST_FRAMES + PAUSE_FRAMES;
/** How far the head swings to each side at the height of a burst (degrees). */
export const SHAKE_TILT_DEG = 16;

/** Where Mochi crawls from (hidden under the blanket) and where it sits (rig px sideways). */
export const HIDDEN_X_PX = -110;
export const SEATED_X_PX = 10;
/** Crouched low under the blanket: squashed and a little wider (fraction of the size). */
export const CROUCH_SCALE_Y = 0.55;
const CROUCH_WIDEN_X = 0.1;
/** Leg swing per frame while crawling (radians). */
const CRAWL_STEP_SPEED = 0.35;
/** The body follows the head a little while shaking (rig px per degree of head tilt). */
const BODY_SWAY_PX_PER_DEG = 0.3;
/** The tail swings this many times as far as the head tilts. */
const TAIL_FOLLOW = 0.6;
/** The sock's floppy toe lags behind the head by this many frames and swings this much of its tilt the other way. */
export const TOE_LAG_FRAMES = 4;
export const TOE_FOLLOW = 0.9;
/** How far the sock lifts off the head at the height of a burst before settling back (rig px). */
export const SOCK_LIFT_PX = 6;
/** The blanket lump bobs softly while Mochi wriggles under it: once every 0.7 s, this high (rig px). */
const BLANKET_WIGGLE_PERIOD_FRAMES = 20;
const BLANKET_WIGGLE_PX = 6;

export interface SockShakePose {
  /** sideways offset of Mochi (rig px) */
  x: number;
  scaleX: number;
  scaleY: number;
  /** leg phase while crawling (null = legs still) */
  step: number | null;
  /** where the eyes look: 1 to the right .. 0 at the viewer */
  lookX: number;
  /** side-to-side head shake (degrees, negative = towards the left) */
  headTiltDeg: number;
  /** tail swing following the shake (degrees) */
  tailWagDeg: number;
  /** extra swing of the sock's floppy toe around where it bends (degrees) */
  toeSwingDeg: number;
  /** how far the sock has lifted off the head (rig px, up is positive) */
  sockLiftPx: number;
}

export interface BlanketShape {
  /** how high the blanket is heaped over Mochi: 1 = covering the crouched cat, 0 = lying flat */
  rise: number;
  /** soft bob of the heap while Mochi wriggles under it (rig px, up is positive) */
  wigglePx: number;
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

/** How far Mochi has crawled out from under the blanket (0 hidden .. 1 sitting out). */
export function crawlProgress(elapsed: number): number {
  return smoothstep(clamp01((elapsed - HIDDEN_FRAMES) / CRAWL_FRAMES));
}

/** Frames into the current shaking burst, or null while Mochi isn't shaking (still hidden, crawling or pausing). */
function burstFrame(elapsed: number): number | null {
  const sinceSeated = elapsed - EMERGED_FRAME;
  if (sinceSeated <= 0) return null;
  const inCycle = sinceSeated % SHAKE_CYCLE_FRAMES;
  return inCycle < BURST_FRAMES ? inCycle : null;
}

/** How hard Mochi is shaking right now (0 still .. 1 at the height of a burst), swelling in and fading out softly. */
function shakeStrength(elapsed: number): number {
  const frame = burstFrame(elapsed);
  return frame === null ? 0 : Math.sin((frame / BURST_FRAMES) * Math.PI);
}

/** Head shake (degrees): still until Mochi has sat up, then bursts of side-to-side shakes with pauses in between. */
export function headShake(elapsed: number): number {
  const frame = burstFrame(elapsed);
  if (frame === null) return 0;
  return shakeStrength(elapsed) * Math.sin((frame / SHAKE_PERIOD_FRAMES) * Math.PI * 2) * SHAKE_TILT_DEG;
}

/** Where Mochi is and how it holds itself, `elapsed` frames after the action started. */
export function sockShakePose(elapsed: number): SockShakePose {
  const out = crawlProgress(elapsed);
  const tilt = headShake(elapsed);
  const crawling = elapsed > HIDDEN_FRAMES && elapsed < EMERGED_FRAME;
  return {
    x: lerp(HIDDEN_X_PX, SEATED_X_PX, out) + tilt * BODY_SWAY_PX_PER_DEG,
    scaleX: 1 + (1 - out) * CROUCH_WIDEN_X,
    scaleY: lerp(CROUCH_SCALE_Y, 1, out),
    step: crawling ? (elapsed - HIDDEN_FRAMES) * CRAWL_STEP_SPEED : null,
    lookX: crawling ? 1 : 0,
    headTiltDeg: tilt,
    tailWagDeg: tilt * TAIL_FOLLOW,
    toeSwingDeg: -headShake(elapsed - TOE_LAG_FRAMES) * TOE_FOLLOW,
    sockLiftPx: shakeStrength(elapsed) * SOCK_LIFT_PX,
  };
}

/** Mochi sits on the sofa seat, this far above the floor (rig px). */
export const SEAT_LIFT_PX = 100;
/** The blanket lies on the seat at this height and spans from under the left arm to beyond the hidden cat (rig px). */
export const BLANKET_BASE_Y = 300;
export const BLANKET_LEFT_X = -120;
export const BLANKET_HEAPED_RIGHT_X = 150;
export const BLANKET_FLAT_RIGHT_X = 50;
/** Lift of the curve's control points over the seat: lying flat, and extra when heaped over the cat (rig px). */
const BLANKET_FLAT_LIFT_PX = 16;
const BLANKET_HEAP_LIFT_PX = 230;
/** A cubic curve with both control points at the same height rises this fraction of the way up to them. */
const CUBIC_PEAK_FRACTION = 0.75;

/** Height of the control points of the blanket's top curve (rig px). */
export function blanketControlY(shape: BlanketShape): number {
  return BLANKET_BASE_Y - BLANKET_FLAT_LIFT_PX - shape.rise * BLANKET_HEAP_LIFT_PX - shape.wigglePx;
}

/** Highest point of the blanket (rig px). */
export function blanketTopY(shape: BlanketShape): number {
  return BLANKET_BASE_Y - (BLANKET_BASE_Y - blanketControlY(shape)) * CUBIC_PEAK_FRACTION;
}

/** Right edge of the blanket: far out while heaped over the cat, pulled back once flat (rig px). */
export function blanketRightX(shape: BlanketShape): number {
  return lerp(BLANKET_FLAT_RIGHT_X, BLANKET_HEAPED_RIGHT_X, shape.rise);
}

/** The blanket: heaped and wiggling over the hidden cat, then sinking flat as Mochi crawls out. */
export function blanketShape(elapsed: number): BlanketShape {
  const rise = 1 - crawlProgress(elapsed);
  const wiggle = Math.abs(Math.sin((Math.max(0, elapsed) / BLANKET_WIGGLE_PERIOD_FRAMES) * Math.PI));
  return { rise, wigglePx: wiggle * BLANKET_WIGGLE_PX * rise };
}
