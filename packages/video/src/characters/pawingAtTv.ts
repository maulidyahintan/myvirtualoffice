// Motion of Mochi pawing at the TV screen (action 'pawing-at-tv-screen'): Mochi hops in from the right to stand in
// front of the television, rises onto its hind legs and pats the ball on the screen a few times with its front paw,
// then sits back down and tilts its head, puzzled, because the ball can't be caught.
// Pure functions of `elapsed` = frames since the action started, in Mochi's rig coordinates (240×400, floor y≈392).

/** Frames of the hop in front of the TV (0.8 s at 30 fps). */
export const HOP_FRAMES = 24;
/** Frames Mochi takes to rise onto its hind legs. */
const RISE_FRAMES = 18;
/** Frame at which Mochi stands upright and starts patting. */
export const PAT_START_FRAME = HOP_FRAMES + RISE_FRAMES;
/** Number of soft pats on the screen and the frames of one pat. */
export const PAT_COUNT = 3;
export const PAT_FRAMES = 20;
/** Frame at which Mochi starts sitting back down, and how long that takes. */
export const SIT_START_FRAME = PAT_START_FRAME + PAT_COUNT * PAT_FRAMES;
const SIT_FRAMES = 24;
/** Frame at which Mochi sits again and starts tilting its head, and how long the tilt takes to grow in. */
export const PUZZLED_START_FRAME = SIT_START_FRAME + SIT_FRAMES;
const TILT_FRAMES = 20;
/** The question mark fades in over this many frames once Mochi is puzzled. */
const QUESTION_FADE_FRAMES = 15;

/** Mochi starts this far right of its spot in front of the TV (rig px) and hops this high. */
export const HOP_START_X_PX = 110;
const HOP_HEIGHT_PX = 34;
/** Standing on the hind legs: how high the body rises (rig px), how far it leans towards the TV (degrees,
 * negative = towards the left) and how much it stretches (fraction of the height). */
export const STAND_LIFT_PX = 30;
const STAND_LEAN_DEG = -12;
const STAND_STRETCH = 0.08;
/** The raised front paw: how far forward (left, rig px) and up it reaches onto the screen. */
const PAW_REACH_PX = 70;
export const PAW_RAISE_PX = 74;
/** Each pat pulls the paw back and up a little and taps it down onto the screen again (rig px). */
const PAT_PULL_PX = 12;
const PAT_LIFT_PX = 16;
/** Puzzled head tilt once seated (degrees, positive = towards the right). */
export const PUZZLED_TILT_DEG = 16;

export interface PawingAtTvPose {
  /** horizontal shift of the whole cat (rig px) */
  x: number;
  /** height above the floor (rig px, up is positive) */
  lift: number;
  /** lean of the whole body towards the TV (degrees) */
  leanDeg: number;
  /** vertical stretch of the body while standing (1 = normal) */
  scaleY: number;
  /** front paw offset (rig px, dx negative = forward/left, lift up is positive) */
  paw: { dx: number; lift: number };
  /** extra tilt of the head (degrees) */
  headTiltDeg: number;
  /** opacity of the puzzled question mark (0 = hidden) */
  questionOpacity: number;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Gentle ease in and out, 0..1. */
function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

/** How far Mochi stands on its hind legs: 0 = sitting/standing on four paws, 1 = fully upright. */
export function standAmount(elapsed: number): number {
  if (elapsed < SIT_START_FRAME) return smoothstep(clamp01((elapsed - HOP_FRAMES) / RISE_FRAMES));
  return 1 - smoothstep(clamp01((elapsed - SIT_START_FRAME) / SIT_FRAMES));
}

/** Horizontal shift during the hop in front of the TV (rig px), 0 once landed. */
export function hopX(elapsed: number): number {
  return HOP_START_X_PX * (1 - smoothstep(clamp01(elapsed / HOP_FRAMES)));
}

/** Height of the hop arc (rig px). */
function hopLift(elapsed: number): number {
  return Math.sin(clamp01(elapsed / HOP_FRAMES) * Math.PI) * HOP_HEIGHT_PX;
}

/** Soft pat bump 0..1..0 while patting, 0 otherwise. */
function patBump(elapsed: number): number {
  const since = elapsed - PAT_START_FRAME;
  if (since < 0 || since >= PAT_COUNT * PAT_FRAMES) return 0;
  return Math.sin(((since % PAT_FRAMES) / PAT_FRAMES) * Math.PI);
}

/** Front paw: raised onto the screen while standing, pulling back and tapping down for each pat. */
export function pawOffset(elapsed: number): { dx: number; lift: number } {
  const stand = standAmount(elapsed);
  const bump = patBump(elapsed);
  return { dx: -PAW_REACH_PX * stand + PAT_PULL_PX * bump, lift: PAW_RAISE_PX * stand + PAT_LIFT_PX * bump };
}

/** Puzzled head tilt (degrees), growing in softly once Mochi sits again. */
export function puzzledTilt(elapsed: number): number {
  return PUZZLED_TILT_DEG * smoothstep(clamp01((elapsed - PUZZLED_START_FRAME) / TILT_FRAMES));
}

/** Opacity of the question mark above the head, fading in once Mochi is puzzled. */
export function questionOpacity(elapsed: number): number {
  return clamp01((elapsed - PUZZLED_START_FRAME) / QUESTION_FADE_FRAMES);
}

/** How Mochi holds itself, `elapsed` frames after the action started. */
export function pawingAtTvPose(elapsed: number): PawingAtTvPose {
  const stand = standAmount(elapsed);
  return {
    x: hopX(elapsed),
    lift: hopLift(elapsed) + STAND_LIFT_PX * stand,
    leanDeg: STAND_LEAN_DEG * stand,
    scaleY: 1 + STAND_STRETCH * stand,
    paw: pawOffset(elapsed),
    headTiltDeg: puzzledTilt(elapsed),
    questionOpacity: questionOpacity(elapsed),
  };
}

/** The cartoon ball on the TV screen sways gently from side to side (rig px from its centre). */
const SCREEN_BALL_SWAY_PX = 14;
const SCREEN_BALL_PERIOD_FRAMES = 60;
const SCREEN_BALL_BOUNCE_PX = 8;

/** Offset of the ball drawn on the screen: a slow, soft sway with a little bounce. */
export function screenBallOffset(frame: number): { dx: number; dy: number } {
  const phase = (frame / SCREEN_BALL_PERIOD_FRAMES) * Math.PI * 2;
  return { dx: Math.sin(phase) * SCREEN_BALL_SWAY_PX, dy: -Math.abs(Math.sin(phase * 2)) * SCREEN_BALL_BOUNCE_PX };
}
