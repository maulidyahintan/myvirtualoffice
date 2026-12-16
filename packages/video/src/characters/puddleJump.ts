// Motion of Mochi jumping over a puddle (action 'jumping-over-puddle'): a short trot up to a small puddle on the
// ground, one light arcing hop over it, a soft landing on the far side, then Mochi looks back at the puddle while
// its tail wags gently. Pure functions of `elapsed` = frames since the action started, in Mochi's rig
// coordinates (240×400; the puddle lies in the middle, Mochi moves from left to right).

/** Frames of the little trot up to the puddle (1 s at 30 fps). */
export const TROT_FRAMES = 30;
/** Frames Mochi is in the air over the puddle (0.8 s at 30 fps). */
export const JUMP_FRAMES = 24;
/** Frames of the soft squash after landing. */
const LAND_FRAMES = 12;
/** Frames the head takes to turn back towards the puddle. */
const LOOK_BACK_FRAMES = 15;
/** Frame at which Mochi lands on the far side. */
export const LANDING_FRAME = TROT_FRAMES + JUMP_FRAMES;

/** Where the trot starts, where Mochi takes off and where it lands (rig px; 0 = right above the puddle). */
const TROT_START_X_PX = -260;
const TAKE_OFF_X_PX = -130;
const LANDING_X_PX = 130;
/** Peak height of the light hop (rig px). */
const JUMP_HEIGHT_PX = 70;
/** Leg swing per frame while trotting (radians) and the small bob of each step (rig px). */
const TROT_STEP_SPEED = 0.45;
const TROT_BOB_PX = 4;
/** Gentle stretch in the air and squash on landing (fraction of the size). */
const AIR_STRETCH = 0.05;
const LAND_SQUASH = 0.08;
/** Head tilt while looking back over the shoulder at the puddle (degrees, negative = towards the left). */
const LOOK_BACK_TILT_DEG = -12;
/** Slow tail wag after landing: one back-and-forth every 1.5 s at 30 fps, this far to each side (degrees). */
const TAIL_WAG_PERIOD_FRAMES = 45;
const TAIL_WAG_DEG = 14;
/** Frames the tail wag takes to grow to full size. */
const TAIL_WAG_RAMP_FRAMES = 20;

export interface PuddleJumpPose {
  /** sideways offset of Mochi (rig px) */
  x: number;
  /** height above the ground (rig px, up is positive) */
  lift: number;
  scaleX: number;
  scaleY: number;
  /** leg phase while trotting (null = legs still) */
  step: number | null;
  /** where the eyes look: -1 back at the puddle (left) .. 1 ahead (right) */
  lookX: number;
  /** head tilt (degrees) */
  headTiltDeg: number;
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

function trotPose(elapsed: number): PuddleJumpPose {
  const t = clamp01(elapsed / TROT_FRAMES);
  const step = Math.max(0, elapsed) * TROT_STEP_SPEED;
  return {
    x: lerp(TROT_START_X_PX, TAKE_OFF_X_PX, t),
    lift: Math.abs(Math.sin(step)) * TROT_BOB_PX,
    scaleX: 1,
    scaleY: 1,
    step,
    lookX: 1,
    headTiltDeg: 0,
  };
}

function jumpPose(elapsed: number): PuddleJumpPose {
  const t = clamp01((elapsed - TROT_FRAMES) / JUMP_FRAMES);
  const arc = Math.sin(t * Math.PI);
  return {
    x: lerp(TAKE_OFF_X_PX, LANDING_X_PX, t),
    lift: arc * JUMP_HEIGHT_PX,
    scaleX: 1 - arc * AIR_STRETCH,
    scaleY: 1 + arc * AIR_STRETCH,
    step: null,
    lookX: 1,
    headTiltDeg: 0,
  };
}

function landedPose(elapsed: number): PuddleJumpPose {
  const sinceLanding = elapsed - LANDING_FRAME;
  const squash = Math.sin(clamp01(sinceLanding / LAND_FRAMES) * Math.PI) * LAND_SQUASH;
  const turn = smoothstep(clamp01((sinceLanding - LAND_FRAMES) / LOOK_BACK_FRAMES));
  return {
    x: LANDING_X_PX,
    lift: 0,
    scaleX: 1 + squash,
    scaleY: 1 - squash,
    step: null,
    lookX: lerp(1, -1, turn),
    headTiltDeg: turn * LOOK_BACK_TILT_DEG,
  };
}

/** Where Mochi is and how it holds itself, `elapsed` frames after the action started. */
export function puddleJumpPose(elapsed: number): PuddleJumpPose {
  if (elapsed < TROT_FRAMES) return trotPose(elapsed);
  if (elapsed < LANDING_FRAME) return jumpPose(elapsed);
  return landedPose(elapsed);
}

/** Tail wag (degrees): still until Mochi has landed and looked back, then a slow swing that grows in softly. */
export function puddleTailWag(elapsed: number): number {
  const wagStart = LANDING_FRAME + LAND_FRAMES;
  const sinceStart = elapsed - wagStart;
  if (sinceStart <= 0) return 0;
  const ramp = smoothstep(clamp01(sinceStart / TAIL_WAG_RAMP_FRAMES));
  return Math.sin((sinceStart / TAIL_WAG_PERIOD_FRAMES) * Math.PI * 2) * TAIL_WAG_DEG * ramp;
}
