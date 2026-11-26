// Motion of Mochi chasing a leaf over the fence (action 'chasing-leaf-over-fence'): a dry leaf blows in from the
// left, floats up over a low wooden fence and drifts away behind it; Mochi runs after it on the near side, hops
// lightly through an open gap in the fence, lands softly on the far side and keeps running after the leaf, getting
// smaller and higher (further away) until it fades out in the distance. Pure functions of `elapsed` = frames since
// the action started, in Mochi's rig coordinates (240×400; Mochi moves from left to right, x = sideways offset).

/** Frames of the run up to the gap in the fence (1.5 s at 30 fps). */
export const RUN_UP_FRAMES = 45;
/** Frames Mochi is in the air through the gap (0.8 s at 30 fps). */
export const JUMP_FRAMES = 24;
/** Frame at which Mochi is halfway through the gap and passes to the far side of the fence. */
export const THROUGH_GAP_FRAME = RUN_UP_FRAMES + JUMP_FRAMES / 2;
/** Frame at which Mochi lands on the far side. */
export const LANDING_FRAME = RUN_UP_FRAMES + JUMP_FRAMES;
/** Frames of the soft squash after landing. */
const LAND_FRAMES = 12;
/** Frames of the run away into the distance (3 s at 30 fps). */
export const RUN_AWAY_FRAMES = 90;
/** Frame at which Mochi starts running away, and the frame it has gone. */
const RUN_AWAY_START_FRAME = LANDING_FRAME + LAND_FRAMES;
export const GONE_FRAME = RUN_AWAY_START_FRAME + RUN_AWAY_FRAMES;
/** Frames over which Mochi fades out at the very end of the run. */
const FADE_OUT_FRAMES = 30;

/** Where the run starts, where Mochi takes off, lands and ends up (rig px; 0 = right in the gap). */
const RUN_START_X_PX = -280;
const TAKE_OFF_X_PX = -120;
const LANDING_X_PX = 130;
const FAR_X_PX = 420;
/** Peak height of the hop through the gap, clearing the low bottom rail (rig px). */
const JUMP_HEIGHT_PX = 60;
/** Leg swing per frame while running (radians) and the small bob of each step (rig px). */
const RUN_STEP_SPEED = 0.5;
const RUN_BOB_PX = 4;
/** Gentle stretch in the air and squash on landing (fraction of the size). */
const AIR_STRETCH = 0.05;
const LAND_SQUASH = 0.08;

/** How far away Mochi already is when it lands behind the fence (0 = near side, 1 = far away). */
const LANDED_DEPTH = 0.15;
/** Size and lift of Mochi when it is far away (fraction of its size, rig px up). */
const FAR_SCALE = 0.55;
const FAR_RISE_PX = 50;

/** The leaf: where it starts, how fast the wind blows it (rig px, px per frame) and its glide height (rig y). */
const LEAF_START_X_PX = -100;
const LEAF_SPEED_PX_PER_FRAME = 5;
const LEAF_GLIDE_Y = 320;
/** Where the leaf crosses the top of the fence, how high it floats over it and how wide the rise is (rig px). */
export const LEAF_CROSS_X_PX = 120;
const LEAF_FENCE_LIFT_PX = 85;
const LEAF_LIFT_RANGE_PX = 170;
/** Soft flutter of the leaf in the wind: one bob every 1.3 s at 30 fps, this high (rig px) and this rocking (deg). */
const LEAF_FLUTTER_FRAMES = 40;
const LEAF_FLUTTER_PX = 8;
const LEAF_ROCK_DEG = 30;
/** How far the leaf drifts away behind the fence before it has gone (rig px past the fence). */
const LEAF_FAR_DISTANCE_PX = 360;
const LEAF_FAR_SCALE = 0.5;
const LEAF_FAR_RISE_PX = 60;

const FULL_TURN = 2 * Math.PI;

export interface FenceChasePose {
  /** sideways offset of Mochi (rig px) */
  x: number;
  /** height above the ground (rig px, up is positive), including the rise of being far away */
  lift: number;
  scaleX: number;
  scaleY: number;
  /** leg phase while running (null = legs still) */
  step: number | null;
  opacity: number;
  /** true once Mochi has passed through the gap and is drawn behind the fence */
  behindFence: boolean;
}

