// Motion of Mochi sliding down a playground slide and tumbling in the sand (action 'sliding-and-tumbling-in-sand'):
// Mochi perches at the top of the chute and spreads all four legs wide, slides down faster and faster, shoots off the
// end into the sand pit and tumbles once head over heels, its fur ruffled and sandy, then sits up and shakes its head.
// Pure functions of `elapsed` = frames since the action started, in Mochi's rig coordinates (240×400, floor at y≈392).

/** Top and bottom end of the chute's surface (rig px); the slide stands to the left of where Mochi ends up. */
export const CHUTE_TOP = { x: -200, y: 200 } as const;
export const CHUTE_BOTTOM = { x: 20, y: 372 } as const;
/** Mochi rotates around the middle of its whole figure (rig px), so it never sinks deep into the sand. */
export const ROLL_PIVOT = { x: 120, y: 276 } as const;
/** Distance from the pivot down to Mochi's bottom (rig px). */
const PIVOT_TO_BOTTOM_PX = 116;

/** Frames perched at the top while the legs spread out (0.5 s at 30 fps). */
const PERCH_FRAMES = 15;
/** Frames of the slide down the chute (1.2 s). */
const SLIDE_FRAMES = 36;
export const SLIDE_START_FRAME = PERCH_FRAMES;
/** Frame Mochi leaves the end of the chute and starts tumbling in the sand. */
export const TUMBLE_START_FRAME = SLIDE_START_FRAME + SLIDE_FRAMES;
/** Frames of the head-over-heels tumble (1.5 s, slow enough to stay soft). */
const TUMBLE_FRAMES = 45;
export const SIT_FRAME = TUMBLE_START_FRAME + TUMBLE_FRAMES;
/** A short dazed pause sitting in the sand before the head shake. */
const DAZED_FRAMES = 18;
export const HEAD_SHAKE_START_FRAME = SIT_FRAME + DAZED_FRAMES;
export const HEAD_SHAKE_FRAMES = 54;

/** One full turn of the tumble (degrees). */
const FULL_TURN_DEG = 360;
/** Small hop of the tumble as Mochi bounces over in the sand (rig px). */
const TUMBLE_HOP_PX = 14;
/** The legs pull back in during this first part of the tumble (fraction), curling Mochi into a ball. */
const LEGS_TUCK_PART = 0.3;
/** The fur ruffles up during this part of the tumble (fractions from..to). */
const RUFFLE_FROM = 0.3;
const RUFFLE_TO = 0.9;
/** Head shake: at most this far to each side (degrees), one shake every this many frames. */
const HEAD_SHAKE_DEG = 14;
const HEAD_SHAKE_PERIOD_FRAMES = 14;
/** Sand puffs: one on landing, lasting this long (frames), spreading this far (rig px). */
const PUFF_FRAMES = 30;
const PUFF_SPREAD_PX = 60;

export interface SlideTumblePose {
  /** sideways shift of the whole cat (rig px) */
  x: number;
  /** height shift of the whole cat (rig px, up is positive) */
  lift: number;
  /** rotation of the whole cat around ROLL_PIVOT (degrees, clockwise) */
  rollDeg: number;
  /** how far the four legs are spread out (0 = tucked in, 1 = wide open) */
  legSpread: number;
  /** how ruffled and sandy the fur is (0 = neat, 1 = all messy) */
  ruffle: number;
  /** sideways shake of the head (degrees) */
  headTiltDeg: number;
  /** wide-eyed while whizzing down the slide */
  surprised: boolean;
  /** eyes squeezed shut while tumbling over */
  eyesShut: boolean;
}

