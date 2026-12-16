// Motion of Mochi dashing under a study desk (action 'dashing-under-desk'): Mochi jumps up with fright, dashes
// quickly but smoothly to a wooden study desk, crouches low and slips under it, then lies curled up there and now
// and then leans out a little to peek. Pure functions of `elapsed` = frames since the action started, in Mochi's
// rig coordinates (240×400, floor at y≈392).

/** Frames of the startled jump (0.6 s at 30 fps). */
const STARTLE_FRAMES = 18;
/** Frames of the quick dash up to the edge of the desk (0.8 s at 30 fps). */
const DASH_FRAMES = 24;
/** Frame at which Mochi reaches the desk and starts crouching. */
export const CROUCH_START_FRAME = STARTLE_FRAMES + DASH_FRAMES;
/** Frames of the crouch beside the desk. */
const CROUCH_FRAMES = 10;
/** Frames of the slide from the edge of the desk to the spot under it. */
const SLIDE_FRAMES = 18;
/** From this frame on Mochi lies curled up under the desk. */
export const CURLED_FRAME = CROUCH_START_FRAME + CROUCH_FRAMES + SLIDE_FRAMES;

/** Horizontal offsets of Mochi from its usual place (rig px): beside the desk, at its edge, under it. */
export const START_OFFSET_PX = 230;
export const DESK_EDGE_OFFSET_PX = 130;
export const HIDDEN_OFFSET_PX = -70;

/** Peak height of the startled jump (rig px). */
export const STARTLE_HEIGHT_PX = 36;
/** Leg swing per frame while dashing (radians) and the soft bob of each stride (rig px). */
const DASH_STEP_SPEED = 0.8;
const DASH_BOB_PX = 5;
/** Size of the curled-up body under the desk (low enough to fit below the drawer). */
export const CURLED_SCALE_X = 0.82;
export const CURLED_SCALE_Y = 0.74;
/** How far the head is tucked down into the curled body (rig px). */
export const CURLED_HEAD_BOW_PX = 18;

/** One peek every this many frames (4 s at 30 fps). */
const PEEK_PERIOD_FRAMES = 120;
/** While peeking Mochi leans out to the right, raises and tilts its head and looks out (rig px, degrees). */
export const PEEK_LEAN_PX = 16;
const PEEK_RAISE_PX = 14;
export const PEEK_TILT_DEG = 14;

export interface DeskHidingPose {
  /** Mochi's horizontal shift from its usual place (rig px). */
  x: number;
  /** Height above the floor (rig px, up is positive). */
  lift: number;
  scaleX: number;
  scaleY: number;
  /** Leg phase while dashing (null = legs still). */
  step: number | null;
  /** Mochi has just been startled (wide-eyed, fur puffed up). */
  startled: boolean;
  /** How far the head is bowed down (rig px). */
  headBowPx: number;
  /** Tilt of the head (degrees, positive = towards the right). */
  headTiltDeg: number;
  /** Where the eyes look (-1 = left, 1 = right). */
  lookX: number;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Gentle ease in and out, 0..1. */
function smooth(progress: number): number {
  return progress * progress * (3 - 2 * progress);
}

function lerp(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

const STANDING: Omit<DeskHidingPose, 'x' | 'lift' | 'step' | 'startled' | 'lookX'> = {
  scaleX: 1,
  scaleY: 1,
  headBowPx: 0,
  headTiltDeg: 0,
};

function startlePose(elapsed: number): DeskHidingPose {
  const t = clamp01(elapsed / STARTLE_FRAMES);
  const lift = Math.sin(t * Math.PI) * STARTLE_HEIGHT_PX;
  return { ...STANDING, x: START_OFFSET_PX, lift, step: null, startled: true, lookX: 0 };
}

function dashPose(elapsed: number): DeskHidingPose {
  const running = elapsed - STARTLE_FRAMES;
  const step = running * DASH_STEP_SPEED;
  const x = lerp(START_OFFSET_PX, DESK_EDGE_OFFSET_PX, smooth(running / DASH_FRAMES));
  return { ...STANDING, x, lift: Math.abs(Math.sin(step)) * DASH_BOB_PX, step, startled: false, lookX: -1 };
}

function crouchPose(elapsed: number): DeskHidingPose {
  const crouch = smooth(clamp01((elapsed - CROUCH_START_FRAME) / CROUCH_FRAMES));
  const slide = smooth(clamp01((elapsed - CROUCH_START_FRAME - CROUCH_FRAMES) / SLIDE_FRAMES));
  return {
    x: lerp(DESK_EDGE_OFFSET_PX, HIDDEN_OFFSET_PX, slide),
    lift: 0,
    scaleX: lerp(1, CURLED_SCALE_X, crouch),
    scaleY: lerp(1, CURLED_SCALE_Y, crouch),
    step: null,
    startled: false,
    headBowPx: CURLED_HEAD_BOW_PX * crouch,
    headTiltDeg: 0,
    lookX: -1,
  };
}

/** How far Mochi leans out to peek, 0 (curled up) .. 1 (peeking), easing in and out of each peek. */
export function peekAmount(elapsed: number): number {
  const curled = elapsed - CURLED_FRAME;
  if (curled <= 0) return 0;
  return Math.max(0, Math.sin((curled / PEEK_PERIOD_FRAMES) * Math.PI * 2)) ** 2;
}

function curledPose(elapsed: number): DeskHidingPose {
  const peek = peekAmount(elapsed);
  return {
    x: HIDDEN_OFFSET_PX + PEEK_LEAN_PX * peek,
    lift: 0,
    scaleX: CURLED_SCALE_X,
    scaleY: CURLED_SCALE_Y,
    step: null,
    startled: false,
    headBowPx: CURLED_HEAD_BOW_PX - PEEK_RAISE_PX * peek,
    headTiltDeg: PEEK_TILT_DEG * peek,
    lookX: peek,
  };
}

/** Where Mochi is and how it is posed `elapsed` frames after it was startled. */
export function deskHidingPose(elapsed: number): DeskHidingPose {
  if (elapsed < STARTLE_FRAMES) return startlePose(Math.max(0, elapsed));
  if (elapsed < CROUCH_START_FRAME) return dashPose(elapsed);
  if (elapsed < CURLED_FRAME) return crouchPose(elapsed);
  return curledPose(elapsed);
}
