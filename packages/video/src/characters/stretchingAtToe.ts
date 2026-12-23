// Motion of Mochi stretching and rubbing Mamas's toe (action 'stretching-and-rubbing-toe'): Mochi starts hidden under the
// end of a blanket lying over Mamas's legs, the blanket bobbing softly; it crawls out to the right, then stretches long
// and low with the front paw reaching far out and the tail swishing, walks back to Mamas's bare foot poking out of the
// blanket and slowly rubs its head against the big toe (the toe bends a little each time), and finally curls up asleep
// beside the foot. Pure functions of `elapsed` = frames since the action started, in Mochi's rig coordinates (240×400,
// floor at y≈392).

/** Frames Mochi stays hidden under the bobbing blanket (0.7 s at 30 fps). */
export const HIDDEN_FRAMES = 20;
/** Frames Mochi takes to crawl out from under the blanket (2.3 s). */
const CRAWL_FRAMES = 70;
export const EMERGED_FRAME = HIDDEN_FRAMES + CRAWL_FRAMES;
/** The long stretch: easing into it, holding it, easing out of it (2.5 s in all). */
const STRETCH_EASE_FRAMES = 20;
const STRETCH_HOLD_FRAMES = 35;
const STRETCH_FRAMES = STRETCH_EASE_FRAMES * 2 + STRETCH_HOLD_FRAMES;
export const STRETCH_END_FRAME = EMERGED_FRAME + STRETCH_FRAMES;
/** Walking back to the toe (1 s). */
const WALK_FRAMES = 30;
export const RUB_START_FRAME = STRETCH_END_FRAME + WALK_FRAMES;
/** One slow head rub against the toe (1.3 s), done twice. */
export const RUB_PERIOD_FRAMES = 40;
const RUB_COUNT = 2;
export const CURL_START_FRAME = RUB_START_FRAME + RUB_PERIOD_FRAMES * RUB_COUNT;
/** Settling down and curling up asleep, the awake cat fading softly into the sleeping one (1 s). */
const CURL_FRAMES = 30;
export const ASLEEP_FRAME = CURL_START_FRAME + CURL_FRAMES;

/** Mochi's sideways offset (rig px): hidden under the blanket, stretching, and rubbing the toe. */
export const HIDDEN_X_PX = -220;
export const STRETCH_X_PX = 60;
export const RUB_X_PX = -10;
/** The curled-up sleeping cat lies with its head just beside the foot (rig px sideways). */
export const SLEEP_X_PX = 40;
/** Crouched low under the blanket: squashed and a little wider (fraction of the size). */
export const CROUCH_SCALE_Y = 0.5;
export const CROUCH_WIDEN_X = 0.1;
/** Leg swing per frame while crawling or walking (radians). */
const STEP_SPEED = 0.3;

/** At full stretch: the body this much longer and lower, tipped front-down, the front paw reaching out (rig px). */
export const STRETCH_WIDEN_X = 0.3;
export const STRETCH_LOWER_Y = 0.2;
export const STRETCH_TILT_DEG = -8;
export const STRETCH_PAW_REACH_PX = 40;
const STRETCH_HEAD_BOW_PX = 18;
/** Past this much of the stretch Mochi shuts its eyes, enjoying it. */
const STRETCH_EYES_SHUT_AT = 0.5;
/** Tail swish while stretching: once every second, this far each way (degrees). */
const SWISH_PERIOD_FRAMES = 30;
export const SWISH_DEG = 22;

/** Rubbing: crouched a little, the head bowed to the toe's height, leaning into it up to this far (rig px, degrees). */
export const RUB_SCALE_Y = 0.85;
export const RUB_HEAD_BOW_PX = 55;
const RUB_SETTLE_FRAMES = 15;
export const RUB_TILT_DEG = 14;
const RUB_PUSH_PX = 4;
/** A gentle, content tail wave while rubbing (degrees). */
const RUB_TAIL_DEG = 8;
/** The toe bends back this far at the height of a rub (degrees). */
export const TOE_BEND_DEG = 10;

/** Mamas's big toe, poking up out of the blanket's right end (rig px). */
export const TOE = { x: 50, y: 328, radius: 9 } as const;

/**
 * The blanket lies over Mamas's legs from far left to its right end (rig px); its top is a cubic curve whose two
 * control points sit at one height: high over the hidden crouched cat, low once the cat is out (just the legs).
 */
export const BLANKET_LEFT = { x: -260, y: 322 } as const;
export const BLANKET_RIGHT = { x: 20, y: 340 } as const;
const BLANKET_HEAPED_CONTROL_Y = 200;
const BLANKET_FLAT_CONTROL_Y = 310;
/** The heap bobs softly over the wriggling cat: once every 0.7 s, this high (rig px). */
const BLANKET_WIGGLE_PERIOD_FRAMES = 20;
const BLANKET_WIGGLE_PX = 5;

export interface PawReach {
  dx: number;
  lift: number;
}

