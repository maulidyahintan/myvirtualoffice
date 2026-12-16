// Motion of Mochi falling into a puddle (action 'falling-into-puddle'): a little frog hops in and sits in front of
// Mochi, Mochi startles and leaps backwards in a funny arc, lands softly in a shallow puddle behind it (a small
// splash of drops), then shakes its body dry while the frog hops away. Pure functions of `elapsed` = frames since
// the action started, in Mochi's rig coordinates (240×400, floor at y≈392; the frog comes from the left, the
// puddle lies on the right).

/** Frames of each little frog hop (0.4 s at 30 fps). */
export const FROG_HOP_FRAMES = 12;
/** Hops the frog takes to arrive in front of Mochi, and to leave again. */
const FROG_HOPS_IN = 2;
const FROG_HOPS_OUT = 3;
/** Frame at which the frog sits in front of Mochi. */
export const FROG_ARRIVES_FRAME = FROG_HOP_FRAMES * FROG_HOPS_IN;
/** Frame at which Mochi startles and leaps back. */
export const LEAP_START_FRAME = 30;
/** Frames Mochi is in the air (0.7 s at 30 fps). */
const LEAP_FRAMES = 21;
/** Frame at which Mochi lands in the puddle and the water splashes. */
export const SPLASH_FRAME = LEAP_START_FRAME + LEAP_FRAMES;
/** Frames Mochi sits still in the water before shaking itself. */
const SETTLE_FRAMES = 18;
/** Frame at which Mochi starts shaking its body, and how long the shake lasts (1.5 s at 30 fps). */
export const SHAKE_START_FRAME = SPLASH_FRAME + SETTLE_FRAMES;
export const SHAKE_FRAMES = 45;
/** Frame at which the frog hops away, and the frame it is out of sight. */
export const FROG_LEAVES_FRAME = SHAKE_START_FRAME + FROG_HOP_FRAMES;
export const FROG_GONE_FRAME = FROG_LEAVES_FRAME + FROG_HOP_FRAMES * FROG_HOPS_OUT;

/** Frog path (rig px, centre of the frog): from off to the left, to in front of Mochi, then away to the left. */
const FROG_START_X_PX = -60;
export const FROG_SIT_X_PX = 50;
const FROG_END_X_PX = -150;
/** Height of each frog hop (rig px). */
const FROG_HOP_HEIGHT_PX = 26;

/** Where Mochi lands, as an offset from its start (rig px); the puddle is centred under that spot. */
export const LANDING_X_PX = 110;
/** Peak height of the startled leap (rig px). */
const LEAP_HEIGHT_PX = 55;
/** Mochi leans back, away from the frog, while in the air (degrees, positive = top to the right). */
const LEAP_TILT_DEG = 12;
/** How far Mochi sinks into the shallow water (rig px). */
const SINK_PX = 6;
/** Soft squash on landing (fraction of the size). */
const LAND_SQUASH = 0.1;
/** Frames the landing squash takes. */
const LAND_FRAMES = 12;
/** Body shake: one wiggle every 1/3 s at 30 fps, at most this far to each side (degrees). */
const SHAKE_PERIOD_FRAMES = 10;
const SHAKE_DEG = 7;

/** Splash on landing: drops fly up and out for this long (frames), this high and this far (rig px). */
const SPLASH_FRAMES = 22;
const SPLASH_HEIGHT_PX = 46;
const SPLASH_SPREAD_PX = 70;
/** Sideways direction of each splash drop (-1 left .. 1 right) and its relative height. */
const SPLASH_DROPS = [
  { dir: -1, rise: 0.7 },
  { dir: -0.6, rise: 1 },
  { dir: -0.25, rise: 0.85 },
  { dir: 0.25, rise: 0.9 },
  { dir: 0.6, rise: 1 },
  { dir: 1, rise: 0.65 },
] as const;
const SPLASH_DROP_RADIUS_PX = 6;
/** Drops flung off the fur while shaking: a new pair every this many frames, flying this far (rig px). */
const FLING_PERIOD_FRAMES = 15;
const FLING_DISTANCE_PX = 60;
const FLING_RISE_PX = 22;
const FLING_DROP_RADIUS_PX = 4;
/** Height on Mochi's body the flung drops start from (rig y). */
const FLING_START_Y = 320;
/** Centre of Mochi's rig (x) and the floor (y). */
const RIG_CENTER_X = 120;
const FLOOR_Y = 392;

export interface PuddleFallPose {
  /** sideways offset of Mochi (rig px) */
  x: number;
  /** height above the ground (rig px, up is positive; negative = sunk into the water) */
  lift: number;
  /** lean of the whole body (degrees) */
  tiltDeg: number;
  scaleX: number;
  scaleY: number;
  /** where the eyes look: -1 at the frog (left) .. 1 right */
  lookX: number;
  /** fur puffed up with fright */
  startled: boolean;
  /** Mochi is sitting in the puddle */
  inWater: boolean;
}

export interface FrogPose {
  x: number;
  /** height above the ground (rig px) */
  lift: number;
  /** -1 facing left, 1 facing right */
  facing: -1 | 1;
  visible: boolean;
}