export interface FenceLeafPose {
  /** centre of the leaf (rig px) */
  x: number;
  y: number;
  /** rocking of the leaf (degrees) */
  rotate: number;
  scale: number;
  opacity: number;
  /** true once the leaf has floated over the top of the fence */
  behindFence: boolean;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Gentle ease in and out, 0..1. */
function smoothstep(progress: number): number {
  const t = clamp01(progress);
  return t * t * (3 - 2 * t);
}

function lerp(from: number, to: number, progress: number): number {
  return from + (to - from) * progress;
}

/** How far away Mochi is: 0 on the near side, LANDED_DEPTH on landing, 1 at the end of the run away. */
function mochiDepth(elapsed: number): number {
  if (elapsed < RUN_UP_FRAMES) return 0;
  if (elapsed < RUN_AWAY_START_FRAME) return smoothstep((elapsed - RUN_UP_FRAMES) / JUMP_FRAMES) * LANDED_DEPTH;
  return lerp(LANDED_DEPTH, 1, smoothstep((elapsed - RUN_AWAY_START_FRAME) / RUN_AWAY_FRAMES));
}

function runBob(step: number): number {
  return Math.abs(Math.sin(step)) * RUN_BOB_PX;
}

function runUpPose(elapsed: number): Omit<FenceChasePose, 'opacity' | 'behindFence'> {
  const step = Math.max(0, elapsed) * RUN_STEP_SPEED;
  return { x: lerp(RUN_START_X_PX, TAKE_OFF_X_PX, clamp01(elapsed / RUN_UP_FRAMES)), lift: runBob(step), scaleX: 1, scaleY: 1, step };
}

function jumpPose(elapsed: number): Omit<FenceChasePose, 'opacity' | 'behindFence'> {
  const t = clamp01((elapsed - RUN_UP_FRAMES) / JUMP_FRAMES);
  const arc = Math.sin(t * Math.PI);
  return { x: lerp(TAKE_OFF_X_PX, LANDING_X_PX, t), lift: arc * JUMP_HEIGHT_PX, scaleX: 1 - arc * AIR_STRETCH, scaleY: 1 + arc * AIR_STRETCH, step: null };
}

function landPose(elapsed: number): Omit<FenceChasePose, 'opacity' | 'behindFence'> {
  const squash = Math.sin(clamp01((elapsed - LANDING_FRAME) / LAND_FRAMES) * Math.PI) * LAND_SQUASH;
  return { x: LANDING_X_PX, lift: 0, scaleX: 1 + squash, scaleY: 1 - squash, step: null };
}

function runAwayPose(elapsed: number): Omit<FenceChasePose, 'opacity' | 'behindFence'> {
  const sinceStart = elapsed - RUN_AWAY_START_FRAME;
  const step = sinceStart * RUN_STEP_SPEED;
  const t = clamp01(sinceStart / RUN_AWAY_FRAMES);
  return { x: lerp(LANDING_X_PX, FAR_X_PX, t), lift: runBob(step), scaleX: 1, scaleY: 1, step };
}

function movePose(elapsed: number): Omit<FenceChasePose, 'opacity' | 'behindFence'> {
  if (elapsed < RUN_UP_FRAMES) return runUpPose(elapsed);
  if (elapsed < LANDING_FRAME) return jumpPose(elapsed);
  if (elapsed < RUN_AWAY_START_FRAME) return landPose(elapsed);
  return runAwayPose(elapsed);
}

/** Where Mochi is and how it holds itself, `elapsed` frames after the action started. */
export function fenceChasePose(elapsed: number): FenceChasePose {
  const move = movePose(elapsed);
  const depth = mochiDepth(elapsed);
  const size = lerp(1, FAR_SCALE, depth);
  return {
    ...move,
    lift: move.lift + depth * FAR_RISE_PX,
    scaleX: move.scaleX * size,
    scaleY: move.scaleY * size,
    opacity: 1 - smoothstep((elapsed - (GONE_FRAME - FADE_OUT_FRAMES)) / FADE_OUT_FRAMES),
    behindFence: elapsed >= THROUGH_GAP_FRAME,
  };
}

/** 1 right above the fence, easing softly down to 0 further than LEAF_LIFT_RANGE_PX away from it. */
function fenceRise(x: number): number {
  const distance = Math.abs(x - LEAF_CROSS_X_PX);
  if (distance >= LEAF_LIFT_RANGE_PX) return 0;
  return (1 + Math.cos((distance / LEAF_LIFT_RANGE_PX) * Math.PI)) / 2;
}

/** The dry leaf blown along by the wind, rising over the fence and drifting away behind it. */
export function fenceLeafPose(elapsed: number): FenceLeafPose {
  const x = LEAF_START_X_PX + Math.max(0, elapsed) * LEAF_SPEED_PX_PER_FRAME;
  const flutter = (elapsed / LEAF_FLUTTER_FRAMES) * FULL_TURN;
  const far = clamp01((x - LEAF_CROSS_X_PX) / LEAF_FAR_DISTANCE_PX);
  return {
    x,
    y: LEAF_GLIDE_Y - fenceRise(x) * LEAF_FENCE_LIFT_PX - smoothstep(far) * LEAF_FAR_RISE_PX + Math.sin(flutter) * LEAF_FLUTTER_PX,
    rotate: Math.cos(flutter) * LEAF_ROCK_DEG,
    scale: lerp(1, LEAF_FAR_SCALE, smoothstep(far)),
    opacity: 1 - smoothstep(far),
    behindFence: x >= LEAF_CROSS_X_PX,
  };
}