export interface SandPuff {
  visible: boolean;
  /** how far the grains have spread out (rig px) */
  spread: number;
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

/** Slope of the chute (degrees, clockwise = going down to the right). */
export const SLOPE_DEG = (Math.atan2(CHUTE_BOTTOM.y - CHUTE_TOP.y, CHUTE_BOTTOM.x - CHUTE_TOP.x) * 180) / Math.PI;

/** Shift that puts Mochi's bottom, turned by `rollDeg` around the pivot, exactly on the given point. */
export function shiftForBottomAt(point: { x: number; y: number }, rollDeg: number): { x: number; lift: number } {
  const rad = (rollDeg * Math.PI) / 180;
  const bottomX = ROLL_PIVOT.x - PIVOT_TO_BOTTOM_PX * Math.sin(rad);
  const bottomY = ROLL_PIVOT.y + PIVOT_TO_BOTTOM_PX * Math.cos(rad);
  return { x: point.x - bottomX, lift: bottomY - point.y };
}

/** Where on the chute Mochi's bottom is: 0 = top, 1 = bottom end, speeding up as it goes. */
export function slideProgress(elapsed: number): number {
  const t = clamp01((elapsed - SLIDE_START_FRAME) / SLIDE_FRAMES);
  return t * t;
}

function chutePoint(progress: number): { x: number; y: number } {
  return { x: lerp(CHUTE_TOP.x, CHUTE_BOTTOM.x, progress), y: lerp(CHUTE_TOP.y, CHUTE_BOTTOM.y, progress) };
}

/** Leg spread: opening while perched, wide open on the slide, tucked in as the tumble begins. */
export function legSpread(elapsed: number): number {
  if (elapsed < TUMBLE_START_FRAME) return smoothstep(clamp01(elapsed / PERCH_FRAMES));
  const tumble = (elapsed - TUMBLE_START_FRAME) / TUMBLE_FRAMES;
  return 1 - smoothstep(clamp01(tumble / LEGS_TUCK_PART));
}

/** Fur ruffling up during the tumble and staying messy afterwards. */
export function furRuffle(elapsed: number): number {
  const tumble = (elapsed - TUMBLE_START_FRAME) / TUMBLE_FRAMES;
  return smoothstep(clamp01((tumble - RUFFLE_FROM) / (RUFFLE_TO - RUFFLE_FROM)));
}

/** Head shake after sitting up (degrees): grows in softly and settles again; 0 outside the shake. */
export function headShake(elapsed: number): number {
  const since = elapsed - HEAD_SHAKE_START_FRAME;
  if (since <= 0 || since >= HEAD_SHAKE_FRAMES) return 0;
  const envelope = Math.sin((since / HEAD_SHAKE_FRAMES) * Math.PI);
  return Math.sin((since / HEAD_SHAKE_PERIOD_FRAMES) * Math.PI * 2) * HEAD_SHAKE_DEG * envelope;
}

/** Placement on the chute (perched or sliding), tilted with the slope. */
function slidePlacement(elapsed: number): { x: number; lift: number; rollDeg: number } {
  const shift = shiftForBottomAt(chutePoint(slideProgress(elapsed)), SLOPE_DEG);
  return { ...shift, rollDeg: SLOPE_DEG };
}

/** Placement during the tumble: from the end of the chute over once into the sand, ending upright in place. */
function tumblePlacement(elapsed: number): { x: number; lift: number; rollDeg: number } {
  const t = clamp01((elapsed - TUMBLE_START_FRAME) / TUMBLE_FRAMES);
  const start = shiftForBottomAt(CHUTE_BOTTOM, SLOPE_DEG);
  const glide = 1 - (1 - t) * (1 - t);
  return {
    x: lerp(start.x, 0, glide),
    lift: lerp(start.lift, 0, glide) + Math.sin(t * Math.PI) * TUMBLE_HOP_PX,
    rollDeg: lerp(SLOPE_DEG, FULL_TURN_DEG, smoothstep(t)),
  };
}

/** Rotation of 360° looks the same as upright; report it as 0 once the tumble is done. */
function placement(elapsed: number): { x: number; lift: number; rollDeg: number } {
  if (elapsed < TUMBLE_START_FRAME) return slidePlacement(elapsed);
  if (elapsed >= SIT_FRAME) return { x: 0, lift: 0, rollDeg: 0 };
  return tumblePlacement(elapsed);
}

/** How Mochi holds itself, `elapsed` frames after the action started. */
export function slideTumblePose(elapsed: number): SlideTumblePose {
  return {
    ...placement(elapsed),
    legSpread: legSpread(elapsed),
    ruffle: furRuffle(elapsed),
    headTiltDeg: headShake(elapsed),
    surprised: elapsed >= SLIDE_START_FRAME && elapsed < TUMBLE_START_FRAME,
    eyesShut: elapsed >= TUMBLE_START_FRAME && elapsed < SIT_FRAME,
  };
}

/** The puff of sand thrown up where Mochi lands, spreading out and fading. */
export function sandPuff(elapsed: number): SandPuff {
  const since = elapsed - TUMBLE_START_FRAME;
  if (since < 0 || since >= PUFF_FRAMES) return { visible: false, spread: 0, opacity: 0 };
  const p = since / PUFF_FRAMES;
  return { visible: true, spread: p * PUFF_SPREAD_PX, opacity: Math.sin(p * Math.PI) };
}

/** Where the sand puff rises: just past the foot of the chute, under Mochi as it lands (rig px). */
const PUFF_PAST_CHUTE_PX = 60;
const PUFF_Y = 390;
export const PUFF_ORIGIN = { x: CHUTE_BOTTOM.x + PUFF_PAST_CHUTE_PX, y: PUFF_Y } as const;