export interface WaterDrop {
  x: number;
  y: number;
  r: number;
  opacity: number;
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

function waitingPose(elapsed: number): PuddleFallPose {
  const notice = smoothstep(clamp01(elapsed / FROG_ARRIVES_FRAME));
  return { x: 0, lift: 0, tiltDeg: 0, scaleX: 1, scaleY: 1, lookX: -notice, startled: false, inWater: false };
}

function leapPose(elapsed: number): PuddleFallPose {
  const t = clamp01((elapsed - LEAP_START_FRAME) / LEAP_FRAMES);
  const arc = Math.sin(t * Math.PI);
  return {
    x: lerp(0, LANDING_X_PX, smoothstep(t)),
    lift: arc * LEAP_HEIGHT_PX,
    tiltDeg: arc * LEAP_TILT_DEG,
    scaleX: 1,
    scaleY: 1,
    lookX: -1,
    startled: true,
    inWater: false,
  };
}

function inWaterPose(elapsed: number): PuddleFallPose {
  const sinceLanding = elapsed - SPLASH_FRAME;
  const squash = Math.sin(clamp01(sinceLanding / LAND_FRAMES) * Math.PI) * LAND_SQUASH;
  return {
    x: LANDING_X_PX,
    lift: -SINK_PX * smoothstep(clamp01(sinceLanding / LAND_FRAMES)),
    tiltDeg: shakeAngle(elapsed),
    scaleX: 1 + squash,
    scaleY: 1 - squash,
    lookX: -1,
    startled: elapsed < SHAKE_START_FRAME,
    inWater: true,
  };
}

/** Where Mochi is and how it holds itself, `elapsed` frames after the action started. */
export function puddleFallPose(elapsed: number): PuddleFallPose {
  if (elapsed < LEAP_START_FRAME) return waitingPose(elapsed);
  if (elapsed < SPLASH_FRAME) return leapPose(elapsed);
  return inWaterPose(elapsed);
}

/** Body wiggle while shaking dry (degrees): grows in softly and settles again; 0 outside the shake. */
export function shakeAngle(elapsed: number): number {
  const since = elapsed - SHAKE_START_FRAME;
  if (since <= 0 || since >= SHAKE_FRAMES) return 0;
  const envelope = Math.sin((since / SHAKE_FRAMES) * Math.PI);
  return Math.sin((since / SHAKE_PERIOD_FRAMES) * Math.PI * 2) * SHAKE_DEG * envelope;
}

/** Position along a row of equal little hops from `fromX` to `toX`. */
function hopAlong(since: number, fromX: number, toX: number, hops: number): { x: number; lift: number } {
  const total = hops * FROG_HOP_FRAMES;
  const t = clamp01(since / total);
  const inHop = (Math.min(since, total) % FROG_HOP_FRAMES) / FROG_HOP_FRAMES;
  const lift = since >= total ? 0 : Math.sin(inHop * Math.PI) * FROG_HOP_HEIGHT_PX;
  return { x: lerp(fromX, toX, t), lift };
}

/** The little frog: hops in from the left, sits in front of Mochi, then hops away to the left. */
export function frogPose(elapsed: number): FrogPose {
  if (elapsed < FROG_LEAVES_FRAME) {
    return { ...hopAlong(Math.max(0, elapsed), FROG_START_X_PX, FROG_SIT_X_PX, FROG_HOPS_IN), facing: 1, visible: true };
  }
  const away = hopAlong(elapsed - FROG_LEAVES_FRAME, FROG_SIT_X_PX, FROG_END_X_PX, FROG_HOPS_OUT);
  return { ...away, facing: -1, visible: elapsed < FROG_GONE_FRAME };
}

/** Drops splashing up out of the puddle right after Mochi lands (empty before and after). */
export function splashDrops(elapsed: number): WaterDrop[] {
  const since = elapsed - SPLASH_FRAME;
  if (since < 0 || since >= SPLASH_FRAMES) return [];
  const p = since / SPLASH_FRAMES;
  const centerX = RIG_CENTER_X + LANDING_X_PX;
  return SPLASH_DROPS.map(({ dir, rise }) => ({
    x: centerX + dir * SPLASH_SPREAD_PX * p,
    y: FLOOR_Y - Math.sin(p * Math.PI) * SPLASH_HEIGHT_PX * rise,
    r: SPLASH_DROP_RADIUS_PX,
    opacity: 1 - p,
  }));
}

/** Drops flung off the fur to both sides while Mochi shakes itself (empty outside the shake). */
export function flungDrops(elapsed: number): WaterDrop[] {
  const since = elapsed - SHAKE_START_FRAME;
  if (since < 0 || since >= SHAKE_FRAMES) return [];
  const p = (since % FLING_PERIOD_FRAMES) / FLING_PERIOD_FRAMES;
  const centerX = RIG_CENTER_X + LANDING_X_PX;
  return [-1, 1].map((dir) => ({
    x: centerX + dir * (FLING_DISTANCE_PX + FLING_DISTANCE_PX * p),
    y: FLING_START_Y - Math.sin(p * Math.PI) * FLING_RISE_PX + p * FLING_RISE_PX,
    r: FLING_DROP_RADIUS_PX,
    opacity: Math.sin(p * Math.PI),
  }));
}