export interface StretchAtToePose {
  /** sideways offset of Mochi (rig px) */
  x: number;
  scaleX: number;
  scaleY: number;
  /** tip of the whole body around the front paw (degrees, negative = front down) */
  bodyTiltDeg: number;
  /** leg phase while crawling or walking (null = legs still) */
  step: number | null;
  /** where the eyes look: 1 right, -1 left, 0 at the viewer */
  lookX: number;
  eyesShut: boolean;
  /** bow of the head (rig px, positive = down) */
  headBowPx: number;
  /** tilt of the head (degrees, negative = towards the left, i.e. into the toe) */
  headTiltDeg: number;
  tailWagDeg: number;
  frontPaw: PawReach;
  /** how far Mochi has curled up asleep: 0 awake .. 1 sound asleep (cross-fades the two drawings) */
  asleep: number;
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

/** Eased progress (0..1) through a phase starting at `start` and lasting `frames`. */
function phase(elapsed: number, start: number, frames: number): number {
  return smoothstep(clamp01((elapsed - start) / frames));
}

/** How deep into the stretch Mochi is (0 standing .. 1 fully stretched): eases in, holds, eases out. */
export function stretchAmount(elapsed: number): number {
  const into = phase(elapsed, EMERGED_FRAME, STRETCH_EASE_FRAMES);
  const outOf = phase(elapsed, STRETCH_END_FRAME - STRETCH_EASE_FRAMES, STRETCH_EASE_FRAMES);
  return into - outOf;
}

/** One slow rub cycle (0 .. 1 leaning fully into the toe .. 0), or 0 outside the rubbing. */
export function rubWave(elapsed: number): number {
  if (elapsed < RUB_START_FRAME || elapsed > CURL_START_FRAME) return 0;
  const angle = ((elapsed - RUB_START_FRAME) / RUB_PERIOD_FRAMES) * Math.PI * 2;
  return (1 - Math.cos(angle)) / 2;
}

/** How far Mamas's big toe bends back as Mochi's head rubs against it (degrees). */
export function toeBendDeg(elapsed: number): number {
  return rubWave(elapsed) * TOE_BEND_DEG;
}

/** How far Mochi has settled into the low rubbing crouch (0 .. 1). */
function rubSettle(elapsed: number): number {
  return phase(elapsed, RUB_START_FRAME, RUB_SETTLE_FRAMES);
}

/** Sideways offset (rig px): crawls out, stretches in place, walks back to the toe, leans into it while rubbing. */
function positionX(elapsed: number): number {
  const crawled = lerp(HIDDEN_X_PX, STRETCH_X_PX, phase(elapsed, HIDDEN_FRAMES, CRAWL_FRAMES));
  const walked = lerp(0, RUB_X_PX - STRETCH_X_PX, phase(elapsed, STRETCH_END_FRAME, WALK_FRAMES));
  return crawled + walked - rubWave(elapsed) * RUB_PUSH_PX;
}

/** Leg phase while moving (null = legs still). */
function legStep(elapsed: number): number | null {
  const crawling = elapsed > HIDDEN_FRAMES && elapsed < EMERGED_FRAME;
  const walking = elapsed > STRETCH_END_FRAME && elapsed < RUB_START_FRAME;
  return crawling || walking ? elapsed * STEP_SPEED : null;
}

/** Where the eyes look: right while crawling out, at the viewer while stretching, left towards the toe after. */
function lookDirection(elapsed: number): number {
  if (elapsed < EMERGED_FRAME) return 1;
  return elapsed > STRETCH_END_FRAME ? -1 : 0;
}

/** Tail: swishing while stretching, a gentle content wave while rubbing. */
function tailWag(elapsed: number): number {
  const swish = Math.sin((elapsed / SWISH_PERIOD_FRAMES) * Math.PI * 2);
  return swish * (SWISH_DEG * stretchAmount(elapsed) + RUB_TAIL_DEG * rubSettle(elapsed));
}

/** Where Mochi is and how it holds itself, `elapsed` frames after the action started. */
export function stretchAtToePose(elapsed: number): StretchAtToePose {
  const out = phase(elapsed, HIDDEN_FRAMES, CRAWL_FRAMES);
  const stretch = stretchAmount(elapsed);
  const settle = rubSettle(elapsed);
  return {
    x: positionX(elapsed),
    scaleX: 1 + (1 - out) * CROUCH_WIDEN_X + stretch * STRETCH_WIDEN_X,
    scaleY: lerp(CROUCH_SCALE_Y, 1, out) - stretch * STRETCH_LOWER_Y - settle * (1 - RUB_SCALE_Y),
    bodyTiltDeg: stretch * STRETCH_TILT_DEG,
    step: legStep(elapsed),
    lookX: lookDirection(elapsed),
    eyesShut: stretch > STRETCH_EYES_SHUT_AT || elapsed >= RUB_START_FRAME,
    headBowPx: stretch * STRETCH_HEAD_BOW_PX + settle * RUB_HEAD_BOW_PX,
    headTiltDeg: -rubWave(elapsed) * RUB_TILT_DEG,
    tailWagDeg: tailWag(elapsed),
    frontPaw: { dx: -stretch * STRETCH_PAW_REACH_PX, lift: 0 },
    asleep: phase(elapsed, CURL_START_FRAME, CURL_FRAMES),
  };
}

/** Height of the blanket curve's control points: heaped and bobbing over the hidden cat, sinking as it crawls out. */
export function blanketControlY(elapsed: number): number {
  const rise = 1 - phase(elapsed, HIDDEN_FRAMES, CRAWL_FRAMES);
  const wiggle = Math.abs(Math.sin((Math.max(0, elapsed) / BLANKET_WIGGLE_PERIOD_FRAMES) * Math.PI));
  return lerp(BLANKET_FLAT_CONTROL_Y, BLANKET_HEAPED_CONTROL_Y, rise) - wiggle * BLANKET_WIGGLE_PX * rise;
}
